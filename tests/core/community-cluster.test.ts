import { randomUUID } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { analyzeShieldInput } from '@/lib/ai/consumer-agent';
import { redactPii } from '@/lib/detectors/pii-redactor';
import { createInMemoryRepos } from '@/shared/in-memory-repos';

vi.mock('node:crypto', async importOriginal => {
  const crypto = await importOriginal<typeof import('node:crypto')>();
  return { ...crypto, randomUUID: vi.fn(crypto.randomUUID) };
});

const account = '123456789012';
const bankCode = 'TEST';
const hmacSecret = 'community-test-secret';
const recipientAccountHash = redactPii({ recipientAccount: account, bankCode }, hmacSecret).recipientAccountHash;
const input = { channel: 'TRANSFER', recipientAccount: account, bankCode } as const;

describe('community cluster evidence', () => {
  let repos: ReturnType<typeof createInMemoryRepos>;

  beforeEach(() => {
    repos = createInMemoryRepos();
  });

  function seedAlert(verdictId: string, hash = recipientAccountHash) {
    return repos.alerts.upsertAlert({
      verdictId, recipientAccountHash: hash, riskScore: 80, riskLevel: 'CRITICAL',
      typology: 'URGENCY_IMPERSONATION', signals: [], source: 'AUTO_SIGNAL', userReported: false,
    });
  }

  it.each([[1, 'CAUTION', 10], [2, 'CAUTION', 10], [3, 'HIGH', 25]] as const)(
    'shows an anonymous count for %i matching alerts', async (count, severity, scoreDelta) => {
      await seedAlert('other-account', '0'.repeat(64));
      for (let i = 0; i < count; i++) await seedAlert(`match-${i}`);
      const listAlerts = vi.spyOn(repos.alerts, 'listAlerts');

      const verdict = await analyzeShieldInput(input, { repos, hmacSecret, deepseekCall: null });

      expect(listAlerts).toHaveBeenCalledExactlyOnceWith(500);
      expect(verdict.signals.find(signal => signal.id === 'community-cluster')).toEqual({
        id: 'community-cluster', layer: 'THREAT_KB', category: 'MULE_GRAPH', severity,
        title: 'Cộng đồng đã cảnh báo tài khoản này',
        evidence: `Tài khoản nhận nằm trong cụm ${count} cảnh báo ẩn danh (định danh HMAC, không lộ số tài khoản).`,
        scoreDelta,
      });
      expect(JSON.stringify(verdict)).not.toContain(account);
      expect(JSON.stringify(verdict)).not.toContain(recipientAccountHash);
      expect(verdict.riskLevel).toBe('SAFE');
      expect(await repos.alerts.listAlerts()).toEqual(expect.not.arrayContaining([
        expect.objectContaining({ verdictId: verdict.verdictId }),
      ]));
    },
  );

  it('compares the hash after the model extracts the recipient', async () => {
    await seedAlert('ocr-match');
    const model = vi.fn().mockResolvedValue({
      data: { riskScore: 60, typology: 'FAKE_RECEIPT', recipientAccount: account, bankCode },
      usage: { cachedTokens: 0 }, estimatedCostVnd: 3,
    });
    const verdict = await analyzeShieldInput({ channel: 'RECEIPT_CHECK', text: 'Kiểm tra nội dung biên lai giúp tôi.' },
      { repos, hmacSecret, deepseekCall: model });
    expect(verdict.signals).toContainEqual(expect.objectContaining({ id: 'community-cluster', severity: 'CAUTION' }));
    expect(verdict.riskScore).toBe(60);
    expect((await repos.alerts.listAlerts())[0]).toMatchObject({
      verdictId: verdict.verdictId, recipientAccountHash, signals: verdict.signals,
    });
  });

  it('excludes the current verdict from the anonymous count', async () => {
    const verdictId = '00000000-0000-4000-8000-000000000001';
    await seedAlert(verdictId);
    const listAlerts = vi.spyOn(repos.alerts, 'listAlerts');
    vi.mocked(randomUUID).mockReturnValueOnce(verdictId);
    const verdict = await analyzeShieldInput(input, { repos, hmacSecret, deepseekCall: null });
    expect(verdict.verdictId).toBe(verdictId);
    expect(listAlerts).toHaveBeenCalledExactlyOnceWith(500);
    expect(verdict.signals.some(signal => signal.id === 'community-cluster')).toBe(false);
  });

  it('skips the lookup without a recipient and still returns a verdict on lookup failure', async () => {
    const listAlerts = vi.spyOn(repos.alerts, 'listAlerts').mockRejectedValue(new Error('DB unavailable'));
    const deps = { repos, hmacSecret, deepseekCall: null };
    await analyzeShieldInput({ channel: 'TRANSFER' }, deps);
    expect(listAlerts).not.toHaveBeenCalled();

    const verdict = await analyzeShieldInput(input, deps);
    expect(listAlerts).toHaveBeenCalledExactlyOnceWith(500);
    expect(verdict).toMatchObject({ riskLevel: 'SAFE', signals: [] });
  });
});
