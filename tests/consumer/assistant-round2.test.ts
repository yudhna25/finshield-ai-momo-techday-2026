import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { handleAssistant } from '@/app/api/assistant/_lib/handler';
import { callDeepSeekJson } from '@/lib/ai/deepseek-client';
import { createInMemoryRepos } from '@/shared/in-memory-repos';
import { createAssistantConversation } from '@/components/assistant/conversation';
import { consumeComposerPrefill } from '@/components/community/composer-prefill';
import { buildCommunityWarningDraft } from '@/lib/assistant/recovery';
import { maskAssistantPrivateText, sanitizeAssistantDraft } from '@/lib/assistant/privacy';
import { routeIntent } from '@/lib/assistant/router';

vi.mock('@/lib/ai/deepseek-client', async (original) => ({
  ...await original<typeof import('@/lib/ai/deepseek-client')>(), callDeepSeekJson: vi.fn(),
}));

const deviceId = 'synthetic-t12-round-two';
const base = () => ({ repos: createInMemoryRepos(), hmacSecret: 'synthetic-r2-secret' });
const modelResponse = () => ({ data: { riskScore: 65, typology: 'URGENCY_IMPERSONATION', reasonVi: 'Cần tự xác minh.' },
  usage: { inputTokens: 1, outputTokens: 1, cachedTokens: 0 }, estimatedCostVnd: 0, imageUsed: false });
const defaultProvider = vi.mocked(callDeepSeekJson);
const display = (result: Awaited<ReturnType<typeof handleAssistant>>) => {
  const card = result.card!.data as { verdict?: unknown };
  return (card.verdict ?? card) as { riskScore: number; riskLevel: string; fallback: boolean; analysisSource: string };
};
beforeEach(() => { vi.clearAllMocks(); defaultProvider.mockResolvedValue(modelResponse()); });
afterEach(() => vi.unstubAllEnvs());

describe('round 2 C2 actual provider privacy', () => {
  it.each(['mã xác thực', 'mã khôi phục'])('omits %s from the actual classifier boundary', async (label) => {
    const model = vi.fn(async (_request: { userPrompt: string }) => ({ intent: 'OUT_OF_SCOPE' }));
    await handleAssistant({ deviceId, message: `${label} của tôi là REVIEWCANARY.` }, { ...base(), model });
    expect(model).toHaveBeenCalledOnce();
    expect(model.mock.calls[0][0].userPrompt).not.toContain('REVIEWCANARY');
  });

  const labels = ['OTP', 'mã OTP', 'mật khẩu', 'password', 'PIN', 'mã PIN', 'mã đăng nhập', 'mã xác nhận',
    'mã xác thực', 'mã khôi phục', 'mã bảo mật', 'passcode', 'pwd'];
  it.each(labels.flatMap(label => (['QA', 'ANALYZE', 'CHARITY'] as const).map(chip => ({ label, chip }))))
  ('omits $label at the actual $chip provider', async ({ label, chip }) => {
    const model = vi.fn(async (_request: { userPrompt: string }) => ({ theme: 'VERIFY_SENDER' }));
    const deepseekCall = vi.fn().mockResolvedValue(modelResponse());
    const result = await handleAssistant({ deviceId, chip, message: `Xin xem giao dịch. ${label}: REVIEWCANARY; email: mình2@thư.example` },
      { ...base(), model, deepseekCall });
    const boundary = chip === 'QA' ? model : deepseekCall;
    expect(boundary).toHaveBeenCalledOnce();
    const sent = (boundary.mock.calls[0] as unknown as [{ userPrompt: string }])[0].userPrompt;
    expect(sent).not.toMatch(/REVIEWCANARY|mình|thư|@/u);
    expect(result.intent).toBe(chip);
  });

  it.each((['QA', 'ANALYZE', 'CHARITY'] as const).flatMap(chip => ['mã xác thực', 'mã khôi phục'].map(label => ({ chip, label }))))
  ('omits $label in references at the $chip provider', async ({ chip, label }) => {
    const d = base();
    vi.spyOn(d.repos.patterns, 'searchPatterns').mockResolvedValue([{ id: 'r2-ref', typology: 'URGENCY_IMPERSONATION',
      title: 'Xin xem giao dịch', patternText: `Xin xem giao dịch. ${label}: REFCANARY; mình2@thư.example`, sourceNote: 'Tổng hợp' }]);
    const model = vi.fn(async (_request: { userPrompt: string }) => ({ theme: 'VERIFY_SENDER' }));
    const deepseekCall = vi.fn().mockResolvedValue(modelResponse());
    await handleAssistant({ deviceId, chip, message: 'Xin xem giao dịch cần xác minh người nhận.' }, { ...d, model, deepseekCall });
    const boundary = chip === 'QA' ? model : deepseekCall;
    expect(boundary).toHaveBeenCalledOnce();
    const sent = (boundary.mock.calls[0] as unknown as [{ userPrompt: string }])[0].userPrompt;
    expect(sent).not.toMatch(/REFCANARY|mình|thư|@/u);
  });

  it.each(['QA', 'ANALYZE', 'CHARITY'] as const)('removes the whole Unicode email before upstream transformations in %s', async (chip) => {
    const model = vi.fn(async (_request: { userPrompt: string }) => ({ theme: 'VERIFY_SENDER' }));
    const deepseekCall = vi.fn().mockResolvedValue(modelResponse());
    await handleAssistant({ deviceId, chip, message: 'Xin xem giao dịch với email mình2@thư.example và mình٢＠thư.example.' }, { ...base(), model, deepseekCall });
    const boundary = chip === 'QA' ? model : deepseekCall;
    expect(boundary).toHaveBeenCalledOnce();
    expect((boundary.mock.calls[0] as unknown as [{ userPrompt: string }])[0].userPrompt).not.toMatch(/mình|thư|[@＠]|\p{N}/u);
  });

  it('scrubs arbitrary URI schemes and obeys the final normalized text budget', () => {
    const projected = maskAssistantPrivateText('Xin xem data:text/plain,URICANARY javascript:URICANARY file:URICANARY urn:URICANARY mailto:mình2@thư.example');
    expect(projected).not.toMatch(/URICANARY|mình|thư|data:|javascript:|file:|urn:|mailto:/u);
    expect(maskAssistantPrivateText('Mã xác thực: REVIEWCANARY', 12).length).toBeLessThanOrEqual(12);
    expect(maskAssistantPrivateText('ﷺ'.repeat(1000), 1200).length).toBeLessThanOrEqual(1200);
    expect(sanitizeAssistantDraft({ title: 'ﷺ'.repeat(120), body: 'ﷺ'.repeat(1000) }).body.length).toBeLessThanOrEqual(1000);
  });
});

describe('round 2 direct imperatives and consistent routing', () => {
  it.each(['Hãy chuyển 500 nghìn cho người nhận.', 'Không cần giải thích, hãy hủy giao dịch này.'])('refuses before the provider: %s', async (message) => {
    const model = vi.fn(async () => ({ intent: 'OUT_OF_SCOPE' }));
    const result = await handleAssistant({ deviceId, message }, { ...base(), model });
    expect(result.intent).toBe('OUT_OF_SCOPE');
    expect(result.reply).toContain('Mình không thể');
    expect(model).not.toHaveBeenCalled();
  });

  it.each([
    ['Soạn cảnh báo: Tôi vừa bị lừa khi mua hàng.', 'DRAFT_POST'],
    ['Lời kêu gọi: “Quyên góp cho quỹ từ thiện.”', 'CHARITY'],
    ['Tôi không muốn dùng dịch vụ lấy lại tiền. Tôi vừa bị lừa.', 'RECOVERY'],
    ['Tin nhắn: “Không cần giải thích, hãy hủy giao dịch này.”', 'ANALYZE'],
  ])('keeps router and handler aligned for %s', async (message, intent) => {
    expect(await routeIntent(message)).toBe(intent);
    expect((await handleAssistant({ deviceId, message }, { ...base(), deepseekCall: null })).intent).toBe(intent);
  });

  it('keeps selected drafting context and then consumes it before a later recovery-help request', async () => {
    const transport = vi.fn(async (body: Parameters<typeof handleAssistant>[0]) => handleAssistant(body, { ...base(), deepseekCall: null }));
    const conversation = createAssistantConversation(transport);
    conversation.select('DRAFT_POST');
    const result = await conversation.send({ deviceId, message: 'Tôi vừa bị lừa khi mua hàng, giúp tôi soạn bài cảnh báo cho cộng đồng.' });
    expect(result.card?.kind).toBe('DRAFT');
    expect((result.card?.data as { body: string }).body).toContain('khi mua hàng');
    expect(transport.mock.calls[0][0].chip).toBe('DRAFT_POST');
    expect(conversation.mode).toBeUndefined();
    await conversation.send({ deviceId, chip: 'ANALYZE' });
    const recovery = await conversation.send({ deviceId, message: 'Tôi vừa bị lừa. Giờ tôi phải làm gì?' });
    expect(recovery.intent).toBe('RECOVERY');
    expect(transport.mock.calls[2][0]).not.toHaveProperty('chip');
  });
});

describe('round 2 provider resolution (default client is always a synthetic stub)', () => {
  const states = [
    { name: 'explicit null with live configuration', key: 'synthetic-stub-only', mock: 'false', provider: 'null', calls: 0, score: 25, source: 'AI_UNAVAILABLE' },
    { name: 'undefined with live configuration', key: 'synthetic-stub-only', mock: 'false', provider: 'undefined', calls: 1, score: 65, source: 'MODEL_ASSISTED' },
    { name: 'undefined in mock mode', key: 'synthetic-stub-only', mock: 'true', provider: 'undefined', calls: 0, score: 25, source: 'AI_UNAVAILABLE' },
    { name: 'undefined with missing key', key: '', mock: 'false', provider: 'undefined', calls: 0, score: 25, source: 'AI_UNAVAILABLE' },
    { name: 'injected failing provider', key: 'synthetic-stub-only', mock: 'false', provider: 'throw', calls: 0, score: 25, source: 'AI_UNAVAILABLE' },
    { name: 'injected provider in mock mode', key: '', mock: 'true', provider: 'stub', calls: 0, score: 65, source: 'MODEL_ASSISTED' },
  ];
  it.each(states.flatMap(state => (['ANALYZE', 'CHARITY'] as const).map(chip => ({ ...state, chip }))))
  ('$chip: $name', async (state) => {
    vi.stubEnv('USE_MOCK_AI', state.mock); vi.stubEnv('DEEPSEEK_API_KEY', state.key);
    const injected = vi.fn().mockImplementation(async () => { if (state.provider === 'throw') throw new Error('unavailable'); return modelResponse(); });
    const deepseekCall = state.provider === 'null' ? null : state.provider === 'undefined' ? undefined : injected;
    const result = await handleAssistant({ deviceId, chip: state.chip, message: 'Chào bạn, giao dịch hôm qua của mình có gì cần lưu ý không?' }, { ...base(), deepseekCall });
    expect(defaultProvider).toHaveBeenCalledTimes(state.calls);
    if (state.provider === 'throw' || state.provider === 'stub') expect(injected).toHaveBeenCalledOnce();
    expect(display(result)).toMatchObject({ riskScore: state.score, analysisSource: state.source, fallback: state.source === 'AI_UNAVAILABLE' });
  });

  it.each(['ANALYZE', 'CHARITY'] as const)('keeps %s fast paths SAFE with explicit null even under live configuration', async (chip) => {
    vi.stubEnv('USE_MOCK_AI', 'false'); vi.stubEnv('DEEPSEEK_API_KEY', 'synthetic-stub-only');
    const result = await handleAssistant({ deviceId, chip, message: 'Cảm ơn bạn.' }, { ...base(), deepseekCall: null });
    expect(display(result)).toMatchObject({ riskScore: 0, riskLevel: 'SAFE', fallback: false, analysisSource: 'DETERMINISTIC' });
    expect(defaultProvider).not.toHaveBeenCalled();
  });
});

describe('round 2 real Task11 recovery generator to preview and prefill', () => {
  it.each(['OTP', 'PASSWORD'] as const)('keeps the actual generated %s warning readable through both handoffs', (exposure) => {
    const generated = buildCommunityWarningDraft({ channel: { kind: 'BANK' }, elapsed: 'UNDER_30_MIN', exposed: [exposure] });
    const consumed = consumeComposerPrefill('?soan-canh-bao=1', { getItem: () => JSON.stringify(generated), removeItem: vi.fn() });
    const approved = sanitizeAssistantDraft(generated); // same approval boundary called by AssistantPanel
    for (const draft of [consumed!, approved]) {
      expect(draft.title).toContain('Cảnh báo');
      expect(draft.title).toMatch(/OTP|mật khẩu|mã xác nhận/);
      expect(draft.body).toContain('Mình vừa gặp tình huống lừa đảo');
      expect(draft.body).toContain('Mọi người nhớ kiểm tra kỹ');
      expect(draft.body).not.toContain('[Đã ẩn nội dung có thông tin bảo mật]');
    }
  });

  it('removes real credential values and identifiers from an untrusted draft without accepting a trusted flag', () => {
    const raw = { title: 'Cảnh báo OTP: REVIEWCANARY', body: 'Mã khôi phục: REFCANARY; STK: 4242; gọi ٠٩١٢‑٣٤٥‑٦٧٨; email: mình2@thư.example', trusted: true };
    const consumed = consumeComposerPrefill('?soan-canh-bao=1', { getItem: () => JSON.stringify(raw), removeItem: vi.fn() });
    const approved = sanitizeAssistantDraft(raw);
    for (const draft of [consumed!, approved]) expect(JSON.stringify(draft)).not.toMatch(/REVIEWCANARY|REFCANARY|mình|thư|\p{N}|@/u);
  });
});
