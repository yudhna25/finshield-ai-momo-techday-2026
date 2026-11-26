import crypto from 'node:crypto';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { scoreBatchRowDeterministic } from '@/lib/db/batch-scorer';
import { POST as postOpsAlerts } from '@/app/api/ops/alerts/route';
import { POST as postOpsInvestigate } from '@/app/api/ops/investigate/route';
import { handlePolicyDecision } from '@/lib/db/ops-policy-service';
import { createAlertsRepo } from '@/lib/db/alerts-repo';
import { isIsolatedEntityGraph } from '@/components/ops/graph-layout';
import { createInMemoryRepos } from '@/shared/in-memory-repos';
import { resetServerReposCache, getServerRepos } from '@/lib/db';
import { issueOpsSessionCookieValue, OPS_SESSION_COOKIE } from '@/lib/db/ops-session';

function signedOpsCookie(): string {
  return `${OPS_SESSION_COOKIE}=${issueOpsSessionCookieValue({ analystName: 'Analyst #01', mode: 'DEMO' })}`;
}

describe('Plan 3 Final Review Regression Fixes (Critical #1 & Important #1-#5)', () => {
  const originalHmac = process.env.FINSHIELD_HMAC_SECRET;
  const originalSalt = process.env.PII_HASH_SALT;

  beforeEach(() => {
    resetServerReposCache();
    delete process.env.FINSHIELD_HMAC_SECRET;
    delete process.env.PII_HASH_SALT;
  });

  afterEach(() => {
    resetServerReposCache();
    if (originalHmac !== undefined) process.env.FINSHIELD_HMAC_SECRET = originalHmac;
    else delete process.env.FINSHIELD_HMAC_SECRET;
    if (originalSalt !== undefined) process.env.PII_HASH_SALT = originalSalt;
    else delete process.env.PII_HASH_SALT;
  });

  it('Critical #1: honors FINSHIELD_HMAC_SECRET (from .env.example) when hashing recipient accounts', () => {
    process.env.FINSHIELD_HMAC_SECRET = 'prod-hmac-secret-test-value-2026';
    const scored = scoreBatchRowDeterministic(
      {
        text: 'Giả danh công an yêu cầu chuyển khoản',
        recipientAccount: '190388210001',
        bankCode: '970407',
      },
      [],
    );

    const expected = crypto
      .createHmac('sha256', 'prod-hmac-secret-test-value-2026')
      .update('970407:190388210001')
      .digest('hex');
    expect(scored.recipientAccountHash).toBe(expected);
  });

  it('Important #1: returns HTTP 400 (not 500) for CSV with valid headers but zero usable rows, and caps oversized CSV', async () => {
    const emptyContentCsv = 'noi_dung,so_tien\n,1500000\n';
    const res1 = await postOpsAlerts(
      new Request('http://localhost/api/ops/alerts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: signedOpsCookie(),
        },
        body: JSON.stringify({ csv: emptyContentCsv }),
      }),
    );
    expect(res1.status).toBe(400);

    const hugeCsv = 'noi_dung\n' + 'A'.repeat(600 * 1024);
    const res2 = await postOpsAlerts(
      new Request('http://localhost/api/ops/alerts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: signedOpsCookie(),
        },
        body: JSON.stringify({ csv: hugeCsv }),
      }),
    );
    expect(res2.status).toBe(400);
  });

  it('Important #2: blocks APPROVE overrides from weakening protected baseline policies with HTTP 403', async () => {
    const repos = createInMemoryRepos();
    const baseline = (await repos.policies.listActivePolicies()).find((p) => p.isProtected)!;
    const originalEffect = baseline.effect;

    const res = await handlePolicyDecision(
      {
        policyId: baseline.id,
        action: 'APPROVE',
        analystName: 'Analyst #01',
        overrideEffect: 'WARN',
        overrideMinAmountVnd: 999_999_999,
      },
      { repos },
    );

    expect(res.status).toBe(403);
    expect(res.body.error).toBe('PROTECTED_POLICY');
    const after = await repos.policies.getById(baseline.id);
    expect(after?.effect).toBe(originalEffect);
    expect(after?.conditions.minAmountVnd).toBeUndefined();
  });

  it('Important #3: rounds decimal numbers for Postgres INTEGER/BIGINT columns and recovers on 23505 upsert race', async () => {
    let insertedPayload: Record<string, unknown> | null = null;
    let updatedPayload: Record<string, unknown> | null = null;
    let selectCount = 0;

    const fakeSupabase = {
      from: () => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => {
              selectCount += 1;
              if (selectCount === 1) {
                return { data: null, error: null };
              }
              return {
                data: {
                  id: 'alert-race-1',
                  verdict_id: 'vrd-race-1',
                  typology: 'URGENCY_IMPERSONATION',
                  risk_score: 65,
                  risk_level: 'HIGH',
                  amount_vnd: 1500001,
                  masked_account: '***8821',
                  recipient_account_hash: null,
                  domain_normalized: null,
                  device_hash: null,
                  account_age_days: 10,
                  pii_redacted_preview: 'Test',
                  signals_json: [],
                  status: 'NEW',
                  source: 'AUTO_SIGNAL',
                  user_reported: false,
                  created_at: '2026-11-26T00:00:00.000Z',
                },
                error: null,
              };
            },
          }),
        }),
        insert: (payload: Record<string, unknown>) => {
          insertedPayload = payload;
          return {
            select: () => ({
              single: async () => ({
                data: null,
                error: { code: '23505', message: 'duplicate key value violates unique constraint' },
              }),
            }),
          };
        },
        update: (payload: Record<string, unknown>) => {
          updatedPayload = payload;
          return {
            eq: () => ({
              select: () => ({
                single: async () => ({
                  data: {
                    id: 'alert-race-1',
                    verdict_id: 'vrd-race-1',
                    typology: 'URGENCY_IMPERSONATION',
                    risk_score: Number(payload.risk_score),
                    risk_level: String(payload.risk_level),
                    amount_vnd: 1500001,
                    masked_account: '***8821',
                    recipient_account_hash: null,
                    domain_normalized: null,
                    device_hash: null,
                    account_age_days: 10,
                    pii_redacted_preview: 'Test',
                    signals_json: [],
                    status: 'NEW',
                    source: String(payload.source),
                    user_reported: Boolean(payload.user_reported),
                    created_at: '2026-11-26T00:00:00.000Z',
                  },
                  error: null,
                }),
              }),
            }),
          };
        },
      }),
    };

    const repo = createAlertsRepo(fakeSupabase as never);
    const saved = await repo.upsertAlert({
      verdictId: 'vrd-race-1',
      typology: 'URGENCY_IMPERSONATION',
      riskScore: 91.6,
      riskLevel: 'CRITICAL',
      amountVnd: 1_500_000.75,
      accountAgeDays: 10.4,
      signals: [],
      source: 'USER_REPORT',
      userReported: true,
    });

    expect(Number.isInteger(insertedPayload?.['amount_vnd'])).toBe(true);
    expect(Number.isInteger(insertedPayload?.['risk_score'])).toBe(true);
    expect(updatedPayload?.['risk_level']).toBe('CRITICAL');
    expect(saved.riskScore).toBe(92);
    expect(saved.userReported).toBe(true);
  });

  it('Important #4: detects isolated alert even when a single victim links to a phishing domain (0 cross-linked accounts)', () => {
    expect(
      isIsolatedEntityGraph({
        caseId: 'c-iso-dom',
        nodes: [
          { id: 'v1', type: 'VICTIM_SIM', label: 'Nạn nhân #1', riskScore: 88 },
          { id: 't1', type: 'MULE_ACCOUNT', label: 'TK ***1234', riskScore: 88 },
          { id: 'd1', type: 'PHISHING_DOMAIN', label: 'fake.example', riskScore: 90 },
        ],
        edges: [
          { source: 'v1', target: 't1', relation: 'TRANSFERRED_TO', amountVnd: 5_000_000 },
          { source: 'd1', target: 't1', relation: 'LINKED_CAMPAIGN' },
        ],
      }),
    ).toBe(true);

    expect(
      isIsolatedEntityGraph({
        caseId: 'c-ring',
        nodes: [
          { id: 'v1', type: 'VICTIM_SIM', label: 'Nạn nhân #1', riskScore: 94 },
          { id: 'v2', type: 'VICTIM_SIM', label: 'Nạn nhân #2', riskScore: 91 },
          { id: 'm1', type: 'MULE_ACCOUNT', label: 'TK ***8821', riskScore: 98 },
        ],
        edges: [
          { source: 'v1', target: 'm1', relation: 'TRANSFERRED_TO', amountVnd: 15_000_000 },
          { source: 'v2', target: 'm1', relation: 'TRANSFERRED_TO', amountVnd: 22_000_000 },
        ],
      }),
    ).toBe(false);
  });

  it('Important #5: handles SSE stream cancellation cleanly without throwing controller errors', async () => {
    const repos = getServerRepos();
    const alerts = await repos.alerts.listAlerts(5);
    const res = await postOpsInvestigate(
      new Request('http://localhost/api/ops/investigate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: signedOpsCookie(),
        },
        body: JSON.stringify({ alertId: alerts[0].id }),
      }),
    );

    expect(res.status).toBe(200);
    const reader = res.body!.getReader();
    const first = await reader.read();
    expect(first.done).toBe(false);
    await expect(reader.cancel('client switched alert')).resolves.toBeUndefined();
    // Allow background timers in stream to settle without unhandled rejection
    await new Promise((r) => setTimeout(r, 450));
  });
});
