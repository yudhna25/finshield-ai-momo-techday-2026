import { afterEach, describe, it, expect, vi } from 'vitest';
import { handleHealthCheck } from '@/lib/db/health-service';
import { GET } from '@/app/api/health/route';
import { createInMemoryRepos } from '@/shared/in-memory-repos';

describe('Health & Daily Cleanup Cron (Review Focus #3)', () => {
  it('cleans up expired demo policies, preserves protected baselines, and reports mock-mode when DB creds absent', async () => {
    const repos = createInMemoryRepos();
    await repos.policies.saveDraft({
      id: 'exp-cron-1',
      code: 'RULE-EXP-01',
      name: 'Expired Demo Rule',
      description: 'Expired demo rule for cleanup test',
      effect: 'WARN',
      conditions: { keywords: ['old-scam'] },
      status: 'ACTIVE',
      isProtected: false,
      expiresAt: new Date(Date.now() - 60_000).toISOString(),
      createdByAgent: true,
      createdAt: new Date().toISOString(),
    });

    const res = await handleHealthCheck({ repos, dbMode: 'in-memory' });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe('mock-mode');
    expect(body.db).toBe('mock-mode');
    expect(body.dbMode).toBe('in-memory');
    expect(body.expiredCleanedCount).toBe(1);
    expect(body.activePoliciesCount).toBeGreaterThanOrEqual(4);
    expect(body.timestamp).toBeTruthy();

    // Verify expired policy status was updated to EXPIRED
    const cleaned = await repos.policies.getById('exp-cron-1');
    expect(cleaned?.status).toBe('EXPIRED');
  });

  it('reports status=ok and db=ok when running in supabase mode', async () => {
    const repos = createInMemoryRepos();
    const res = await handleHealthCheck({ repos, dbMode: 'supabase' });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe('ok');
    expect(body.db).toBe('ok');
    expect(body.dbMode).toBe('supabase');
  });

  it('exposes working Next.js GET /api/health route handler', async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.activePoliciesCount).toBeGreaterThanOrEqual(4);
  });

  afterEach(() => vi.unstubAllEnvs());

  it('fails loudly with 503 when a production deployment falls back to in-memory repos (P0-1)', async () => {
    const repos = createInMemoryRepos();
    const res = await handleHealthCheck({ repos, dbMode: 'in-memory', deployEnv: 'production' });
    expect(res.status).toBe(503);
    const body = await res.json();
    expect(body.status).toBe('misconfigured');
    expect(body.error).toContain('SUPABASE_SERVICE_ROLE_KEY');
  });

  it('keeps preview/local in-memory deployments healthy', async () => {
    const repos = createInMemoryRepos();
    for (const deployEnv of ['preview', 'development', undefined]) {
      const res = await handleHealthCheck({ repos, dbMode: 'in-memory', deployEnv: deployEnv ?? '' });
      expect(res.status).toBe(200);
    }
  });

  it('lists missing configuration by name only, never by value', async () => {
    vi.stubEnv('DEEPSEEK_API_KEY', '');
    vi.stubEnv('OPS_DEMO_PASSCODE', '');
    vi.stubEnv('FINSHIELD_HMAC_SECRET', 'super-secret-value-123456');
    const repos = createInMemoryRepos();
    const body = await (await handleHealthCheck({ repos, dbMode: 'supabase', deployEnv: 'production' })).json();
    expect(body.warnings.join(' ')).toContain('AI_DETERMINISTIC_ONLY');
    expect(body.warnings.join(' ')).toContain('OPS_PASSCODE_MISSING');
    expect(JSON.stringify(body)).not.toContain('super-secret-value-123456');
  });

  it('warns about a missing HMAC secret only where per-instance keys would be used', async () => {
    vi.stubEnv('FINSHIELD_HMAC_SECRET', '');
    const repos = createInMemoryRepos();
    const supabase = await (await handleHealthCheck({ repos, dbMode: 'supabase', deployEnv: 'production' })).json();
    expect(supabase.warnings.join(' ')).toContain('HMAC_SECRET_MISSING');
    const local = await (await handleHealthCheck({ repos, dbMode: 'in-memory', deployEnv: '' })).json();
    expect(local.warnings.join(' ')).not.toContain('HMAC_SECRET_MISSING');
  });
});
