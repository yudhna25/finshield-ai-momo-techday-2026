import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  getServerRepos,
  getDbMode,
  isSupabaseConfigured,
  resetServerReposCache,
  emitGuardianBroadcast,
} from '@/lib/db';
import { createPoliciesRepo } from '@/lib/db/policies-repo';
import { createAlertsRepo } from '@/lib/db/alerts-repo';
import { createGuardianRepo } from '@/lib/db/guardian-repo';
import {
  ProtectedPolicyError,
  GuardianNotFoundError,
  GuardianExpiredError,
  GuardianAlreadyRespondedError,
} from '@/shared/db-interfaces';

describe('Database Repository Factory & Supabase Repos', () => {
  const originalUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const originalKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  beforeEach(() => {
    resetServerReposCache();
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  });

  afterEach(() => {
    resetServerReposCache();
    if (originalUrl !== undefined) process.env.NEXT_PUBLIC_SUPABASE_URL = originalUrl;
    else delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (originalKey !== undefined) process.env.SUPABASE_SERVICE_ROLE_KEY = originalKey;
    else delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  });

  it('falls back cleanly to seeded in-memory repos when Supabase env vars are absent', async () => {
    expect(isSupabaseConfigured()).toBe(false);
    expect(getDbMode()).toBe('in-memory');

    const repos = getServerRepos();
    const policies = await repos.policies.listActivePolicies();
    expect(policies.length).toBeGreaterThanOrEqual(4);
    expect(policies.every((p) => p.isProtected)).toBe(true);

    // Same cached instance is returned until reset
    expect(getServerRepos()).toBe(repos);

    // Broadcast helper degrades cleanly in in-memory mode
    await expect(emitGuardianBroadcast('tok-demo-123', 'APPROVED')).resolves.toBeUndefined();
  });

  it('throws ProtectedPolicyError when attempting to revoke a protected policy in Supabase policies repo', async () => {
    const fakeSupabase = {
      from: () => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({
              data: {
                id: 'base-pol-apk',
                code: 'BASE-APK-01',
                name: 'Baseline APK',
                description: 'Protected rule',
                effect: 'BLOCK',
                conditions_json: { domainPatterns: ['.apk'] },
                status: 'ACTIVE',
                is_protected: true,
                expires_at: null,
                created_by_agent: false,
                approved_by_human: 'Baseline',
                estimated_impact_json: null,
                created_at: '2026-11-25T00:00:00.000Z',
              },
              error: null,
            }),
          }),
        }),
      }),
    };

    const repo = createPoliciesRepo(fakeSupabase as never);
    await expect(repo.revokePolicy('base-pol-apk', 'Analyst #01')).rejects.toBeInstanceOf(
      ProtectedPolicyError,
    );
  });

  it('sets 6-hour TTL when approving a non-protected draft policy in Supabase policies repo', async () => {
    let capturedPatch: Record<string, unknown> | null = null;
    const draftRow = {
      id: 'draft-ttl-1',
      code: 'RULE-MULE-123',
      name: 'Block mule',
      description: 'AI draft',
      effect: 'BLOCK',
      conditions_json: { keywords: ['gói hội viên 4 triệu'] },
      status: 'DRAFT_BY_AI',
      is_protected: false,
      expires_at: null,
      created_by_agent: true,
      approved_by_human: null,
      estimated_impact_json: { caughtScams: 12, falsePositives: 0 },
      created_at: '2026-11-26T00:00:00.000Z',
    };

    const fakeSupabase = {
      from: () => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({ data: draftRow, error: null }),
          }),
        }),
        update: (patch: Record<string, unknown>) => {
          capturedPatch = patch;
          return {
            eq: () => ({
              in: () => ({
                eq: () => ({
                  select: () => ({
                    maybeSingle: async () => ({
                      data: { ...draftRow, ...patch },
                      error: null,
                    }),
                  }),
                }),
              }),
            }),
          };
        },
      }),
    };

    const before = Date.now();
    const repo = createPoliciesRepo(fakeSupabase as never);
    const approved = await repo.approvePolicy('draft-ttl-1', 'Analyst #01', {
      effect: 'REQUIRE_GUARDIAN',
      minAmountVnd: 5_000_000,
    });
    const after = Date.now();

    expect(approved.status).toBe('ACTIVE');
    expect(approved.approvedByHuman).toBe('Analyst #01');
    expect(approved.effect).toBe('REQUIRE_GUARDIAN');
    expect(approved.conditions.minAmountVnd).toBe(5_000_000);
    expect(approved.expiresAt).toBeTruthy();

    const ttlMs = new Date(approved.expiresAt!).getTime();
    expect(ttlMs).toBeGreaterThanOrEqual(before + 6 * 3_600_000 - 2000);
    expect(ttlMs).toBeLessThanOrEqual(after + 6 * 3_600_000 + 2000);
    expect(capturedPatch).toBeTruthy();
  });

  it('enforces single-use, not-found, and expiration errors in Supabase guardian repo', async () => {
    const makeClient = (row: Record<string, unknown> | null) => ({
      from: () => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({ data: row, error: null }),
          }),
        }),
      }),
    });

    await expect(
      createGuardianRepo(makeClient(null) as never).respondByToken('missing', 'APPROVED'),
    ).rejects.toBeInstanceOf(GuardianNotFoundError);

    await expect(
      createGuardianRepo(
        makeClient({
          id: 'grd-1',
          alert_id: 'a-1',
          sender_alias: 'Bố',
          guardian_name: 'Con gái',
          amount_vnd: 15_000_000,
          risk_summary: 'High risk',
          status: 'PENDING',
          share_token: 'tok-exp',
          expires_at: new Date(Date.now() - 10_000).toISOString(),
          created_at: new Date(Date.now() - 60_000).toISOString(),
          responded_at: null,
        }) as never,
      ).respondByToken('tok-exp', 'APPROVED'),
    ).rejects.toBeInstanceOf(GuardianExpiredError);

    await expect(
      createGuardianRepo(
        makeClient({
          id: 'grd-2',
          alert_id: 'a-1',
          sender_alias: 'Bố',
          guardian_name: 'Con gái',
          amount_vnd: 15_000_000,
          risk_summary: 'High risk',
          status: 'REJECTED_STOP_TRANSFER',
          share_token: 'tok-used',
          expires_at: new Date(Date.now() + 600_000).toISOString(),
          created_at: new Date().toISOString(),
          responded_at: new Date().toISOString(),
        }) as never,
      ).respondByToken('tok-used', 'APPROVED'),
    ).rejects.toBeInstanceOf(GuardianAlreadyRespondedError);
  });

  it('maps Supabase scam_alerts rows cleanly to ScamAlertRecord in alerts repo', async () => {
    const fakeSupabase = {
      from: () => ({
        select: () => ({
          order: () => ({
            limit: async () => ({
              data: [
                {
                  id: 'alert-sb-1',
                  verdict_id: 'vrd-sb-1',
                  typology: 'PHISHING_QR_URL',
                  risk_score: 92,
                  risk_level: 'CRITICAL',
                  amount_vnd: '15000000',
                  masked_account: '***8821',
                  recipient_account_hash: 'abc123',
                  domain_normalized: 'm0mo-fake.example',
                  device_hash: null,
                  account_age_days: 145,
                  pii_redacted_preview: 'Redacted preview',
                  signals_json: [],
                  status: 'NEW',
                  source: 'USER_REPORT',
                  user_reported: true,
                  created_at: '2026-11-26T00:00:00.000Z',
                },
              ],
              error: null,
            }),
          }),
        }),
      }),
    };

    const repo = createAlertsRepo(fakeSupabase as never);
    const list = await repo.listAlerts(10);
    expect(list).toHaveLength(1);
    expect(list[0].id).toBe('alert-sb-1');
    expect(list[0].amountVnd).toBe(15_000_000);
    expect(list[0].userReported).toBe(true);
    expect(list[0].domainNormalized).toBe('m0mo-fake.example');
  });
});
