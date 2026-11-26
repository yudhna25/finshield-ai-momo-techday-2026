import { describe, it, expect } from 'vitest';
import { handleReportEscalate } from '@/app/api/shield/_lib/report';
import { createInMemoryRepos } from '@/shared/in-memory-repos';

describe('Report to Ops (no duplicate rows)', () => {
  it('escalates existing AUTO_SIGNAL alert by verdictId without creating duplicate row', async () => {
    const repos = createInMemoryRepos();
    await repos.alerts.upsertAlert({
      verdictId: 'vrd-dup-test', typology: 'FAKE_RECEIPT', riskScore: 88, riskLevel: 'CRITICAL',
      amountVnd: 8_500_000, maskedAccount: '***9911', signals: [], source: 'AUTO_SIGNAL', userReported: false,
    });
    const res = await handleReportEscalate({ verdictId: 'vrd-dup-test' }, { repos });
    expect(res.status).toBe(200);
    const rows = (await repos.alerts.listAlerts(50)).filter((a) => a.verdictId === 'vrd-dup-test');
    expect(rows).toHaveLength(1);
    expect(rows[0].userReported).toBe(true);
  });

  it('is safe to press twice', async () => {
    const repos = createInMemoryRepos();
    await repos.alerts.upsertAlert({
      verdictId: 'vrd-twice', typology: 'PHISHING_QR_URL', riskScore: 95, riskLevel: 'CRITICAL',
      signals: [], source: 'AUTO_SIGNAL', userReported: false,
    });
    const before = (await repos.alerts.listAlerts(500)).length;
    expect((await handleReportEscalate({ verdictId: 'vrd-twice' }, { repos })).status).toBe(200);
    expect((await handleReportEscalate({ verdictId: 'vrd-twice' }, { repos })).status).toBe(200);
    expect((await repos.alerts.listAlerts(500)).length).toBe(before);
  });

  it('returns 404 for an unknown result and 400 for a missing id', async () => {
    const repos = createInMemoryRepos();
    const before = (await repos.alerts.listAlerts(500)).length;
    expect((await handleReportEscalate({ verdictId: 'vrd-khong-co' }, { repos })).status).toBe(404);
    expect((await handleReportEscalate({}, { repos })).status).toBe(400);
    expect((await repos.alerts.listAlerts(500)).length).toBe(before);
  });
});
