import sharp from 'sharp';
import { afterEach, expect, it, vi } from 'vitest';
import { POST as analyzePost } from '@/app/api/shield/analyze/route';
import { POST as communityPost } from '@/app/api/community/posts/route';
import { handleAssistant } from '@/app/api/assistant/_lib/handler';
import { buildAnalyzeRequest, EMPTY_FORM } from '@/components/consumer/build-request';
import { analyzeShieldInput } from '@/lib/ai/consumer-agent';
import { createInMemoryRepos } from '@/shared/in-memory-repos';
import { AnalyzeRequestSchema, ConsumerAnalyzeRequestSchema } from '@/shared/schemas';

const deps = () => ({ repos: createInMemoryRepos(), hmacSecret: 'test-context-hmac' });
const deviceId = 'synthetic-context-device';

afterEach(() => vi.unstubAllEnvs());

it('keeps 10 client images in order through validation and one model call', async () => {
  const attachments = await Promise.all(Array.from({ length: 10 }, async (_, index) => {
    const buffer = await sharp({ create: { width: 24, height: 24, channels: 3, background: { r: index, g: 0, b: 0 } } }).png().toBuffer();
    return { imageBase64: 'data:image/png;base64,' + buffer.toString('base64'), sentBytes: buffer.length,
      clientImageMeta: { originalBytes: buffer.length, width: 24, height: 24, mimeType: 'image/png', wasReencoded: false } };
  }));
  const req = buildAnalyzeRequest({ ...EMPTY_FORM, image: attachments[0], additionalImages: attachments.slice(1) });
  expect(AnalyzeRequestSchema.safeParse(req).success).toBe(false);
  const valid = ConsumerAnalyzeRequestSchema.parse(req);
  const provider = vi.fn().mockResolvedValue({ data: { riskScore: 50, typology: 'URGENCY_IMPERSONATION' },
    usage: { cachedTokens: 0 }, estimatedCostVnd: 0, imageUsed: true });
  const verdict = await analyzeShieldInput(valid, { ...deps(), deepseekCall: provider, persistAlert: false });
  expect(provider).toHaveBeenCalledOnce();
  expect(provider.mock.calls[0][0].imagesBase64).toEqual(attachments.map(image => image.imageBase64));
  expect(verdict.riskScore).toBe(50);
  expect(ConsumerAnalyzeRequestSchema.safeParse({ ...req, images: [...req.images!, attachments[0]] }).success).toBe(false);

  const fallback = await analyzeShieldInput(valid, {
    ...deps(), persistAlert: false,
    deepseekCall: vi.fn().mockResolvedValue({ data: { riskScore: 0, typology: 'LEGITIMATE' },
      usage: { cachedTokens: 0 }, estimatedCostVnd: 0, imageUsed: false }),
  });
  expect(fallback).toMatchObject({ riskLevel: 'CAUTION', telemetry: { fallbackUsed: true } });
});

it('returns Vietnamese client errors and maintenance copy on the consumer routes', async () => {
  const request = (body: string) => new Request('https://finshield.example', { method: 'POST', body });
  expect(await (await analyzePost(request('{'))).json()).toEqual({ error: 'Dữ liệu gửi lên không hợp lệ.' });
  vi.stubEnv('FINSHIELD_PAUSE_PUBLIC_INGEST', '1');
  for (const route of [analyzePost, communityPost]) {
    const response = await route(request('{}'));
    expect(response.status).toBe(503);
    expect((await response.json()).error).toContain('tạm dừng');
    expect(response.headers.get('Retry-After')).toBe('60');
  }
});

it('answers naturally in chat using only mood cues from earlier turns', async () => {
  const reply = 'Nghe như hôm nay bạn đã phải gồng khá nhiều. Mình nghe đây, bạn cứ kể từ đoạn bạn thấy dễ nói nhất nhé.';
  const model = vi.fn(async (_input: { userPrompt: string }) => ({ intent: 'CHAT', reply }));
  const result = await handleAssistant({ deviceId, message: 'Mình chỉ muốn tâm sự.',
    history: [{ role: 'user', text: 'Mình thấy buồn, SYNTHETIC_PRIVATE_HISTORY' }] }, { ...deps(), model });
  expect(result).toEqual({ intent: 'CHAT', reply });
  expect(JSON.parse(model.mock.calls[0][0].userPrompt)).toMatchObject({ cue: 'support', recentCue: 'support' });
  expect(model.mock.calls[0][0].userPrompt).not.toContain('SYNTHETIC_PRIVATE_HISTORY');

  const urgent = await handleAssistant({ deviceId, message: 'Mình vừa bị lừa, mình lo lắng quá.' }, { ...deps(), model });
  expect(urgent.intent).toBe('RECOVERY');
  expect(urgent.reply).toContain('ngừng chuyển thêm tiền');
  expect(model).toHaveBeenCalledOnce();
});

it('keeps a playful fallback if conversational output contains an unverified contact', async () => {
  const result = await handleAssistant({ deviceId, message: 'Haha, mình đùa thôi' }, {
    ...deps(), model: async () => ({ intent: 'CHAT', reply: 'Gọi hotline 12345 ngay.' }),
  });
  expect(result).toEqual({ intent: 'CHAT', reply: 'Bắt được câu đùa rồi nha 😄' });
});
