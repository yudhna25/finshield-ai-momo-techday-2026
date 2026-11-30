import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { handleAssistant } from '@/app/api/assistant/_lib/handler';
import { consumeComposerPrefill } from '@/components/community/composer-prefill';
import { maskAssistantPrivateText, sanitizeAssistantDraft } from '@/lib/assistant/privacy';
import { createInMemoryRepos } from '@/shared/in-memory-repos';

vi.mock('@/lib/ai/deepseek-client', async original => ({
  ...await original<typeof import('@/lib/ai/deepseek-client')>(),
  callDeepSeekJson: vi.fn(async () => { throw new Error('Default provider disabled in privacy tests'); }),
}));

const deviceId = 'direct-privacy-boundaries-device';
beforeEach(() => { vi.stubEnv('USE_MOCK_AI', 'true'); vi.stubEnv('DEEPSEEK_API_KEY', ''); });
afterEach(() => vi.unstubAllEnvs());

function dependencies() {
  return {
    repos: createInMemoryRepos(), hmacSecret: 'synthetic-direct-privacy-secret',
    model: vi.fn(async (_request: { userPrompt: string }) => ({ theme: 'VERIFY_SENDER' })),
    deepseekCall: vi.fn().mockResolvedValue({
      data: { riskScore: 65, typology: 'URGENCY_IMPERSONATION', reasonVi: 'Synthetic assessment' },
      usage: { inputTokens: 1, outputTokens: 1, cachedTokens: 0 }, estimatedCostVnd: 0, imageUsed: false,
    }),
  };
}

function prefill(draft: { title: string; body: string }) {
  return consumeComposerPrefill('?soan-canh-bao=1', { getItem: () => JSON.stringify({ ...draft, trusted: true }), removeItem() {} });
}

describe('privacy boundaries retain credential provenance until masking', () => {
  const privateInputs = [
    'password:FIRSTWORD CURRENTSECRET',
    'pwd:FIRSTWORD CURRENTSECRET',
    'PASSWORD：FIRSTWORD CURRENTSECRET',
    'ＰＡＳＳＷＯＲＤ：FIRSTWORD CURRENTSECRET',
    'password:FIRSTWORD\nCURRENTSECRET',
    'ⓓⓐⓣⓐ:text/plain,SYNTHETIC42CURRENTSECRET',
    '𝚍𝚊𝚝𝚊:text/plain,SYNTHETIC٤٢CURRENTSECRET',
    'ｄａｔａ：text/plain,SYNTHETIC４２CURRENTSECRET',
  ];

  it.each((['QA', 'ANALYZE', 'CHARITY'] as const).flatMap(chip => privateInputs.map(value => ({ chip, value }))))
  ('$chip withholds full current/reference values: $value', async ({ chip, value }) => {
    const deps = dependencies();
    vi.spyOn(deps.repos.patterns, 'searchPatterns').mockResolvedValue([{
      id: 'synthetic-private-reference', typology: 'URGENCY_IMPERSONATION', title: 'Xin xem giao dịch',
      patternText: 'Xin xem giao dịch. ' + value.replaceAll('CURRENTSECRET', 'REFSECRET'), sourceNote: 'Synthetic',
    }]);
    const result = await handleAssistant({ deviceId, chip, message: 'Xin xem giao dịch. ' + value,
      history: [{ role: 'user', text: 'HISTORYSECRET' }] }, deps);
    expect(result.intent).toBe(chip);
    const provider = chip === 'QA' ? deps.model : deps.deepseekCall;
    expect(provider).toHaveBeenCalledOnce();
    const sent = JSON.parse((provider.mock.calls[0] as unknown as [{ userPrompt: string }])[0].userPrompt);
    expect(sent.references ?? sent.patterns).toHaveLength(1);
    expect(JSON.stringify(sent)).not.toMatch(/FIRSTWORD|CURRENTSECRET|REFSECRET|HISTORYSECRET/);
  });

  it.each(privateInputs.slice(0, 4))('withholds a whole passphrase at the classifier: %s', async message => {
    const model = vi.fn(async (_request: { userPrompt: string }) => ({ intent: 'OUT_OF_SCOPE' }));
    await handleAssistant({ deviceId, message }, { ...dependencies(), model });
    expect(model).toHaveBeenCalledOnce();
    expect(model.mock.calls[0][0].userPrompt).not.toMatch(/FIRSTWORD|CURRENTSECRET/);
  });

  const draftInputs = [
    'Ghi lại cảnh báo. password:FIRSTWORD CURRENTSECRET',
    'Ghi lại cảnh báo. pwd:FIRSTWORD CURRENTSECRET',
    'Ghi lại cảnh báo. Chủ TK: Alex Sample. Mật khẩu.\nCURRENTSECRET',
    'Ghi lại cảnh báo. Chủ TK:Alex Sample. PASSWORD:\nCURRENTSECRET',
    'Ghi lại cảnh báo. Họ tên: Alex Sample. Mã xác minh:\nCURRENTSECRET',
  ];
  it.each(draftInputs)('masks credentials before other filters can erase their labels: %s', async message => {
    const deps = dependencies();
    const result = await handleAssistant({ deviceId, message, chip: 'DRAFT_POST' }, deps);
    expect(result.card?.kind).toBe('DRAFT');
    const server = result.card!.data as { title: string; body: string };
    const raw = { title: 'Cảnh báo', body: message };
    for (const draft of [server, sanitizeAssistantDraft(server), prefill(server), sanitizeAssistantDraft(raw), prefill(raw)]) {
      expect(JSON.stringify(draft)).not.toMatch(/FIRSTWORD|CURRENTSECRET|Alex Sample/);
      expect(draft?.body).toContain('Ghi lại cảnh báo');
    }
    expect(deps.model).not.toHaveBeenCalled();
    expect(deps.deepseekCall).not.toHaveBeenCalled();
  });

  it.each(['password:FIRSTWORD CURRENTSECRET', 'ＰＡＳＳＷＯＲＤ：FIRSTWORD CURRENTSECRET'])
  ('does not remove a title credential cue before its value: %s', title => {
    const draft = { title, body: 'Nội dung cảnh báo chưa chứa thông tin riêng tư.' };
    expect(JSON.stringify(sanitizeAssistantDraft(draft))).not.toMatch(/FIRSTWORD|CURRENTSECRET/);
    expect(JSON.stringify(prefill(draft))).not.toMatch(/FIRSTWORD|CURRENTSECRET/);
  });

  it('retains useful prose while withholding numeric categories before compatibility normalization', () => {
    const projected = maskAssistantPrivateText('Mình vừa gặp chiêu giao hàng giả. STK: ⅧⅨ; cần cảnh giác.');
    expect(projected).toContain('chiêu giao hàng giả');
    expect(projected).not.toMatch(/Ⅷ|Ⅸ|VIII|IX|\p{N}/u);
  });
});
