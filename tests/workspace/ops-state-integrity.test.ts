import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { GET as getAlerts } from '@/app/api/ops/alerts/route';
import { getServerRepos, resetServerReposCache } from '@/lib/db';
import { createAlertsRepo } from '@/lib/db/alerts-repo';
import { createGuardianRepo, mintGuardianRealtimeJwt } from '@/lib/db/guardian-repo';
import { subscribeOpsRealtimeEvents } from '@/lib/db/ops-events';
import { GuardianExpiredError } from '@/shared/db-interfaces';
import { issueOpsSessionCookieValue, OPS_SESSION_COOKIE } from '@/lib/db/ops-session';

afterEach(() => {
  resetServerReposCache();
  vi.unstubAllEnvs();
});

function useInMemoryOps() {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', '');
  vi.stubEnv('OPS_DEMO_PASSCODE', '');
  resetServerReposCache();
  const token = issueOpsSessionCookieValue();
  return new Request('http://localhost/api/ops/alerts', {
    headers: { cookie: `${OPS_SESSION_COOKIE}=${token}` },
  });
}

describe('Ops state and benchmark provenance', () => {
  it('guards the investigating transition in the same database update', async () => {
    const query = {
      update: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      select: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
    };
    const repos = createAlertsRepo({ from: vi.fn().mockReturnValue(query) } as unknown as SupabaseClient);
    const result = await repos.updateStatus('alert-demo', 'INVESTIGATING', 'NEW');
    expect(query.eq.mock.calls).toEqual([['id', 'alert-demo'], ['status', 'NEW']]);
    expect(result).toBeNull();
  });

  it('skips the in-memory transition if approval already contained the alert', async () => {
    useInMemoryOps();
    const { alerts } = getServerRepos();
    const alert = (await alerts.listAlerts()).find((item) => item.status === 'NEW')!;
    await alerts.updateStatus(alert.id, 'CONTAINED');
    await expect(alerts.updateStatus(alert.id, 'INVESTIGATING', 'NEW')).resolves.toBeNull();
    expect((await alerts.getById(alert.id))?.status).toBe('CONTAINED');
  });

  it('leaves demo placeholders out of the Ops benchmark payload', async () => {
    const request = useInMemoryOps();
    const initial = await getAlerts(request);
    expect(initial.status).toBe(200);
    expect((await initial.json()).latestEval).toBeNull();

    const measured = {
      id: 'measured-demo-eval',
      runName: 'Measured synthetic fixtures',
      totalCases: 12,
      recallCritical: 0.9,
      fprLegit: 0.1,
      p95FastMs: 120,
      avgCostVnd: 0,
      createdAt: '2026-11-27T00:00:00Z',
    };
    await getServerRepos().evalRuns.saveRun(measured);
    expect((await (await getAlerts(request)).json()).latestEval).toEqual(measured);
  });

  it('does not extend a Guardian subscription past its remaining lifetime', () => {
    vi.stubEnv('SUPABASE_JWT_SECRET', 'qa-guardian-signing-fixture');
    const token = mintGuardianRealtimeJwt('a'.repeat(32), 8);
    expect(token).toBeTruthy();
    const claims = JSON.parse(Buffer.from(token!.split('.')[1], 'base64url').toString('utf8'));
    expect(claims.exp - claims.iat).toBe(8);
    expect(mintGuardianRealtimeJwt('a'.repeat(32), 0)).toBeNull();
  });

  it('requires a pending Guardian request to still be unexpired in the update query', async () => {
    const row = {
      id: 'guardian-demo',
      status: 'PENDING',
      expires_at: new Date(Date.now() + 60_000).toISOString(),
    };
    const lookup = { select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis() };
    const update = {
      update: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      gt: vi.fn().mockReturnThis(),
      select: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
    };
    const client = {
      from: vi.fn()
        .mockReturnValueOnce({ ...lookup, maybeSingle: vi.fn().mockResolvedValue({ data: row, error: null }) })
        .mockReturnValueOnce(update)
        .mockReturnValueOnce({
          ...lookup,
          maybeSingle: vi.fn().mockResolvedValue({
            data: { ...row, expires_at: new Date(Date.now() - 10_000).toISOString() },
            error: null,
          }),
        }),
    };
    const repo = createGuardianRepo(client as unknown as SupabaseClient);
    await expect(repo.respondByToken('a'.repeat(32), 'APPROVED')).rejects.toBeInstanceOf(GuardianExpiredError);
    expect(update.gt).toHaveBeenCalledWith('expires_at', 'now');
  });

  it('nulls the synthetic eval seed prompt_injection_resistance in 002 migration and hides pre-run injection bar in drawer', () => {
    const sql = fs.readFileSync(
      path.join(process.cwd(), 'supabase/migrations/002_ops_security_and_tx.sql'),
      'utf8',
    );
    expect(sql).toMatch(/UPDATE\s+eval_runs\s+SET\s+prompt_injection_resistance\s*=\s*NULL\s+WHERE\s+id\s*=\s*'eval-seed-01'/i);

    const drawerSrc = fs.readFileSync(
      path.join(process.cwd(), 'src/components/ops/ActivePoliciesDrawer.tsx'),
      'utf8',
    );
    expect(drawerSrc).toMatch(/promptInjectionResistance\s*!==\s*undefined\s*&&\s*!isPreRunSeed/);
  });

  it('emits alerts_changed on repo upsert/escalation and supports getByVerdictId lookup for Lane 2 integration', async () => {
    useInMemoryOps();
    const { alerts } = getServerRepos();
    const received: string[] = [];
    const off = subscribeOpsRealtimeEvents((evt) => received.push(evt.type));
    try {
      const saved = await alerts.upsertAlert({
        verdictId: 'vrd-consumer-sync-01',
        typology: 'URGENCY_IMPERSONATION',
        riskScore: 92,
        riskLevel: 'CRITICAL',
        amountVnd: 8_000_000,
        signals: [],
        source: 'AUTO_SIGNAL',
        userReported: false,
      });
      await alerts.escalateUserReport(saved.verdictId);
      const found = await alerts.getByVerdictId?.(saved.verdictId);
      expect(found?.verdictId).toBe('vrd-consumer-sync-01');
      expect(found?.userReported).toBe(true);
      expect(received).toEqual(['alerts_changed', 'alerts_changed']);
    } finally {
      off();
    }
  });
});
