import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  issueOpsSessionCookieValue,
  verifyOpsSessionToken,
  OPS_SESSION_COOKIE,
  OpsSessionConfigError,
} from '@/lib/db/ops-session';
import { POST as postSession } from '@/app/api/ops/session/route';
import { POST as postInvestigate } from '@/app/api/ops/investigate/route';
import { POST as postPolicy } from '@/app/api/ops/policies/route';
import { GET as getAlertsStream } from '@/app/api/ops/alerts/stream/route';
import { mapAlertRow } from '@/lib/db/alerts-repo';
import { maskBankAccount, scoreBatchRowDeterministic } from '@/lib/db/batch-scorer';
import { parseAlertsCsv, CsvValidationError } from '@/lib/db/csv-parser';
import { mintGuardianRealtimeJwt } from '@/lib/db/guardian-repo';
import { createEvalRunsRepo } from '@/lib/db/eval-runs-repo';
import { emitOpsRealtimeEvent } from '@/lib/db/ops-events';
import { resetServerReposCache, getServerRepos } from '@/lib/db';
import type { PolicyRuleAST } from '@/shared/types';

describe('Codex Recheck 20261126-1541 — Complete Resolution Suite', () => {
  const origEnv = {
    NODE_ENV: process.env.NODE_ENV,
    FINSHIELD_OPS_SESSION_SECRET: process.env.FINSHIELD_OPS_SESSION_SECRET,
    FINSHIELD_HMAC_SECRET: process.env.FINSHIELD_HMAC_SECRET,
    OPS_DEMO_PASSCODE: process.env.OPS_DEMO_PASSCODE,
    OPS_ALLOW_DEMO_SESSION: process.env.OPS_ALLOW_DEMO_SESSION,
    OPS_VERIFIED_ANALYST_NAME: process.env.OPS_VERIFIED_ANALYST_NAME,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    SUPABASE_JWT_SECRET: process.env.SUPABASE_JWT_SECRET,
  };

  beforeEach(() => {
    resetServerReposCache();
    process.env.FINSHIELD_HMAC_SECRET = 'strong-test-hmac-secret-2026-xyz';
    delete process.env.FINSHIELD_OPS_SESSION_SECRET;
    delete process.env.OPS_DEMO_PASSCODE;
    delete process.env.OPS_ALLOW_DEMO_SESSION;
    delete process.env.OPS_VERIFIED_ANALYST_NAME;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    delete process.env.SUPABASE_JWT_SECRET;
  });

  afterEach(() => {
    resetServerReposCache();
    const envMutable = process.env as Record<string, string | undefined>;
    for (const [k, v] of Object.entries(origEnv)) {
      if (v !== undefined) envMutable[k] = v;
      else delete envMutable[k];
    }
  });

  it('New P1 #1 & P2 #13 & P2 #7 SQL: 002 migration revokes authenticated EXECUTE on all 3 RPCs, sets search_path=public,extensions, and drops eval_runs NOT NULL', () => {
    const sql = fs.readFileSync(
      path.join(process.cwd(), 'supabase/migrations/002_ops_security_and_tx.sql'),
      'utf8',
    );
    expect(sql).toMatch(/REVOKE ALL ON FUNCTION ops_decide_policy_tx[\s\S]*authenticated/i);
    expect(sql).toMatch(/REVOKE ALL ON FUNCTION increment_api_key_usage[\s\S]*authenticated/i);
    expect(sql).toMatch(/REVOKE ALL ON FUNCTION search_scam_patterns_kb[\s\S]*authenticated/i);
    expect(sql).toMatch(/GRANT EXECUTE ON FUNCTION ops_decide_policy_tx[\s\S]*service_role/i);
    expect(sql).toMatch(/SET search_path\s*=\s*public,\s*extensions/i);
    expect(sql).toMatch(/ALTER TABLE eval_runs ALTER COLUMN prompt_injection_resistance DROP NOT NULL/i);
  });

  it('Original #1: refuses hardcoded session fallback secret in production and ignores client-chosen analystName on POST /api/ops/session', async () => {
    const envMutable = process.env as Record<string, string | undefined>;
    envMutable.NODE_ENV = 'production';
    delete envMutable.FINSHIELD_OPS_SESSION_SECRET;
    delete envMutable.FINSHIELD_HMAC_SECRET;

    expect(() => issueOpsSessionCookieValue({ mode: 'DEMO' })).toThrow(OpsSessionConfigError);

    const misconfRes = await postSession(
      new Request('http://localhost/api/ops/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ analystName: 'Fake Boss' }),
      }),
    );
    expect(misconfRes.status).toBe(503);

    // Restore valid secret -> server ignores spoofed client analystName
    envMutable.FINSHIELD_OPS_SESSION_SECRET = 'prod-grade-session-secret-32-chars!!';
    envMutable.NODE_ENV = 'test';
    const res = await postSession(
      new Request('http://localhost/api/ops/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ analystName: 'Attacker Self-Declared Name' }),
      }),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.session.analystName).not.toContain('Attacker');
    expect(body.session.analystName).toBe('Demo Analyst #01');
  });

  it('Original #2: masks short <=4 digit accounts without leaking full digits', () => {
    expect(maskBankAccount('1234')).toBe('***');
    expect(maskBankAccount('123')).toBe('***');
    expect(maskBankAccount('12')).toBe('***');
    expect(maskBankAccount('190388210001')).toBe('••••0001');
  });

  it('Original #4: Policy AST match enforces Lane 1 >=85 risk floor for BLOCK & REQUIRE_GUARDIAN (never dropped as SAFE)', () => {
    const guardianPolicy: PolicyRuleAST = {
      id: 'pol-grd-only',
      code: 'RULE-GRD-85',
      name: 'Require guardian on custom keyword',
      description: 'Test floor >= 85',
      effect: 'REQUIRE_GUARDIAN',
      conditions: { keywords: ['mã xác nhận đặc biệt'] },
      status: 'ACTIVE',
      isProtected: false,
      expiresAt: null,
      createdByAgent: true,
      createdAt: new Date().toISOString(),
    };

    const blockPolicy: PolicyRuleAST = {
      ...guardianPolicy,
      id: 'pol-blk-only',
      code: 'RULE-BLK-90',
      effect: 'BLOCK',
      conditions: { keywords: ['chặn tuyệt đối'] },
    };

    const resGuardian = scoreBatchRowDeterministic(
      { text: 'Gửi mã xác nhận đặc biệt giúp em' },
      [guardianPolicy],
    );
    expect(resGuardian.riskScore).toBeGreaterThanOrEqual(85);
    expect(resGuardian.riskLevel).toBe('CRITICAL');

    const resBlock = scoreBatchRowDeterministic(
      { text: 'Giao dịch chứa chặn tuyệt đối' },
      [blockPolicy],
    );
    expect(resBlock.riskScore).toBeGreaterThanOrEqual(85);
    expect(resBlock.riskLevel).toBe('CRITICAL');
  });

  it('Original #5: mints HS256 scoped Guardian Realtime JWT with guardian_token claim when SUPABASE_JWT_SECRET is set', () => {
    expect(mintGuardianRealtimeJwt('tok-123456')).toBeNull();
    process.env.SUPABASE_JWT_SECRET = 'super-secret-supabase-jwt-signing-key';
    const jwt = mintGuardianRealtimeJwt('tok-123456', 1800);
    expect(jwt).toBeTruthy();
    const parts = jwt!.split('.');
    expect(parts).toHaveLength(3);
    const claims = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    expect(claims.role).toBe('authenticated');
    expect(claims.guardian_token).toBe('tok-123456');
  });

  it('Original #6: re-investigating a CONTAINED alert preserves CONTAINED status instead of downgrading to INVESTIGATING', async () => {
    const repos = getServerRepos();
    const alerts = await repos.alerts.listAlerts(10);
    const contained = alerts.find((a) => a.status === 'CONTAINED') ?? alerts[0];
    await repos.alerts.updateStatus(contained.id, 'CONTAINED');

    const token = issueOpsSessionCookieValue({ mode: 'DEMO' });
    const res = await postInvestigate(
      new Request('http://localhost/api/ops/investigate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `${OPS_SESSION_COOKIE}=${token}`,
        },
        body: JSON.stringify({ alertId: contained.id }),
      }),
    );
    expect(res.status).toBe(200);
    await res.body?.cancel();

    const after = await repos.alerts.getById(contained.id);
    expect(after?.status).toBe('CONTAINED');
  });

  it('Original #7: eval-runs-repo preserves null/undefined promptInjectionResistance without fabricating 1.0', async () => {
    let savedPayload: Record<string, unknown> | null = null;
    const fakeSupabase = {
      from: () => ({
        upsert: (payload: Record<string, unknown>) => {
          savedPayload = payload;
          return {
            select: () => ({
              single: async () => ({
                data: { ...payload },
                error: null,
              }),
            }),
          };
        },
      }),
    };

    const repo = createEvalRunsRepo(fakeSupabase as never);
    const saved = await repo.saveRun({
      id: 'eval-no-pi',
      runName: 'Partial Eval',
      totalCases: 20,
      recallCritical: 0.9,
      fprLegit: 0.05,
      p95FastMs: 95,
      avgCostVnd: 12,
      createdAt: new Date().toISOString(),
    });

    expect(savedPayload?.['prompt_injection_resistance']).toBeNull();
    expect(saved.promptInjectionResistance).toBeUndefined();
  });

  it('Original #8: CSV rejects decimal 1.5, double-dot 1..000, stray mid-field quotes, and reports true physical line numbers after blank/multiline rows', () => {
    expect(() => parseAlertsCsv('noi_dung,so_tien\n"Test",1.5\n')).toThrow(CsvValidationError);
    expect(() => parseAlertsCsv('noi_dung,so_tien\n"Test",1..000\n')).toThrow(CsvValidationError);
    expect(() => parseAlertsCsv('noi_dung,so_tien\nfoo"bar,100000\n')).toThrow(CsvValidationError);

    // Physical line number accuracy after blank line + 2-line quoted record:
    // Line 1: header
    // Line 2: blank
    // Line 3-4: multiline quoted record
    // Line 5: bad amount -> MUST report line 5!
    const multi =
      'noi_dung,so_tien\n' +
      '\n' +
      '"Dòng 1\ntiếp dòng 2",100000\n' +
      '"Dòng lỗi",bad_amt\n';

    let errorMsg = '';
    try {
      parseAlertsCsv(multi);
    } catch (e) {
      errorMsg = e instanceof Error ? e.message : '';
    }
    expect(errorMsg).toContain('dòng 5');
  });

  it('Original #12: useDialogA11y stores onClose in a ref so parent re-renders never re-trigger initial focus', () => {
    const src = fs.readFileSync(
      path.join(process.cwd(), 'src/components/ops/useDialogA11y.ts'),
      'utf8',
    );
    expect(src).toMatch(/useRef/);
    expect(src).not.toMatch(/\[\s*open\s*,\s*onClose/);
  });

  it('New P2 #2: authenticated SSE alert stream /api/ops/alerts/stream rejects 401 when unauthenticated and streams live events when authenticated', async () => {
    const unauth = await getAlertsStream(new Request('http://localhost/api/ops/alerts/stream'));
    expect(unauth.status).toBe(401);

    const token = issueOpsSessionCookieValue({ mode: 'DEMO' });
    expect(verifyOpsSessionToken(token)).toBeTruthy();

    const ac = new AbortController();
    const ok = await getAlertsStream(
      new Request('http://localhost/api/ops/alerts/stream', {
        headers: { Cookie: `${OPS_SESSION_COOKIE}=${token}` },
        signal: ac.signal,
      }),
    );
    expect(ok.status).toBe(200);
    expect(ok.headers.get('content-type')).toContain('text/event-stream');

    const reader = ok.body!.getReader();
    const first = await reader.read();
    expect(first.done).toBe(false);
    const decoded = new TextDecoder().decode(first.value);
    expect(decoded).toContain('connected');

    emitOpsRealtimeEvent('alerts_changed');
    const second = await reader.read();
    expect(second.done).toBe(false);
    const decodedEvt = new TextDecoder().decode(second.value);
    expect(decodedEvt).toContain('event: alerts_changed');

    ac.abort();
    await reader.cancel();
  });

  it('Original #1 scope separation: blocks DEMO session on live Supabase without passcode and prevents DEMO from revoking VERIFIED-approved policies', async () => {
    // 1. Live Supabase DB without OPS_DEMO_PASSCODE -> 503
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example-project.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'dummy-service-role-key-for-unit-test';
    resetServerReposCache();

    const blockedLiveRes = await postSession(
      new Request('http://localhost/api/ops/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      }),
    );
    expect(blockedLiveRes.status).toBe(503);
    const blockedBody = await blockedLiveRes.json();
    expect(blockedBody.error).toBe('OPS_AUTH_NOT_CONFIGURED');

    // 2. Restore in-memory mode and test DEMO vs VERIFIED revocation boundary
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    resetServerReposCache();

    const repos = getServerRepos();
    const draft = await repos.policies.saveDraft({
      id: 'pol-verified-scope-test',
      code: 'RULE-VER-99',
      name: 'Verified Scope Rule',
      description: 'Only verified analysts may revoke',
      effect: 'BLOCK',
      conditions: { keywords: ['test-verified-scope'] },
      status: 'DRAFT_BY_AI',
      isProtected: false,
      expiresAt: null,
      createdByAgent: true,
      createdAt: new Date().toISOString(),
    });

    process.env.OPS_VERIFIED_ANALYST_NAME = 'Nguyen Van A';
    process.env.OPS_DEMO_PASSCODE = 'test-verified-passcode';
    const verifiedToken = issueOpsSessionCookieValue({ mode: 'VERIFIED' });

    const approveRes = await postPolicy(
      new Request('http://localhost/api/ops/policies', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `${OPS_SESSION_COOKIE}=${verifiedToken}`,
        },
        body: JSON.stringify({ policyId: draft.id, action: 'APPROVE', analystName: 'Ignored' }),
      }),
    );
    expect(approveRes.status).toBe(200);
    const approveBody = await approveRes.json();
    expect(approveBody.policy.approvedByHuman).toBe('Nguyen Van A (Verified)');

    // DEMO session MUST be blocked with 403 DEMO_SCOPE_RESTRICTED
    delete process.env.OPS_DEMO_PASSCODE;
    const demoToken = issueOpsSessionCookieValue({ mode: 'DEMO' });
    const demoRevokeRes = await postPolicy(
      new Request('http://localhost/api/ops/policies', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `${OPS_SESSION_COOKIE}=${demoToken}`,
        },
        body: JSON.stringify({ policyId: draft.id, action: 'REVOKE', analystName: 'Ignored' }),
      }),
    );
    expect(demoRevokeRes.status).toBe(403);
    const demoRevokeBody = await demoRevokeRes.json();
    expect(demoRevokeBody.error).toBe('DEMO_SCOPE_RESTRICTED');

    // VERIFIED session CAN revoke cleanly
    process.env.OPS_DEMO_PASSCODE = 'test-verified-passcode';
    const verifiedRevokeRes = await postPolicy(
      new Request('http://localhost/api/ops/policies', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `${OPS_SESSION_COOKIE}=${verifiedToken}`,
        },
        body: JSON.stringify({ policyId: draft.id, action: 'REVOKE', analystName: 'Ignored' }),
      }),
    );
    expect(verifiedRevokeRes.status).toBe(200);
  });

  it('Original #2 legacy alert sanitization: mapAlertRow defensively masks short accounts and scrubs raw PII from legacy records', () => {
    const mapped = mapAlertRow({
      id: 'legacy-1',
      verdict_id: 'verdict-legacy-1',
      typology: 'URGENCY_IMPERSONATION',
      risk_score: 91,
      risk_level: 'CRITICAL',
      amount_vnd: 5_000_000,
      masked_account: '1234',
      recipient_account_hash: 'hash-1',
      domain_normalized: 'scam.example',
      device_hash: null,
      account_age_days: 120,
      pii_redacted_preview:
        'Họ tên: Nguyễn Văn B, SĐT 0912-345-678 gửi https://scam.example/pay?otp=999999&user=abc',
      signals_json: [],
      status: 'NEW',
      source: 'BATCH_IMPORT',
      user_reported: false,
      created_at: new Date().toISOString(),
    });

    expect(mapped.maskedAccount).toBe('***');
    expect(mapped.piiRedactedPreview).not.toContain('Nguyễn Văn B');
    expect(mapped.piiRedactedPreview).not.toContain('0912-345-678');
    expect(mapped.piiRedactedPreview).not.toContain('otp=999999');
  });
});
