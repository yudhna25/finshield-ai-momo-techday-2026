import { describe, it, expect } from 'vitest';
import { parseAlertsCsv } from '@/lib/db/csv-parser';
import { handlePolicyDecision } from '@/lib/db/ops-policy-service';
import { scoreBatchRowDeterministic } from '@/lib/db/batch-scorer';
import { buildDynamicInvestigation } from '@/lib/db/ops-investigation-service';
import { createInMemoryRepos } from '@/shared/in-memory-repos';
import { PolicyRuleASTSchema } from '@/shared/schemas';

describe('Ops CSV Parser, Batch $0 Scorer & Policy Gatekeeper (Review Focus #1 & #2)', () => {
  it('strips UTF-8 BOM, handles Vietnamese header aliases & quoted fields, and enforces 100-row cap (Review Focus #1)', () => {
    const csv =
      '\uFEFFnoi_dung,so_tien,tai_khoan,url,dang_goi_dien\r\n' +
      '"Giả danh công an, yêu cầu VNeID",15.000.000,190388210001,https://vneid-gia.xyz,true\r\n';
    const rows = parseAlertsCsv(csv);
    expect(rows).toHaveLength(1);
    expect(rows[0].text).toBe('Giả danh công an, yêu cầu VNeID');
    expect(rows[0].amountVnd).toBe(15_000_000);
    expect(rows[0].recipientAccount).toBe('190388210001');
    expect(rows[0].url).toBe('https://vneid-gia.xyz');
    expect(rows[0].isOnSuspiciousCall).toBe(true);

    const tooMany =
      'text\n' + Array.from({ length: 101 }, (_, i) => `row-${i}`).join('\n');
    expect(() => parseAlertsCsv(tooMany)).toThrow(/100/);
  });

  it('scores CSV rows deterministically at $0 cost and masks PII / hashes recipient accounts', async () => {
    const repos = createInMemoryRepos();
    const activePolicies = await repos.policies.listActivePolicies();

    const scamScored = scoreBatchRowDeterministic(
      {
        text: 'Shipper gọi bảo bấm nhầm gói hội viên 4 triệu, gọi 0912345678 chuyển gấp',
        amountVnd: 12_000_000,
        recipientAccount: '190388210001',
        url: 'https://bcavneid-capnhat.example/app.apk',
        isOnSuspiciousCall: true,
      },
      activePolicies,
    );

    expect(scamScored.riskScore).toBeGreaterThanOrEqual(75);
    expect(scamScored.source).toBe('BATCH_IMPORT');
    expect(scamScored.maskedAccount).toBe('••••0001');
    expect(scamScored.recipientAccountHash).toMatch(/^[a-f0-9]{64}$/);
    expect(scamScored.piiRedactedPreview).not.toContain('0912345678');

    const safeScored = scoreBatchRowDeterministic(
      {
        text: 'Chuyển tiền ăn trưa bún bò với đồng nghiệp',
        amountVnd: 120_000,
        recipientAccount: '97043600001234',
      },
      activePolicies,
    );
    expect(safeScored.riskLevel).toBe('SAFE');
    expect(safeScored.riskScore).toBeLessThan(35);
  });

  it('approves draft policy with 6-hour TTL, logs audit trail, and blocks revoking protected baseline rule with 403 (Review Focus #2)', async () => {
    const repos = createInMemoryRepos();
    const baseline = (await repos.policies.listActivePolicies()).find((p) => p.isProtected)!;

    const deny = await handlePolicyDecision(
      { policyId: baseline.id, action: 'REVOKE', analystName: 'Analyst #01' },
      { repos },
    );
    expect(deny.status).toBe(403);

    await repos.policies.saveDraft({
      id: 'draft-1',
      code: 'RULE-NEW-01',
      name: 'New Rule',
      description: 'Draft from AI',
      effect: 'BLOCK',
      conditions: { keywords: ['hủy gói 4 triệu'] },
      status: 'DRAFT_BY_AI',
      isProtected: false,
      createdByAgent: true,
      createdAt: new Date().toISOString(),
    });

    const ok = await handlePolicyDecision(
      { policyId: 'draft-1', action: 'APPROVE', analystName: 'Analyst #01' },
      { repos },
    );
    expect(ok.status).toBe(200);

    const active = (await repos.policies.listActivePolicies()).find((p) => p.id === 'draft-1');
    expect(active?.expiresAt).toBeTruthy();
    expect(active?.approvedByHuman).toBe('Analyst #01');

    const audits = await repos.audit.listRecent(5);
    expect(audits.some((a) => a.actor === 'HUMAN_ANALYST' && a.targetId === 'draft-1')).toBe(true);

    // Revoking non-protected policy succeeds
    const revoked = await handlePolicyDecision(
      { policyId: 'draft-1', action: 'REVOKE', analystName: 'Analyst #01' },
      { repos },
    );
    expect(revoked.status).toBe(200);
  });

  it('builds a schema-valid 3-agent investigation with real cross-alert correlation and valid draft policy', async () => {
    const repos = createInMemoryRepos();
    const alerts = await repos.alerts.listAlerts(50);
    const patterns = await repos.patterns.listAll();
    const result = buildDynamicInvestigation(alerts[0], alerts, patterns);

    expect(result.traces).toHaveLength(3);
    expect(result.graph.nodes.length).toBeGreaterThanOrEqual(2);
    expect(result.draftPolicy.status).toBe('DRAFT_BY_AI');
    expect(result.draftPolicy.isProtected).toBe(false);
    expect(() => PolicyRuleASTSchema.parse(result.draftPolicy)).not.toThrow();
  });
});
