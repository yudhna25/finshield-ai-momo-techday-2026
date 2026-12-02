import { afterEach, expect, it, vi } from 'vitest';
import { callDeepSeekJson, completionTokenBudget, ModelOutputTruncatedError } from '@/lib/ai/deepseek-client';

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

it('reserves the last daily slot once across concurrent callers and prices cached tokens', async () => {
  vi.stubEnv('DEEPSEEK_API_KEY', 'test-only');
  vi.stubEnv('DEEPSEEK_MODEL', 'deepseek-flash');
  vi.stubEnv('USE_MOCK_AI', 'false');
  vi.stubEnv('DEEPSEEK_BASE_URL', 'https://model.example/v1');
  vi.stubEnv('DEEPSEEK_DAILY_CALL_CAP', '1');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://quota.example');
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'test-only');
  const slots = new Set<string>();
  let calls = 0;
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    if (String(input).includes('quota.example')) {
      if (init?.method === 'HEAD') return new Response(null, { headers: { 'Content-Range': '*/0' } });
      const { id } = JSON.parse(String(init?.body));
      if (slots.has(id)) return Response.json({ code: '23505' }, { status: 409 });
      slots.add(id);
      return new Response(null, { status: 201 });
    }
    calls++;
    // T-034: visible budget 950 + 2000 reasoning headroom (reasoning tokens count against max_tokens).
    expect(JSON.parse(String(init?.body)).max_tokens).toBe(2950);
    return Response.json({ choices: [{ message: { content: '```json\n{"ok":true}\n```' } }],
      usage: { prompt_tokens: 100, completion_tokens: 10, prompt_cache_hit_tokens: 50 } });
  }));
  const run = () => callDeepSeekJson({ systemPrompt: 'Return JSON', userPrompt: 'test', maxTokens: 950 });
  const results = await Promise.allSettled([run(), run()]);
  const successes = results.filter(r => r.status === 'fulfilled');
  expect(successes).toHaveLength(1);
  expect(calls).toBe(1);
  expect(successes[0].value.data).toEqual({ ok: true });
  expect(successes[0].value.estimatedCostVnd).toBeCloseTo((15 + 0.3 + 12) * 0.0255);
});

// ADR-007 §2 — DeepSeek text-only fallback when the provider refuses image input.
function stubProvider(modelResponses: Array<() => Response>) {
  vi.stubEnv('DEEPSEEK_API_KEY', 'test-only');
  vi.stubEnv('USE_MOCK_AI', 'false');
  vi.stubEnv('DEEPSEEK_BASE_URL', 'https://model.example/v1');
  vi.stubEnv('DEEPSEEK_DAILY_CALL_CAP', '10');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://quota.example');
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'test-only');
  const bodies: Array<{ messages: Array<{ content: unknown }> }> = [];
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    if (String(input).includes('quota.example')) {
      if (init?.method === 'HEAD') return new Response(null, { headers: { 'Content-Range': '*/0' } });
      return new Response(null, { status: 201 });
    }
    bodies.push(JSON.parse(String(init?.body)));
    const next = modelResponses.shift();
    if (!next) throw new Error('unexpected model call');
    return next();
  }));
  return bodies;
}
const ok = () => Response.json({ choices: [{ message: { content: '{"ok":true}' } }],
  usage: { prompt_tokens: 10, completion_tokens: 2 } });
const refused = (status: number) => () => Response.json({ error: { message: 'image_url is not supported' } }, { status });
const image = 'data:image/png;base64,iVBORw0KGgo=';
const userContent = (body: { messages: Array<{ content: unknown }> }) => body.messages[1].content;

it('retries text-only once when the provider rejects the image part', async () => {
  const bodies = stubProvider([refused(400), ok]);
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const result = await callDeepSeekJson({ systemPrompt: 'Return JSON', userPrompt: 'check', imageBase64: image });
  expect(result.data).toEqual({ ok: true });
  expect(result.imageUsed).toBe(false);
  expect(bodies).toHaveLength(2);
  expect(Array.isArray(userContent(bodies[0]))).toBe(true);
  expect(userContent(bodies[1])).toBe('check');
  expect(warn).toHaveBeenCalledOnce();
  warn.mockRestore();
});

it('never sends the image when DEEPSEEK_VISION_ENABLED=false', async () => {
  const bodies = stubProvider([ok]);
  vi.stubEnv('DEEPSEEK_VISION_ENABLED', 'false');
  const result = await callDeepSeekJson({ systemPrompt: 'Return JSON', userPrompt: 'check', imageBase64: image });
  expect(result.imageUsed).toBe(false);
  expect(bodies).toHaveLength(1);
  expect(userContent(bodies[0])).toBe('check');
});

it('reports imageUsed when the provider accepts the image', async () => {
  const bodies = stubProvider([ok]);
  const result = await callDeepSeekJson({ systemPrompt: 'Return JSON', userPrompt: 'check', imageBase64: image });
  expect(result.imageUsed).toBe(true);
  expect(bodies).toHaveLength(1);
});

it('does not retry on key, balance or rate errors', async () => {
  for (const status of [401, 402, 429]) {
    const bodies = stubProvider([refused(status), ok]);
    await expect(callDeepSeekJson({ systemPrompt: 'Return JSON', userPrompt: 'check', imageBase64: image }))
      .rejects.toThrow();
    expect(bodies).toHaveLength(1);
    vi.unstubAllGlobals();
  }
});

// T-034 — deepseek-flash spends hidden reasoning tokens inside max_tokens.
it('reserves reasoning headroom on top of the visible answer budget, capped', () => {
  expect(completionTokenBudget()).toBe(2900);
  expect(completionTokenBudget(50)).toBe(2050);
  expect(completionTokenBudget(10_000)).toBe(4096);
});

it('reports a truncated answer as ModelOutputTruncatedError instead of a JSON parse error', async () => {
  stubProvider([() => Response.json({
    choices: [{ finish_reason: 'length', message: { content: '{"summaryVi":"Giả danh tổng đài ép chuy' } }],
    usage: { prompt_tokens: 120, completion_tokens: 2900, completion_tokens_details: { reasoning_tokens: 2860 } },
  })]);
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const err = await callDeepSeekJson({ systemPrompt: 'Return JSON', userPrompt: 'check' }).catch((e) => e);
  expect(err).toBeInstanceOf(ModelOutputTruncatedError);
  expect(err.reasoningTokens).toBe(2860);
  expect(warn).toHaveBeenCalledOnce();
  warn.mockRestore();
});

it('sends all ten visual inputs as ordered parts of a single completion', async () => {
  const bodies = stubProvider([ok]);
  vi.stubEnv('DEEPSEEK_VISION_ENABLED', 'true');
  const imagesBase64 = Array.from({ length: 10 }, (_, i) => image + i);
  const result = await callDeepSeekJson({ systemPrompt: 'Return JSON', userPrompt: 'check', imagesBase64 });
  expect(result.imageUsed).toBe(true);
  expect(bodies).toHaveLength(1);
  expect(userContent(bodies[0])).toEqual([
    { type: 'text', text: 'check' },
    ...imagesBase64.map(url => ({ type: 'image_url', image_url: { url } })),
  ]);
});
