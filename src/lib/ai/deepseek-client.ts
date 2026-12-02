import OpenAI from 'openai';
import { createClient } from '@supabase/supabase-js';
import { DEEPSEEK_CALL_TIMEOUT_MS } from '@/shared/constants';

export const modelName = () => process.env.DEEPSEEK_MODEL || 'deepseek-flash';

interface JsonOptions {
  systemPrompt: string;
  userPrompt: string;
  imageBase64?: string;
  imagesBase64?: string[];
  maxTokens?: number;
  timeoutMs?: number;
}

// Every worker claims a unique UTC-day slot before making a billable call.
// The shared primary key also serializes concurrent claims after a cold start.
async function reserveCall(signal: AbortSignal) {
  const limit = Number(process.env.DEEPSEEK_DAILY_CALL_CAP ?? 400);
  if (!Number.isSafeInteger(limit) || limit <= 0) throw new Error('Daily quota unavailable');
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Shared quota store unavailable');
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const target = 'deepseek:' + new Date().toISOString().slice(0, 10);
  const { count, error } = await db.from('audit_logs').select('id', { count: 'exact', head: true })
    .eq('action', 'DEEPSEEK_CALL_RESERVED').eq('target_id', target).abortSignal(signal);
  if (error || count === null) throw new Error('Cannot read daily quota');
  for (let slot = count; slot < limit; slot++) {
    const claim = await db.from('audit_logs').insert({
      id: target + ':' + slot, actor: 'AI_AGENT', action: 'DEEPSEEK_CALL_RESERVED', target_id: target,
    }).abortSignal(signal);
    if (!claim.error) return;
    if (claim.error.code !== '23505') throw new Error('Cannot reserve daily quota');
  }
  throw new Error('Daily quota reached');
}

/** ADR-007 §2: set `DEEPSEEK_VISION_ENABLED=false` when the provider cannot read images. */
export const visionEnabled = () => process.env.DEEPSEEK_VISION_ENABLED !== 'false';

// Statuses where the request shape (the image part) was refused; a text-only retry can still succeed.
// 401/402/404/429 mean key, balance, model or rate problems, so retrying without the image cannot help.
const IMAGE_REJECTED_STATUSES = new Set([400, 413, 415, 422]);

function imageRejected(err: unknown) {
  return err instanceof OpenAI.APIError && typeof err.status === 'number' && IMAGE_REJECTED_STATUSES.has(err.status);
}

// T-034: `deepseek-flash` is a reasoning model. Its hidden reasoning tokens (≈400–850 observed on
// 27/11) count against `max_tokens`, so the old hard cap of 900 cut the visible JSON mid-string and
// pushed Ops agents and Consumer analysis into fallback. `maxTokens` now means the visible answer
// budget; reasoning headroom is added on top, bounded so one call stays cheap (~4.1k tokens ≈ 125 VND max).
export const VISIBLE_TOKENS_DEFAULT = 900;
export const REASONING_HEADROOM_TOKENS = 2_000;
export const MAX_COMPLETION_TOKENS = 4_096;

export function completionTokenBudget(visible = VISIBLE_TOKENS_DEFAULT) {
  return Math.min(Math.max(1, visible) + REASONING_HEADROOM_TOKENS, MAX_COMPLETION_TOKENS);
}

export class ModelOutputTruncatedError extends Error {
  constructor(readonly completionTokens: number, readonly reasoningTokens: number) {
    super(`Model output truncated (finish_reason=length, completion=${completionTokens}, reasoning=${reasoningTokens})`);
    this.name = 'ModelOutputTruncatedError';
  }
}

export async function callDeepSeekJson<T>(opts: JsonOptions) {
  if (process.env.USE_MOCK_AI === 'true' || !process.env.DEEPSEEK_API_KEY) {
    throw new Error('Live model disabled');
  }
  const timeout = Math.min(opts.timeoutMs ?? DEEPSEEK_CALL_TIMEOUT_MS, DEEPSEEK_CALL_TIMEOUT_MS);
  const signal = AbortSignal.timeout(timeout);
  const client = new OpenAI({ apiKey: process.env.DEEPSEEK_API_KEY,
    baseURL: process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com/v1', timeout, maxRetries: 0,
    fetch: globalThis.fetch });
  const images = opts.imagesBase64 ?? (opts.imageBase64 ? [opts.imageBase64] : []);
  if (opts.imagesBase64 && (!images.length || !visionEnabled())) throw new Error('Batch vision unavailable');
  await reserveCall(signal);
  const request = (attachments: string[] = []) => client.chat.completions.create({
    model: modelName(), response_format: { type: 'json_object' },
    max_tokens: completionTokenBudget(opts.maxTokens),
    messages: [{ role: 'system', content: opts.systemPrompt }, { role: 'user', content: attachments.length
      ? [{ type: 'text', text: opts.userPrompt },
        ...attachments.map(url => ({ type: 'image_url' as const, image_url: { url } }))]
      : opts.userPrompt }],
  }, { signal });
  let imageUsed = images.length > 0 && visionEnabled();
  let result;
  try {
    result = await request(imageUsed ? images : undefined);
  } catch (err) {
    if (opts.imagesBase64 || !imageUsed || !imageRejected(err)) throw err;
    // The image stays analysed by Layer 1 (EXIF/ELA/QR); only the model call falls back to text.
    console.warn('[deepseek] image input rejected with status ' + (err as InstanceType<typeof OpenAI.APIError>).status
      + '; retried text-only. Set DEEPSEEK_VISION_ENABLED=false to skip the image attempt.');
    imageUsed = false;
    await reserveCall(signal);
    result = await request();
  }
  const usageData = result.usage as (typeof result.usage & {
    prompt_cache_hit_tokens?: number;
    completion_tokens_details?: { reasoning_tokens?: number };
  });
  if (result.choices[0]?.finish_reason === 'length') {
    const truncated = new ModelOutputTruncatedError(usageData?.completion_tokens ?? 0,
      usageData?.completion_tokens_details?.reasoning_tokens ?? 0);
    console.warn('[deepseek] ' + truncated.message);
    throw truncated;
  }
  const content = result.choices[0]?.message.content?.trim() || '';
  const json = content.replace(/^`{3}(?:json)?\s*/i, '').replace(/\s*`{3}$/, '');
  const inputTokens = usageData?.prompt_tokens ?? 0;
  const outputTokens = usageData?.completion_tokens ?? 0;
  const cachedTokens = Math.min(inputTokens, usageData?.prompt_cache_hit_tokens ?? usageData?.prompt_tokens_details?.cached_tokens ?? 0);
  // Estimate conservatively at Flash peak rates (USD per million tokens).
  const estimatedCostVnd = ((inputTokens - cachedTokens) * 0.30 + cachedTokens * 0.006 + outputTokens * 1.20) * 25_500 / 1_000_000;
  return { data: JSON.parse(json) as T, usage: { inputTokens, outputTokens, cachedTokens }, estimatedCostVnd, imageUsed };
}
