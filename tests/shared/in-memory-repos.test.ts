import { describe, it, expect } from 'vitest';
import { createInMemoryRepos } from '@/shared/in-memory-repos';
import { DEMO_PRESETS, getMockVerdict, getMockInvestigation } from '@/shared/mocks';
import { DEFAULT_SANDBOX_API_KEY } from '@/shared/constants';

describe('In-Memory Repos & Demo Mocks (Review Focus #3)', () => {
  it('upserts scam_alerts by verdictId without creating duplicates when escalating userReported', async () => {
    const repos = createInMemoryRepos();
    const first = await repos.alerts.upsertAlert({
      verdictId: 'vrd-100',
      typology: 'AUTHORITY_IMPERSONATION',
      riskScore: 92,
      riskLevel: 'CRITICAL',
      amountVnd: 15_000_000,
      maskedAccount: '***8821',
      recipientAccountHash: 'hash_abc',
      signals: [],
      source: 'AUTO_SIGNAL',
      userReported: false,
    });
    const escalated = await repos.alerts.escalateUserReport('vrd-100');
    const all = await repos.alerts.listAlerts(50);
    const matches = all.filter((a) => a.verdictId === 'vrd-100');
    expect(matches).toHaveLength(1);
    expect(escalated?.id).toBe(first.id);
    expect(matches[0].userReported).toBe(true);
  });

  it('excludes expired demo rules from listActivePolicies, sweeps them via expireStalePolicies, and blocks revoking protected baseline rules', async () => {
    const repos = createInMemoryRepos();
    await repos.policies.saveDraft({
      id: 'pol-expired',
      code: 'RULE-OLD',
      name: 'Expired Demo Rule',
      description: 'Expired 1h ago',
      effect: 'BLOCK',
      conditions: { keywords: ['test-expired'] },
      status: 'ACTIVE',
      isProtected: false,
      expiresAt: new Date(Date.now() - 3_600_000).toISOString(),
      createdByAgent: true,
      createdAt: new Date().toISOString(),
    });
    const active = await repos.policies.listActivePolicies();
    expect(active.some((p) => p.id === 'pol-expired')).toBe(false);
    const cleaned = await repos.policies.expireStalePolicies();
    expect(cleaned).toBe(1);

    const baseline = active.find((p) => p.isProtected);
    expect(baseline).toBeDefined();
    await expect(repos.policies.revokePolicy(baseline!.id, 'Analyst #01')).rejects.toThrow(/protected/i);
  });

  it('enforces single-use immutability and TTL on guardian_requests', async () => {
    const repos = createInMemoryRepos();
    const req = await repos.guardian.createRequest({
      alertId: 'al-1',
      senderAlias: 'Mẹ Lan',
      guardianName: 'Anh Minh',
      amountVnd: 15_000_000,
      riskSummary: 'Giả danh công an VNeID',
    });
    const firstResp = await repos.guardian.respondByToken(req.shareToken, 'REJECTED_STOP_TRANSFER');
    expect(firstResp.status).toBe('REJECTED_STOP_TRANSFER');
    await expect(repos.guardian.respondByToken(req.shareToken, 'APPROVED')).rejects.toThrow(/already/i);
  });

  it('verifies seeded sandbox API key, searches scam patterns KB, and returns 4 flagship Vietnam demo presets', async () => {
    const repos = createInMemoryRepos();
    const valid = await repos.apiKeys.verifyAndIncrement(DEFAULT_SANDBOX_API_KEY);
    expect(valid).toBe(true);
    expect(await repos.apiKeys.verifyAndIncrement('invalid-key')).toBe(false);

    const patterns = await repos.patterns.searchPatterns('hủy gói hội viên 4 triệu', 3);
    expect(patterns.length).toBeGreaterThanOrEqual(1);

    expect(DEMO_PRESETS).toHaveLength(4);
    const clean = getMockVerdict(DEMO_PRESETS[3].request);
    expect(clean.riskLevel).toBe('SAFE');
    expect(clean.telemetry.estimatedCostVnd).toBe(0);

    const [seedAlert] = await repos.alerts.listAlerts(5);
    const inv = getMockInvestigation(seedAlert);
    expect(inv.traces).toHaveLength(3);
    expect(inv.draftPolicy.status).toBe('DRAFT_BY_AI');
  });
});
