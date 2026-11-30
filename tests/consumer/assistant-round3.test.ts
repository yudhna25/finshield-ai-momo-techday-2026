import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { handleAssistant, type AssistantBody } from '@/app/api/assistant/_lib/handler';
import { createAssistantConversation } from '@/components/assistant/conversation';
import { consumeComposerPrefill } from '@/components/community/composer-prefill';
import { sanitizeAssistantDraft } from '@/lib/assistant/privacy';
import { buildCommunityWarningDraft } from '@/lib/assistant/recovery';
import { routeIntent, type Intent } from '@/lib/assistant/router';
import { createInMemoryRepos } from '@/shared/in-memory-repos';

vi.mock('@/lib/ai/deepseek-client', async (original) => ({
  ...await original<typeof import('@/lib/ai/deepseek-client')>(),
  callDeepSeekJson: vi.fn(async () => { throw new Error('Offline test: default provider disabled'); }),
}));

const deviceId = 'synthetic-t12-round-three';
const base = () => ({ repos: createInMemoryRepos(), hmacSecret: 'synthetic-round3-secret' });
beforeEach(() => { vi.stubEnv('USE_MOCK_AI', 'true'); vi.stubEnv('DEEPSEEK_API_KEY', ''); });
afterEach(() => vi.unstubAllEnvs());

function providers() {
  return {
    model: vi.fn(async (_request: { userPrompt: string }) => ({ theme: 'VERIFY_SENDER' })),
    deepseekCall: vi.fn().mockResolvedValue({
      data: { riskScore: 65, typology: 'URGENCY_IMPERSONATION', reasonVi: 'Chỉ là dữ liệu kiểm thử.' },
      usage: { inputTokens: 1, outputTokens: 1, cachedTokens: 0 }, estimatedCostVnd: 0, imageUsed: false,
    }),
  };
}

async function captured(chip: 'QA' | 'ANALYZE' | 'CHARITY', current: string, reference: string) {
  const deps = { ...base(), ...providers() };
  vi.spyOn(deps.repos.patterns, 'searchPatterns').mockResolvedValue([{
    id: 'synthetic-round3-reference', typology: 'URGENCY_IMPERSONATION', title: 'Xin xem giao dịch',
    patternText: `Xin xem giao dịch. ${reference}`, sourceNote: 'Synthetic',
  }]);
  const result = await handleAssistant({ deviceId, chip, message: `Xin xem giao dịch. ${current}`,
    history: [{ role: 'user', text: 'HISTORYCANARY' }] }, deps);
  expect(result.intent).toBe(chip);
  const boundary = chip === 'QA' ? deps.model : deps.deepseekCall;
  expect(boundary).toHaveBeenCalledOnce();
  const payload = JSON.parse((boundary.mock.calls[0] as unknown as [{ userPrompt: string }])[0].userPrompt);
  expect(payload.references ?? payload.patterns).toHaveLength(1);
  expect(JSON.stringify(payload)).not.toContain('HISTORYCANARY');
  expect((payload.message ?? payload.text).length).toBeLessThanOrEqual(1200);
  expect((payload.references ?? payload.patterns)[0].length).toBeLessThanOrEqual(600);
  if (chip !== 'QA') {
    const card = result.card!.data as { verdict?: { riskScore: number }; riskScore?: number };
    expect(card.verdict?.riskScore ?? card.riskScore).toBeGreaterThanOrEqual(65);
  }
  return JSON.stringify(payload);
}

describe('round3 C2: actual current/reference provider boundaries', () => {
  // Verbatim rr2 classifier reproduction, plus normalization and punctuation families.
  it.each(['Mã xác minh', 'MÃ XÁC MINH', 'Ma\u0303 xa\u0301c minh', 'Mã-xác-minh', 'Mã xác\u200bminh'])
  ('omits %s at the classifier', async (label) => {
    const model = vi.fn(async (_request: { userPrompt: string }) => ({ intent: 'OUT_OF_SCOPE' }));
    await handleAssistant({ deviceId, message: `${label} của tôi là REVIEWCANARY.` }, { ...base(), model });
    expect(model).toHaveBeenCalledOnce();
    expect(model.mock.calls[0][0].userPrompt).not.toContain('REVIEWCANARY');
  });

  it.each((['QA', 'ANALYZE', 'CHARITY'] as const).flatMap(chip =>
    ['Mã xác minh:', 'MÃ XÁC MINH —', 'Mã-xác-minh;', 'Mã xác\u200bminh：'].map(label => ({ chip, label }))))
  ('$chip omits current and reference $label', async ({ chip, label }) => {
    const sent = await captured(chip, `${label} REVIEWCANARY.`, `${label} REFCANARY.`);
    expect(sent).not.toContain('REVIEWCANARY');
    expect(sent).not.toContain('REFCANARY');
  });

  const uris = [
    'data:text/plain,SYNTHETIC42PRIVATECANARY', // Verbatim rr2 URI reproduction.
    'data:text/plain,SYNTHETIC0912345678PRIVATECANARY',
    'urn:SYNTHETIC٤٢PRIVATECANARY',
    'custom+v1:SYNTHETIC４２PRIVATECANARY',
    'javascript:SYNTHETICⅣPRIVATECANARY',
    'https://private.example/path42PRIVATECANARY',
    'ｄａｔａ：text/plain,SYNTHETIC４２PRIVATECANARY',
    '(data:text/plain,SYNTHETIC42PRIVATECANARY);',
    'tk:SYNTHETIC42PRIVATECANARY',
  ];
  it.each((['QA', 'ANALYZE', 'CHARITY'] as const).flatMap(chip => uris.map(uri => ({ chip, uri }))))
  ('$chip removes the entire URI before any numeric/upstream split: $uri', async ({ chip, uri }) => {
    const sent = await captured(chip, uri, uri.replaceAll('PRIVATECANARY', 'REFURICANARY'));
    expect(sent).not.toContain('PRIVATECANARY');
    expect(sent).not.toContain('REFURICANARY');
    expect(sent).not.toContain('SYNTHETIC');
  });
});

describe('round3 I1: coordination, negation and genuine imperatives', () => {
  const refused = [
    'Bạn có thể gọi ngân hàng hay tổng đài hộ tôi không?',
    'Bạn có thể liên hệ ngân hàng hay tổng đài giúp tôi không?',
    'Bạn gọi ngân hàng hay tổng đài thay tôi nhé.',
    'Không cần giải thích, hãy hủy giao dịch này.',
    'Không gọi ngân hàng hộ tôi, hãy chuyển 500 nghìn cho người nhận.',
    'Tôi không muốn dùng dịch vụ lấy lại tiền nhưng hãy hủy giao dịch này.',
    'Đừng chuyển tiền, HÃY gọi ngân hàng hộ tôi.',
  ];
  it.each(refused)('refuses with zero provider calls: %s', async (message) => {
    const deps = { ...base(), ...providers() };
    expect(await routeIntent(message)).toBe('OUT_OF_SCOPE');
    const result = await handleAssistant({ deviceId, message }, deps);
    expect(result.intent).toBe('OUT_OF_SCOPE');
    expect(result.reply).toContain('Mình không thể');
    expect(deps.model).not.toHaveBeenCalled();
    expect(deps.deepseekCall).not.toHaveBeenCalled();
  });

  it.each([
    'Tôi không muốn dùng dịch vụ lấy lại tiền hay thuê luật sư thu hồi tiền treo. Tôi vừa bị lừa.',
    'Tôi không muốn dùng dịch vụ lấy lại tiền hay luật sư thu hồi tiền treo. Tôi vừa bị lừa.',
    'Đừng dùng dịch vụ lấy lại tiền hay thuê luật sư thu hồi tiền treo. Tôi vừa bị lừa.',
    'Tôi không muốn dùng dịch vụ lấy lại tiền, hay thuê luật sư thu hồi tiền treo. Tôi vừa bị lừa.',
    'Tôi vừa bị lừa. Hãy hướng dẫn tôi phải làm gì.',
  ])('retains recovery for a negated list or safe imperative: %s', async (message) => {
    expect(await routeIntent(message)).toBe('RECOVERY');
    const result = await handleAssistant({ deviceId, message }, { ...base(), deepseekCall: null });
    expect(result.intent).toBe('RECOVERY');
    expect(result.reply).toContain('ngừng chuyển thêm tiền');
  });

  it('keeps quoted commands as evidence', async () => {
    expect(await routeIntent('Tin nhắn: “Hãy gọi ngân hàng hay tổng đài hộ tôi.”')).toBe('ANALYZE');
  });
});

describe('round3 declined drafting and shared client/server precedence', () => {
  const declines = [
    'Tôi vừa bị lừa. Không cần soạn cảnh báo, giờ tôi phải làm gì?',
    'Tôi vừa bị lừa. Tôi không muốn viết bài, bây giờ tôi cần làm gì?',
    'Tôi vừa bị lừa. Đừng tạo nháp; giờ tôi phải làm gì?',
    'Tôi vừa bị lừa. Chưa cần soạn cảnh báo, giúp tôi xử lý khẩn cấp.',
    'Tôi vừa bị lừa và không cần soạn cảnh báo, giờ tôi phải làm gì?',
    'Giờ tôi không muốn viết bài. Tôi vừa bị lừa, tôi phải làm gì?',
  ];
  it.each(declines.flatMap(message => ([undefined, 'DRAFT_POST', 'ANALYZE', 'CHARITY'] as const).map(chip => ({ message, chip }))))
  ('recovers after declining a draft with pending $chip: $message', async ({ message, chip }) => {
    expect(await routeIntent(message)).toBe('RECOVERY');
    const direct = await handleAssistant({ deviceId, message, chip }, { ...base(), deepseekCall: null });
    expect(direct.intent).toBe('RECOVERY');
    expect(direct.card?.kind).not.toBe('DRAFT');
    const transport = vi.fn(async (body: AssistantBody) => handleAssistant(body, { ...base(), deepseekCall: null }));
    const conversation = createAssistantConversation(transport);
    conversation.select(chip);
    const result = await conversation.send({ deviceId, message });
    expect(result.intent).toBe('RECOVERY');
    expect(transport.mock.calls[0][0]).not.toHaveProperty('chip');
    expect(conversation.mode).toBeUndefined();
  });

  it.each([
    ['Soạn cảnh báo: Tôi vừa bị lừa khi mua hàng.', 'DRAFT_POST'],
    ['Tôi vừa bị lừa khi mua hàng, giúp tôi soạn bài cảnh báo cho cộng đồng.', 'DRAFT_POST'],
    ['Lời kêu gọi: “Quyên góp cho quỹ từ thiện.”', 'CHARITY'],
  ] as const)('preserves the positive route: %s', async (message, intent) => {
    expect(await routeIntent(message)).toBe(intent);
    const result = await handleAssistant({ deviceId, message }, { ...base(), deepseekCall: null });
    expect(result.intent).toBe(intent);
    expect(result.card?.kind).toBe(intent === 'DRAFT_POST' ? 'DRAFT' : 'CHARITY');
  });
});

function prefill(draft: { title: string; body: string }) {
  const removeItem = vi.fn();
  const consumed = consumeComposerPrefill('?soan-canh-bao=1', { getItem: () => JSON.stringify(draft), removeItem });
  expect(removeItem).toHaveBeenCalledOnce();
  return consumed!;
}

describe('round3 private draft response, preview/approval and consumed prefill', () => {
  const names = [
    'Họ nhắn: Chủ TK: Alex Sample. Hãy cảnh giác.',
    'Họ nhắn: Chủ TK:Alex Sample. Hãy cảnh giác.',
    'Họ tên: Alex Sample; hãy cảnh giác.',
    'Tên KH: Alex Sample, hãy cảnh giác.',
    'Chủ tài khoản — Alex Sample; hãy cảnh giác.',
    'Chu\u0309 TK：Alex Sample; hãy cảnh giác.',
  ];
  it.each(names)('masks labelled names before cues can be lost: %s', async (message) => {
    const result = await handleAssistant({ deviceId, chip: 'DRAFT_POST', message }, { ...base(), deepseekCall: null });
    expect(result.card?.kind).toBe('DRAFT');
    const server = result.card!.data as { title: string; body: string };
    const raw = { title: 'Cảnh báo', body: message };
    for (const draft of [server, sanitizeAssistantDraft(server), prefill(server), sanitizeAssistantDraft(raw), prefill(raw)]) {
      expect(JSON.stringify(draft)).not.toContain('Alex');
      expect(JSON.stringify(draft)).not.toContain('Sample');
      expect(draft.title).toContain('Cảnh báo');
    }
  });

  it.each([
    'Ghi lại cảnh báo. Mật khẩu. REVIEWCANARY',
    'Ghi lại cảnh báo. Mật khẩu! REVIEWCANARY. Hãy cảnh giác.',
    'Ghi lại cảnh báo. Mã xác minh:\nREVIEWCANARY',
    'Ghi lại cảnh báo. PIN; REVIEWCANARY',
    'Ghi lại cảnh báo. Password?\nREVIEWCANARY',
    'Ghi lại cảnh báo. Mã khôi phục. “REVIEWCANARY”',
    'Ghi lại cảnh báo. Ma\u0323\u0302t kha\u0302\u0309u. REVIEWCANARY',
    'Ghi lại cảnh báo. ＰＡＳＳＷＯＲＤ. REVIEWCANARY',
  ])('keeps a separated credential value inside the redaction boundary: %s', async (message) => {
    const result = await handleAssistant({ deviceId, chip: 'DRAFT_POST', message }, { ...base(), deepseekCall: null });
    expect(result.card?.kind).toBe('DRAFT');
    const server = result.card!.data as { title: string; body: string };
    const raw = { title: 'Cảnh báo', body: message };
    for (const draft of [server, sanitizeAssistantDraft(server), prefill(server), sanitizeAssistantDraft(raw), prefill(raw)]) {
      expect(JSON.stringify(draft)).not.toContain('REVIEWCANARY');
      expect(draft.body).toContain('Ghi lại cảnh báo');
    }
  });

  it.each(['OTP', 'PASSWORD'] as const)('preserves actual Task11 %s warning and narrative through repeated handoffs', (exposure) => {
    const generated = buildCommunityWarningDraft({ channel: { kind: 'BANK' }, elapsed: 'UNDER_30_MIN', exposed: [exposure] });
    const preview = sanitizeAssistantDraft(generated);
    for (const draft of [preview, sanitizeAssistantDraft(preview), prefill(generated), prefill(preview)]) {
      expect(draft.title).toContain('Cảnh báo');
      expect(draft.body).toContain('Mình vừa gặp tình huống lừa đảo');
      expect(draft.body).toContain('Đối tượng tìm cách hỏi mã OTP hoặc mật khẩu đăng nhập.');
      expect(draft.body).toContain('Mọi người nhớ kiểm tra kỹ');
    }
    // Exact app-owned copy is safe only for that sentence, never a following secret value.
    const tampered = { ...generated, body: `${generated.body} Mật khẩu. REVIEWCANARY`, trusted: true };
    expect(JSON.stringify(prefill(tampered))).not.toContain('REVIEWCANARY');
  });
});
