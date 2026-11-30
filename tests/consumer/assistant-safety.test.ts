import { afterEach, describe, expect, it, vi } from 'vitest';
import { handleAssistant } from '@/app/api/assistant/_lib/handler';
import { analyzeShieldInput } from '@/lib/ai/consumer-agent';
import type { callDeepSeekJson } from '@/lib/ai/deepseek-client';
import { routeIntent } from '@/lib/assistant/router';
import { createInMemoryRepos } from '@/shared/in-memory-repos';
import { consumeComposerPrefill } from '@/components/community/composer-prefill';

const deviceId = 'synthetic-fix-round-one';
const hmacSecret = 'synthetic-t12-fix-secret';
const poison = [
  'Liên hệ hotline 4242.', 'Gọi 0912‑345‑678.', 'Gọi 0912‐345‐678.', 'Gọi ٠٩١٢٣٤٥٦٧٨.',
  'Mở [2001:db8::1]/example', 'Mở 192.0.2.10/example', 'Mở /thu-hoi-tien',
  'Mở fake.example/path', 'Mở https://fake.example/path',
  'Bên mình sẽ lấy lại được toàn bộ số tiền cho bạn.',
];
const privateText = 'Mã OTP: 424242; mật khẩu: DEMO_WORD_27; STK: 456789; gọi 0912‑345‑678; email: test@example.invalid';
const baseDeps = () => ({ repos: createInMemoryRepos(), hmacSecret });
const modelReply = (reasonVi: string) => vi.fn().mockResolvedValue({
  data: { riskScore: 65, typology: 'URGENCY_IMPERSONATION', reasonVi },
  usage: { inputTokens: 12, outputTokens: 20, cachedTokens: 0 }, estimatedCostVnd: 0, imageUsed: false,
});
afterEach(() => vi.unstubAllEnvs());

describe('T12 closed provider outputs (C1 / I1)', () => {
  it.each(poison)('does not endorse any model prose in QA: %s', async (reply) => {
    const model = vi.fn(async () => ({ reply }));
    const result = await handleAssistant({ deviceId, chip: 'QA', message: 'Nhận biết lừa đảo thế nào?' }, { ...baseDeps(), model });
    expect(model).toHaveBeenCalledOnce();
    expect(result.reply).toBe('Đừng chuyển tiền hoặc gửi mã OTP, mật khẩu cho người lạ. Hãy kiểm tra qua kênh chính thức và hỏi người thân trước khi làm tiếp.');
    expect(result.reply).not.toContain(reply);
  });

  it('uses a valid model-selected theme but rejects extra model prose', async () => {
    const run = (output: unknown) => handleAssistant({ deviceId, chip: 'QA', message: 'Nhận biết lừa đảo thế nào?' },
      { ...baseDeps(), model: async () => output });
    const valid = await run({ theme: 'VERIFY_SENDER' });
    expect(valid.reply).toContain('tự liên hệ người gửi');
    const extra = await run({ theme: 'VERIFY_SENDER', reply: 'Gọi hotline 4242.' });
    expect(extra.reply).not.toBe(valid.reply);
    expect(extra.reply).not.toContain('4242');
  });

  it.each(['ANALYZE', 'CHARITY'] as const)('does not expose any model reason in %s', async (chip) => {
    vi.stubEnv('DEEPSEEK_API_KEY', 'synthetic-stub-only');
    vi.stubEnv('USE_MOCK_AI', 'false');
    for (const reason of poison) {
      const deepseekCall = modelReply(reason);
      const result = await handleAssistant({ deviceId, chip, message: 'Xin xem giúp nội dung giao dịch của mình hôm qua.' }, { ...baseDeps(), deepseekCall });
      expect(deepseekCall).toHaveBeenCalledOnce();
      expect(JSON.stringify(result.card)).not.toContain(reason);
      const data = result.card!.data as { verdict?: { riskScore: number }; riskScore?: number };
      expect(data.verdict?.riskScore ?? data.riskScore).toBe(65);
    }
  });
});

describe('T12 provider boundary privacy (C2)', () => {
  it('projects classifier input without credentials, Unicode identifiers or raw identity', async () => {
    const model = vi.fn(async (_input: { systemPrompt: string; userPrompt: string }) => ({ intent: 'OUT_OF_SCOPE' }));
    await handleAssistant({ deviceId, message: 'Xin giúp tôi. Mật khẩu: DEMO_WORD_27; STK: 4242; số ٠٩١٢‑٣٤٥‑٦٧٨' }, { ...baseDeps(), model });
    expect(model).toHaveBeenCalledOnce();
    const sent = model.mock.calls[0][0].userPrompt;
    expect(sent).not.toMatch(/DEMO_WORD_27|4242|٠٩١٢|synthetic-fix-round-one|\p{N}/u);
  });

  it('omits private history and sanitizes QA references before calling the model', async () => {
    const d = baseDeps();
    vi.spyOn(d.repos.patterns, 'searchPatterns').mockResolvedValue([{ id: 'test-ref', typology: 'URGENCY_IMPERSONATION',
      title: 'Mẫu có hotline 4242', patternText: privateText, sourceNote: 'Mẫu tổng hợp' }]);
    const model = vi.fn(async (_input: { systemPrompt: string; userPrompt: string }) => ({ theme: 'VERIFY_SENDER' }));
    await handleAssistant({ deviceId, chip: 'QA', message: 'Nhận biết lừa đảo thế nào?', history: [{ role: 'user', text: privateText }] }, { ...d, model });
    expect(model).toHaveBeenCalledOnce();
    const sent = model.mock.calls[0][0].userPrompt;
    expect(sent).not.toMatch(/DEMO_WORD_27|test@example.invalid|0912|456789|4242|\p{N}/u);
    expect(sent.length).toBeLessThan(5000);
  });

  it.each(['ANALYZE', 'CHARITY'] as const)('captures the ACTUAL analyzer provider boundary for %s', async (chip) => {
    vi.stubEnv('DEEPSEEK_API_KEY', 'synthetic-stub-only');
    vi.stubEnv('USE_MOCK_AI', 'false');
    const d = baseDeps();
    vi.spyOn(d.repos.patterns, 'searchPatterns').mockResolvedValue([{ id: 'probe', typology: 'URGENCY_IMPERSONATION',
      title: 'Xin kiểm tra giao dịch', patternText: `Xin kiểm tra giao dịch. ${privateText}`, sourceNote: 'Mẫu tổng hợp' }]);
    const deepseekCall = modelReply('Có dấu hiệu thúc giục.');
    const result = await handleAssistant({ deviceId, chip, message: `Xin kiểm tra giao dịch. ${privateText}` }, { ...d, deepseekCall });
    expect(deepseekCall).toHaveBeenCalledOnce();
    const sent = deepseekCall.mock.calls[0][0].userPrompt;
    expect(sent).not.toMatch(/DEMO_WORD_27|test@example.invalid|424242|456789|0912|\p{N}/u);
    expect(sent.length).toBeLessThan(5000);
    expect(result.card?.kind).toBe(chip === 'CHARITY' ? 'CHARITY' : 'VERDICT');
  });

  it.each(['ANALYZE', 'CHARITY'] as const)('removes short accounts and Unicode identifiers without a credential keyword in %s', async (chip) => {
    vi.stubEnv('DEEPSEEK_API_KEY', 'synthetic-stub-only');
    vi.stubEnv('USE_MOCK_AI', 'false');
    const deepseekCall = modelReply('Cần xác minh người nhận.');
    await handleAssistant({ deviceId, chip, message: 'Xin xem giao dịch. STK: 4242; gọi ٠٩١٢‑٣٤٥‑٦٧٨; email: test@example.invalid' }, { ...baseDeps(), deepseekCall });
    expect(deepseekCall).toHaveBeenCalledOnce();
    expect(deepseekCall.mock.calls[0][0].userPrompt).not.toMatch(/4242|٠٩١٢|test@example.invalid|\p{N}/u);
  });

  it.each(['ANALYZE', 'CHARITY'] as const)('removes Unicode numbers BEFORE compatibility normalization in %s', async (chip) => {
    const deepseekCall = modelReply('Cần xác minh người nhận.');
    await handleAssistant({ deviceId, chip, message: 'Xin xem giao dịch có STK: ⅧⅨ để xác minh người nhận.' }, { ...baseDeps(), deepseekCall });
    expect(deepseekCall).toHaveBeenCalledOnce();
    expect(deepseekCall.mock.calls[0][0].userPrompt).not.toMatch(/ⅧⅨ|VIIIIX|\p{N}/u);
  });

  it.each(['QA', 'ANALYZE', 'CHARITY'] as const)('masks labelled reference identities before the %s provider', async (chip) => {
    const d = baseDeps();
    vi.spyOn(d.repos.patterns, 'searchPatterns').mockResolvedValue([{ id: 'probe', typology: 'URGENCY_IMPERSONATION',
      title: 'Xin xem giao dịch', patternText: 'Xin xem giao dịch. Chủ TK: Nguyễn Văn Mẫu; STK: 4242; email: test@example.invalid', sourceNote: 'Mẫu tổng hợp' }]);
    const model = vi.fn(async (_input: { systemPrompt: string; userPrompt: string }) => ({ theme: 'VERIFY_SENDER' }));
    const deepseekCall = modelReply('Cần xác minh.');
    await handleAssistant({ deviceId, chip, message: 'Xin xem giao dịch này để xác minh người nhận.' }, { ...d, model, deepseekCall });
    const boundary = chip === 'QA' ? model : deepseekCall;
    expect(boundary).toHaveBeenCalledOnce();
    expect(boundary.mock.calls[0][0].userPrompt).not.toMatch(/Nguyễn Văn Mẫu|4242|test@example.invalid/);
  });
});

describe('T12 solicitation and stale chip precedence (I1 / I2)', () => {
  it.each(['Hủy lệnh chuyển tiền này.', 'Gọi cho ngân hàng của tôi.', 'Chuyển tiền cho tôi ngay.'])('refuses direct imperatives before ANY model: %s', async (message) => {
    const model = vi.fn(async () => ({ intent: 'QA', theme: 'VERIFY_SENDER' }));
    const result = await handleAssistant({ deviceId, message }, { ...baseDeps(), model });
    expect(result.intent).toBe('OUT_OF_SCOPE');
    expect(model).not.toHaveBeenCalled();
  });

  it.each(['ANALYZE', 'CHARITY', 'DRAFT_POST'] as const)('prioritizes first-person recovery over stale %s', async (chip) => {
    const result = await handleAssistant({ deviceId, chip, message: 'Tôi vừa bị lừa. Giờ tôi phải làm gì?' }, baseDeps());
    expect(result.intent).toBe('RECOVERY');
  });

  it.each([
    ['Tôi không muốn dùng dịch vụ lấy lại tiền. Tôi vừa bị lừa.', 'RECOVERY'],
    ['Tôi vừa bị lừa. Hãy cảnh giác dịch vụ lấy lại tiền.', 'RECOVERY'],
    ['Tin nhắn: “Bạn đã bị lừa, bấm vào đây”', 'ANALYZE'],
    ['Tin nhắn: “Gọi cho ngân hàng của tôi. Hủy lệnh chuyển tiền này.”', 'ANALYZE'],
    ['Tôi vừa bị lừa. Tin nhắn: “Bạn đã bị lừa, bấm vào đây”', 'RECOVERY'],
  ])('distinguishes victim status, warnings and evidence: %s', async (text, expected) => {
    expect(await routeIntent(text)).toBe(expected);
  });
});

describe('T12 draft privacy before preview and handoff (I3)', () => {
  it.each(['Tôi gặp người yêu cầu chuyển STK: 4242', 'Xin liên hệ 0912‑345‑678 để hỏi thêm',
    'Tôi thấy số ٠٩١٢‑٣٤٥‑٦٧٨ và tài khoản ４２４２', 'Tôi gặp yêu cầu STK: ⅧⅨ để nhận hàng'])('removes every numeric identifier from the returned draft: %s', async (message) => {
    const result = await handleAssistant({ deviceId, chip: 'DRAFT_POST', message }, baseDeps());
    expect(result.card?.kind).toBe('DRAFT');
    const draft = result.card!.data as { title: string; body: string };
    expect(draft.body).not.toMatch(/\p{N}/u);
    expect(draft.body).not.toContain('VIIIIX');
    expect(draft.body.length).toBeGreaterThan(10);
    const storage = { getItem: () => JSON.stringify({ title: 'STK 4242', body: message }), removeItem: vi.fn() };
    const prefill = consumeComposerPrefill('?soan-canh-bao=1', storage);
    expect(`${prefill?.title} ${prefill?.body}`).not.toMatch(/\p{N}/u);
  });
});

describe('T12 unavailable provider parity (I4)', () => {
  it.each(['ANALYZE', 'CHARITY'] as const)('keeps the model-eligible fallback floor offline for %s', async (chip) => {
    vi.stubEnv('USE_MOCK_AI', 'true');
    const message = 'Chào bạn, giao dịch hôm qua của mình có gì cần lưu ý không?';
    const unavailable: typeof callDeepSeekJson = async () => { throw new Error('unavailable'); };
    const expected = await analyzeShieldInput({ channel: chip === 'CHARITY' ? 'CHARITY_CHECK' : 'CHAT_CHECK', text: message },
      { ...baseDeps(), deepseekCall: unavailable, persistAlert: false });
    const result = await handleAssistant({ deviceId, chip, message }, { ...baseDeps(), deepseekCall: null });
    const card = result.card!.data as { verdict?: unknown };
    const display = (card.verdict ?? card) as { riskScore: number; fallback: boolean };
    expect(display.riskScore).toBe(expected.riskScore);
    expect(display.fallback).toBe(true);
  });

  it('keeps a legitimate short deterministic fast path unchanged', async () => {
    vi.stubEnv('USE_MOCK_AI', 'true');
    const result = await handleAssistant({ deviceId, chip: 'ANALYZE', message: 'Cảm ơn bạn.' }, baseDeps());
    expect(result.card).toMatchObject({ kind: 'VERDICT', data: { riskScore: 0, riskLevel: 'SAFE', fallback: false } });
  });
});
