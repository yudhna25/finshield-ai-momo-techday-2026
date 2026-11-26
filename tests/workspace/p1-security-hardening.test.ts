import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  issueOpsSessionCookieValue,
  verifyOpsSessionToken,
  OPS_SESSION_COOKIE,
} from '@/lib/db/ops-session';
import { POST as postOpsPolicies } from '@/app/api/ops/policies/route';
import { GET as getOpsAlerts, POST as postOpsAlerts } from '@/app/api/ops/alerts/route';
import { POST as postOpsInvestigate } from '@/app/api/ops/investigate/route';
import { POST as postOpsStress } from '@/app/api/ops/stress-test/route';
import { GET as getSandboxStats } from '@/app/api/ops/sandbox-stats/route';
import { redactPiiText, scoreBatchRowDeterministic } from '@/lib/db/batch-scorer';
import { evaluatePolicyRule } from '@/lib/db/policy-ast-evaluator';
import { handlePolicyDecision } from '@/lib/db/ops-policy-service';
import {
  emitGuardianBroadcast,
  verifyGuardianEventProof,
} from '@/lib/db/guardian-repo';
import { createInMemoryRepos } from '@/shared/in-memory-repos';
import { resetServerReposCache, getServerRepos } from '@/lib/db';
import type { PolicyRuleAST } from '@/shared/types';

function makeAuthCookie(analystName = 'Analyst #01'): string {
  const token = issueOpsSessionCookieValue({ analystName, mode: 'DEMO' });
  return `${OPS_SESSION_COOKIE}=${token}`;
}

describe('Codex Independent Review — All 5 P1 Security & Integrity Fixes', () => {
  const origHmac = process.env.FINSHIELD_HMAC_SECRET;

  beforeEach(() => {
    resetServerReposCache();
    process.env.FINSHIELD_HMAC_SECRET = 'test-p1-secret-key-2026';
  });

  afterEach(() => {
    resetServerReposCache();
    if (origHmac !== undefined) process.env.FINSHIELD_HMAC_SECRET = origHmac;
    else delete process.env.FINSHIELD_HMAC_SECRET;
  });

  describe('P1 #1: Server-verified Ops session auth on all Ops write & inbox routes', () => {
    it('rejects unauthenticated or tampered requests with 401 on alerts, policies, investigate, and stress-test routes', async () => {
      const unauthGetAlerts = await getOpsAlerts(new Request('http://localhost/api/ops/alerts'));
      expect(unauthGetAlerts.status).toBe(401);

      const unauthPostAlerts = await postOpsAlerts(
        new Request('http://localhost/api/ops/alerts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ rows: [{ text: 'test' }] }),
        }),
      );
      expect(unauthPostAlerts.status).toBe(401);

      const unauthInvestigate = await postOpsInvestigate(
        new Request('http://localhost/api/ops/investigate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ alertId: 'alert-seed-01' }),
        }),
      );
      expect(unauthInvestigate.status).toBe(401);

      const unauthStress = await postOpsStress(
        new Request('http://localhost/api/ops/stress-test', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ scenario: 'MULE_RING' }),
        }),
      );
      expect(unauthStress.status).toBe(401);

      const tamperedPolicy = await postOpsPolicies(
        new Request('http://localhost/api/ops/policies', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Cookie: `${OPS_SESSION_COOKIE}=forged.invalid-signature`,
          },
          body: JSON.stringify({
            policyId: 'draft-x',
            action: 'APPROVE',
            analystName: 'Spoofed Browser Admin',
          }),
        }),
      );
      expect(tamperedPolicy.status).toBe(401);
    });

    it('stamps approvedByHuman strictly from the server-verified cookie and ignores spoofed body.analystName', async () => {
      const repos = getServerRepos();
      await repos.policies.saveDraft({
        id: 'draft-auth-check',
        code: 'RULE-AUTH-01',
        name: 'Auth Test Rule',
        description: 'Verify server identity',
        effect: 'BLOCK',
        conditions: { keywords: ['lừa đảo test'] },
        status: 'DRAFT_BY_AI',
        isProtected: false,
        createdByAgent: true,
        createdAt: new Date().toISOString(),
      });

      const token = issueOpsSessionCookieValue({ analystName: 'Verified Analyst #07', mode: 'DEMO' });
      expect(verifyOpsSessionToken(token)?.analystName).toBe('Verified Analyst #07');

      const res = await postOpsPolicies(
        new Request('http://localhost/api/ops/policies', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Cookie: `${OPS_SESSION_COOKIE}=${token}`,
          },
          body: JSON.stringify({
            policyId: 'draft-auth-check',
            action: 'APPROVE',
            analystName: 'SPOOFED_ATTACKER_NAME',
          }),
        }),
      );

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.policy.approvedByHuman).toBe('Verified Analyst #07');
      expect(body.policy.approvedByHuman).not.toBe('SPOOFED_ATTACKER_NAME');
    });
  });

  describe('P1 #2: Hardened PII redaction & dedicated sandbox-stats endpoint', () => {
    it('masks grouped VN phones, 13-16 digit bank accounts, grouped CCCDs, URL query params, and explicit accounts while keeping VND amounts readable', () => {
      const sample =
        'Gọi 0912-345-678 hoặc +84 90 123 4567, CCCD 079 203 001 234, chuyển 15.000.000đ tới STK 1903882100012345 (hoặc 1903 8821 0001 2345) và mở https://evil.example/claim?token=secret123&phone=0909888777';
      const redacted = redactPiiText(sample, ['1903882100012345']);

      expect(redacted).not.toContain('0912');
      expect(redacted).not.toContain('345-678');
      expect(redacted).not.toContain('123 4567');
      expect(redacted).not.toContain('079 203 001 234');
      expect(redacted).not.toContain('1903882100012345');
      expect(redacted).not.toContain('1903 8821');
      expect(redacted).not.toContain('secret123');
      expect(redacted).toContain('15.000.000đ');
      expect(redacted.length).toBeLessThanOrEqual(180);
    });

    it('exposes GET /api/ops/sandbox-stats with ONLY sandbox key stats and zero alerts/PII', async () => {
      const res = await getSandboxStats();
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.keyPrefix).toBeTruthy();
      expect(typeof data.requestCount).toBe('number');
      expect(typeof data.rateLimitPerMin).toBe('number');
      expect(data.alerts).toBeUndefined();
      expect(data.latestEval).toBeUndefined();
    });
  });

  describe('P1 #3: Atomic transactional policy decision + audit rollback, retry, and concurrency', () => {
    const buildDraft = (id: string): PolicyRuleAST => ({
      id,
      code: `RULE-TX-${id.toUpperCase()}`,
      name: 'Tx Rule',
      description: 'Atomic transaction test rule',
      effect: 'BLOCK',
      conditions: { keywords: ['test-tx'] },
      status: 'DRAFT_BY_AI',
      isProtected: false,
      createdByAgent: true,
      createdAt: new Date().toISOString(),
    });

    it('rolls back policy status to DRAFT_BY_AI if audit logging fails (no active policy without audit)', async () => {
      const repos = createInMemoryRepos();
      await repos.policies.saveDraft(buildDraft('rb1'));

      const failingRepos = {
        ...repos,
        audit: {
          ...repos.audit,
          async append() {
            throw new Error('simulated audit_logs write failure');
          },
        },
      };

      const outcome = await handlePolicyDecision(
        { policyId: 'rb1', action: 'APPROVE', analystName: 'Analyst #01' },
        { repos: failingRepos },
      );

      expect(outcome.status).toBe(500);
      expect(outcome.body.error).toBe('AUDIT_TRANSACTION_FAILED');

      const after = await repos.policies.getById('rb1');
      expect(after?.status).toBe('DRAFT_BY_AI');
      expect(after?.approvedByHuman).toBeUndefined();
      expect(after?.expiresAt).toBeUndefined();
    });

    it('rejects duplicate re-submission (APPROVE on ACTIVE / REVOKE on REVOKED) with 409 and zero duplicate audits', async () => {
      const repos = createInMemoryRepos();
      await repos.policies.saveDraft(buildDraft('dup1'));

      const first = await handlePolicyDecision(
        { policyId: 'dup1', action: 'APPROVE', analystName: 'Analyst #01' },
        { repos },
      );
      expect(first.status).toBe(200);

      const retryApprove = await handlePolicyDecision(
        { policyId: 'dup1', action: 'APPROVE', analystName: 'Analyst #02' },
        { repos },
      );
      expect(retryApprove.status).toBe(409);

      const firstRevoke = await handlePolicyDecision(
        { policyId: 'dup1', action: 'REVOKE', analystName: 'Analyst #01' },
        { repos },
      );
      expect(firstRevoke.status).toBe(200);

      const retryRevoke = await handlePolicyDecision(
        { policyId: 'dup1', action: 'REVOKE', analystName: 'Analyst #02' },
        { repos },
      );
      expect(retryRevoke.status).toBe(409);

      const audits = (await repos.audit.listRecent(20)).filter((a) => a.targetId === 'dup1');
      expect(audits).toHaveLength(2);
    });

    it('serializes two concurrent APPROVE operations so only one succeeds and audit log has exact 1 entry', async () => {
      const repos = createInMemoryRepos();
      await repos.policies.saveDraft(buildDraft('race1'));

      const [r1, r2] = await Promise.all([
        handlePolicyDecision({ policyId: 'race1', action: 'APPROVE', analystName: 'Analyst #01' }, { repos }),
        handlePolicyDecision({ policyId: 'race1', action: 'APPROVE', analystName: 'Analyst #02' }, { repos }),
      ]);

      const statuses = [r1.status, r2.status].sort();
      expect(statuses).toEqual([200, 409]);

      const audits = (await repos.audit.listRecent(20)).filter((a) => a.targetId === 'race1');
      expect(audits).toHaveLength(1);
    });
  });

  describe('P1 #4: Spec-exact Policy AST semantics (AND across fields, OR within arrays, bankSuffixPatterns & imageHashes)', () => {
    it('enforces AND across populated condition fields and OR within each array', () => {
      const policy: PolicyRuleAST = {
        id: 'pol-and-1',
        code: 'RULE-AND-01',
        name: 'Require keyword AND domain AND bank suffix',
        description: 'AND semantics test',
        effect: 'BLOCK',
        conditions: {
          keywords: ['hủy gói', 'tài khoản xác minh'],
          domainPatterns: ['tongdai-huygoi.example', 'vneid-gia.example'],
          bankSuffixPatterns: ['8821', '9912'],
        },
        status: 'ACTIVE',
        isProtected: false,
        expiresAt: null,
        createdByAgent: true,
        createdAt: new Date().toISOString(),
      };

      // Partial match (keyword + domain, wrong bank suffix) MUST NOT match!
      expect(
        evaluatePolicyRule(policy, {
          textCombined: 'tổng đài yêu cầu hủy gói gấp',
          domainsAndUrls: ['tongdai-huygoi.example'],
          recipientAccount: '9704070000001111',
          bankCode: '970407',
        }),
      ).toBe(false);

      // All 3 fields satisfied (OR inside each array) MUST match!
      expect(
        evaluatePolicyRule(policy, {
          textCombined: 'chuyển vào tài khoản xác minh ngay',
          domainsAndUrls: ['vneid-gia.example'],
          recipientAccount: '9704070000009912',
          bankCode: '970407',
        }),
      ).toBe(true);
    });

    it('never matches an imageHashes-constrained policy on text-only CSV rows', () => {
      const imagePolicy: PolicyRuleAST = {
        id: 'pol-img-1',
        code: 'RULE-IMG-01',
        name: 'Block tampered bill hash + keyword',
        description: 'Requires matching imageSha256',
        effect: 'BLOCK',
        conditions: {
          keywords: ['chuyển nhầm'],
          imageHashes: ['a'.repeat(64)],
        },
        status: 'ACTIVE',
        isProtected: false,
        expiresAt: null,
        createdByAgent: true,
        createdAt: new Date().toISOString(),
      };

      const scored = scoreBatchRowDeterministic(
        { text: 'Mình chuyển nhầm 5 triệu', amountVnd: 5_000_000 },
        [imagePolicy],
      );
      expect(scored.signals.some((s) => s.category === 'POLICY_MATCH')).toBe(false);
    });
  });

  describe('P1 #5: Hardened Guardian Broadcast (private channel, ack, signed server proof & refetchRequired)', () => {
    it('configures private: true and broadcast.ack: true, and emits a verifiable HMAC server proof with refetchRequired', async () => {
      let capturedTopic = '';
      let capturedConfig: unknown = null;
      const capturedMessages: Array<Record<string, unknown>> = [];

      const fakeSupabase = {
        channel(topic: string, opts?: unknown) {
          capturedTopic = topic;
          capturedConfig = opts;
          return {
            subscribe(cb: (status: string) => void) {
              cb('SUBSCRIBED');
            },
            async send(msg: Record<string, unknown>) {
              capturedMessages.push(msg);
              return 'ok';
            },
          };
        },
        async removeChannel() {
          return 'ok';
        },
      };

      const token = 'abcdef1234567890abcdef1234567890';
      await emitGuardianBroadcast(token, 'REJECTED_STOP_TRANSFER', fakeSupabase as never);

      expect(capturedTopic).toBe(`guardian:${token}`);
      expect(capturedConfig).toEqual({
        config: {
          private: true,
          broadcast: { ack: true },
        },
      });
      expect(capturedMessages).toHaveLength(1);
      const capturedMessage = capturedMessages[0];
      expect(capturedMessage['event']).toBe('decision_updated');

      const payload = capturedMessage['payload'] as {
        status: 'REJECTED_STOP_TRANSFER';
        respondedAt: string;
        refetchRequired: boolean;
        proof: string;
      };
      expect(payload.status).toBe('REJECTED_STOP_TRANSFER');
      expect(payload.refetchRequired).toBe(true);
      expect(
        verifyGuardianEventProof(token, payload.status, payload.respondedAt, payload.proof),
      ).toBe(true);
      expect(
        verifyGuardianEventProof(token, 'APPROVED', payload.respondedAt, payload.proof),
      ).toBe(false);
    });
  });

  it('helper makeAuthCookie produces valid authenticated request for GET /api/ops/alerts', async () => {
    const res = await getOpsAlerts(
      new Request('http://localhost/api/ops/alerts', {
        headers: { Cookie: makeAuthCookie('Analyst #01') },
      }),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body.alerts)).toBe(true);
    expect(body.sandboxKeyStats).toBeUndefined();
  });

  it('Supabase RPC path executes ops_decide_policy_tx atomically and maps conflict/protected errors cleanly', async () => {
    const { decidePolicyAtomicOnSupabase, PolicyStateConflictError } = await import(
      '@/lib/db/policies-repo'
    );
    const rpcCalls: Array<{ fn: string; params: Record<string, unknown> }> = [];
    const fakeClient = {
      async rpc(fn: string, params: Record<string, unknown>) {
        rpcCalls.push({ fn, params });
        if (params.p_policy_id === 'conflict-1') {
          return {
            data: { ok: false, error_code: 'INVALID_POLICY_STATE', message: 'Already active' },
            error: null,
          };
        }
        return {
          data: {
            ok: true,
            policy: {
              id: params.p_policy_id,
              code: 'RULE-RPC-01',
              name: 'RPC Rule',
              description: 'Approved in 1 SQL tx',
              effect: 'BLOCK',
              conditions_json: { keywords: ['lừa đảo'] },
              status: 'ACTIVE',
              is_protected: false,
              expires_at: new Date(Date.now() + 6 * 3_600_000).toISOString(),
              created_by_agent: true,
              approved_by_human: params.p_analyst_name,
              estimated_impact_json: null,
              created_at: new Date().toISOString(),
            },
          },
          error: null,
        };
      },
    };

    const { policy: approved } = await decidePolicyAtomicOnSupabase(fakeClient as never, {
      policyId: 'rpc-1',
      action: 'APPROVE',
      analystName: 'Verified Analyst #01',
      sessionId: 'ops-1234',
    });
    expect(rpcCalls[0].fn).toBe('ops_decide_policy_tx');
    expect(approved.status).toBe('ACTIVE');
    expect(approved.approvedByHuman).toBe('Verified Analyst #01');

    await expect(
      decidePolicyAtomicOnSupabase(fakeClient as never, {
        policyId: 'conflict-1',
        action: 'APPROVE',
        analystName: 'Verified Analyst #01',
      }),
    ).rejects.toBeInstanceOf(PolicyStateConflictError);
  });

  it('POST/GET/DELETE /api/ops/session enforces OPS_DEMO_PASSCODE when configured and mints HttpOnly cookie', async () => {
    const {
      GET: getSession,
      POST: postSession,
      DELETE: deleteSession,
    } = await import('@/app/api/ops/session/route');
    const origPass = process.env.OPS_DEMO_PASSCODE;
    process.env.OPS_DEMO_PASSCODE = 'momo-judge-2026';

    try {
      const bad = await postSession(
        new Request('http://localhost/api/ops/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ passcode: 'wrong' }),
        }),
      );
      expect(bad.status).toBe(401);

      const good = await postSession(
        new Request('http://localhost/api/ops/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ passcode: 'momo-judge-2026', analystName: 'Judge #03' }),
        }),
      );
      expect(good.status).toBe(200);
      const setCookie = good.headers.get('set-cookie') ?? '';
      expect(setCookie).toContain(`${OPS_SESSION_COOKIE}=`);
      expect(setCookie).toContain('HttpOnly');
      expect(setCookie).toContain('SameSite=Lax');

      const cookiePair = setCookie.split(';')[0];
      const check = await getSession(
        new Request('http://localhost/api/ops/session', {
          headers: { Cookie: cookiePair },
        }),
      );
      const checkBody = await check.json();
      expect(checkBody.authenticated).toBe(true);
      expect(checkBody.session.analystName).toBe('Analyst #01 (Verified)');
      expect(checkBody.session.mode).toBe('VERIFIED');

      const logout = await deleteSession();
      expect(logout.headers.get('set-cookie')).toContain('Max-Age=0');
    } finally {
      if (origPass !== undefined) process.env.OPS_DEMO_PASSCODE = origPass;
      else delete process.env.OPS_DEMO_PASSCODE;
    }
  });

  it('migration 002_ops_security_and_tx.sql defines atomic ops_decide_policy_tx RPC, drops anon_read_redacted_alerts, and adds private realtime.messages policy', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const sql = fs.readFileSync(
      path.join(process.cwd(), 'supabase/migrations/002_ops_security_and_tx.sql'),
      'utf8',
    );
    expect(sql).toMatch(/DROP POLICY IF EXISTS anon_read_redacted_alerts ON scam_alerts/i);
    expect(sql).toMatch(/CREATE OR REPLACE FUNCTION ops_decide_policy_tx/i);
    expect(sql).toMatch(/FOR UPDATE/i);
    expect(sql).toMatch(/INSERT INTO audit_logs/i);
    expect(sql).toMatch(/guardian_private_broadcast_select/i);
  });
});
