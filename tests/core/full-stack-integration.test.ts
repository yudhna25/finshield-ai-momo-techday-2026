import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as postShieldAnalyze } from '@/app/api/shield/analyze/route';
import { POST as postOpsInvestigate } from '@/app/api/ops/investigate/route';
import { POST as postOpsPolicies } from '@/app/api/ops/policies/route';
import { POST as postPublicShieldCheck } from '@/app/api/v1/shield/check/route';
import { getServerRepos, resetServerReposCache } from '@/lib/db';
import { hashAccountEntity, scoreBatchRowDeterministic } from '@/lib/db/batch-scorer';
import { issueOpsSessionCookieValue, OPS_SESSION_COOKIE } from '@/lib/db/ops-session';
import { redactPii } from '@/lib/detectors/pii-redactor';
import { DEMO_PRESETS } from '@/shared/mocks';
import type { AnalyzeStreamEvent, OpsInvestigationResult, OpsStreamEvent, RiskVerdict } from '@/shared/types';

async function readSseEvents<T>(response: Response): Promise<T[]> {
  const text = await response.text();
  const events: T[] = [];
  for (const chunk of text.split('\n\n')) {
    const dataLine = chunk
      .split('\n')
      .find((line) => line.startsWith('data:'));
    if (!dataLine) continue;
    const raw = dataLine.slice(5).trim();
    if (!raw) continue;
    events.push(JSON.parse(raw) as T);
  }
  return events;
}

describe('Full 3-Lane Closed-Loop Integration (Consumer Shield <-> Ops 3-Agent <-> Public API v1)', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', '');
    vi.stubEnv('DEEPSEEK_API_KEY', '');
    vi.stubEnv('USE_MOCK_AI', 'false');
    vi.stubEnv('OPS_DEMO_PASSCODE', '');
    vi.stubEnv('FINSHIELD_HMAC_SECRET', 'integration-test-hmac-secret-2026');
    resetServerReposCache();
  });

  afterEach(() => {
    resetServerReposCache();
    vi.unstubAllEnvs();
  });

  it('produces identical 64-char recipientAccountHash across Lane 1 redactPii and Lane 3 hashAccountEntity', () => {
    const secret = 'integration-test-hmac-secret-2026';
    expect(redactPii({ recipientAccount: '1903-8821-0001', bankCode: 'TCB' }, secret).recipientAccountHash)
      .toBe(hashAccountEntity('1903 8821 0001', 'tcb'));
    expect(redactPii({ recipientAccount: '9704070000008821', bankCode: '970407' }, secret).recipientAccountHash)
      .toBe(hashAccountEntity('9704070000008821', '970407'));
    expect(redactPii({ recipientAccount: '0123456789' }, secret).recipientAccountHash)
      .toBe(hashAccountEntity('0123456789'));
  });

  it('runs the complete Consumer -> Ops 3-Agent -> Policy Approval -> Public API v1 closed loop on shared repos', async () => {
    const repos = getServerRepos();
    const targetDomain = 'phish-closedloop-campaign.example';
    const targetAccount = '190399887766';
    const targetBank = '970407';

    // 1. Seed a second CSV-scored alert sharing the exact same recipient account so Ops Mule Graph correlates 2 alerts
    const csvScored = scoreBatchRowDeterministic(
      {
        text: 'Giả danh shipper dọa hủy gói hội viên 4 triệu chuyển ngay',
        amountVnd: 9_000_000,
        recipientAccount: targetAccount,
        bankCode: targetBank,
        url: `https://${targetDomain}/pay`,
      },
      await repos.policies.listActivePolicies(),
    );
    await repos.alerts.upsertAlert(csvScored);

    // 2. Consumer Shield POST /api/shield/analyze (REAL Lane 1 analyzer, USE_MOCK_AI=false)
    const analyzeRes = await postShieldAnalyze(
      new Request('http://localhost/api/shield/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel: 'TRANSFER',
          amountVnd: 15_000_000,
          recipientAccount: targetAccount,
          bankCode: targetBank,
          url: `https://${targetDomain}/verify`,
          isOnSuspiciousCall: true,
          text: 'Shipper báo bấm nhầm gói hội viên 4 triệu/tháng, chuyển ngay trong 15 phút để hủy và tuyệt đối giữ bí mật',
        }),
      }),
    );
    expect(analyzeRes.status).toBe(200);
    const analyzeEvents = await readSseEvents<AnalyzeStreamEvent>(analyzeRes);
    const verdicts = analyzeEvents.filter(
      (e): e is Extract<AnalyzeStreamEvent, { type: 'verdict' }> => e.type === 'verdict',
    );
    // Exactly 1 verdict SSE event (no duplicate emission!)
    expect(verdicts).toHaveLength(1);
    const verdict: RiskVerdict = verdicts[0].verdict;
    expect(verdict.riskLevel).toBe('CRITICAL');
    expect(verdict.telemetry.modelUsed).not.toContain('mock');

    // Consumer auto-signal persisted to shared repos with matching recipientAccountHash!
    const savedAlert = await repos.alerts.getByVerdictId?.(verdict.verdictId);
    expect(savedAlert).toBeTruthy();
    expect(savedAlert?.recipientAccountHash).toBe(csvScored.recipientAccountHash);
    expect(savedAlert?.maskedAccount).toBe('••••7766');

    // 3. Ops 3-Agent Investigation POST /api/ops/investigate (REAL Lane 1 runOpsInvestigation)
    const opsCookie = `${OPS_SESSION_COOKIE}=${issueOpsSessionCookieValue({ mode: 'DEMO' })}`;
    const invRes = await postOpsInvestigate(
      new Request('http://localhost/api/ops/investigate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: opsCookie },
        body: JSON.stringify({ alertId: savedAlert!.id }),
      }),
    );
    expect(invRes.status).toBe(200);
    const invEvents = await readSseEvents<OpsStreamEvent>(invRes);
    const resultEvents = invEvents.filter(
      (e): e is Extract<OpsStreamEvent, { type: 'result' }> => e.type === 'result',
    );
    expect(resultEvents).toHaveLength(1);
    const investigation: OpsInvestigationResult = resultEvents[0].result;
    expect(investigation.traces).toHaveLength(3);
    expect(investigation.draftPolicy.status).toBe('DRAFT_BY_AI');
    expect(investigation.draftPolicy.estimatedImpact).toBeDefined();

    // Mule Graph links Consumer alert + CSV alert on the same MULE_ACCOUNT node with preserved masked label!
    const muleNode = investigation.graph.nodes.find((n) => n.type === 'MULE_ACCOUNT');
    expect(muleNode?.label).toBe('Tài khoản ••••7766');
    const victimNodes = investigation.graph.nodes.filter((n) => n.type === 'VICTIM_SIM');
    expect(victimNodes.length).toBeGreaterThanOrEqual(2);

    // 4. Ops Human-in-the-Loop Approves Draft Policy as BLOCK
    const approveRes = await postOpsPolicies(
      new Request('http://localhost/api/ops/policies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: opsCookie },
        body: JSON.stringify({
          policyId: investigation.draftPolicy.id,
          action: 'APPROVE',
          analystName: 'Analyst #01',
          overrideEffect: 'BLOCK',
        }),
      }),
    );
    expect(approveRes.status).toBe(200);
    const approvedBody = await approveRes.json();
    expect(approvedBody.policy.status).toBe('ACTIVE');

    // 5. Public API v1 POST /api/v1/shield/check shares getServerRepos() & immediately enforces the newly approved BLOCK rule!
    const alertCountBeforeApi = (await repos.alerts.listAlerts(100)).length;
    const apiRes = await postPublicShieldCheck(
      new Request('http://localhost/api/v1/shield/check', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': 'fs_live_demo_momo2026_finshield',
        },
        body: JSON.stringify({
          channel: 'UNIVERSAL',
          recipientAccount: targetAccount,
          bankCode: targetBank,
          amountVnd: 2_000_000,
          text: 'Chuyển khoản thử nghiệm sau khi Ops vừa duyệt luật',
        }),
      }),
    );
    expect(apiRes.status).toBe(200);
    const apiBody = await apiRes.json();
    expect(apiBody.matchedPolicyIds).toContain(investigation.draftPolicy.id);
    expect(apiBody.riskLevel).toBe('CRITICAL');
    expect(apiBody.recommendedAction).toBe('BLOCK_RECOMMENDED');
    // Public API check must NOT pollute scam_alerts!
    expect((await repos.alerts.listAlerts(100)).length).toBe(alertCountBeforeApi);
  });

  it('handles clean lunch demo preset via $0 fast-path without creating Ops alerts', async () => {
    const repos = getServerRepos();
    const before = (await repos.alerts.listAlerts(100)).length;
    const cleanPreset = DEMO_PRESETS.find((p) => p.id === 'clean-lunch-250k')!;

    const res = await postShieldAnalyze(
      new Request('http://localhost/api/shield/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cleanPreset.request),
      }),
    );
    expect(res.status).toBe(200);
    const events = await readSseEvents<AnalyzeStreamEvent>(res);
    const verdicts = events.filter(
      (e): e is Extract<AnalyzeStreamEvent, { type: 'verdict' }> => e.type === 'verdict',
    );
    expect(verdicts).toHaveLength(1);
    expect(verdicts[0].verdict.riskLevel).toBe('SAFE');
    expect(verdicts[0].verdict.recommendedAction).toBe('PROCEED');
    expect(verdicts[0].verdict.telemetry.estimatedCostVnd).toBe(0);
    expect((await repos.alerts.listAlerts(100)).length).toBe(before);
  });
});
