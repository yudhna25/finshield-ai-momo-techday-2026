import { afterEach, describe, it, expect, vi } from 'vitest';
import { handlePublicShieldCheck } from '@/app/api/v1/shield/check/handler';
import { createInMemoryRepos } from '@/shared/in-memory-repos';

describe('POST /api/v1/shield/check (Review Focus #5)', () => {
  afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); });

  it('rejects an unknown key, malformed JSON and an empty request without logging input', async () => {
    const repos = createInMemoryRepos();
    async function check(body: string, key: string) {
      return handlePublicShieldCheck(new Request('http://localhost/', { method: 'POST', body,
        headers: { 'x-api-key': key } }), { repos, hmacSecret: 'test' });
    }
    const before = await repos.audit.listRecent();
    expect((await check('{}', 'unknown')).status).toBe(401);
    expect((await check('{', 'fs_live_demo_momo2026_finshield')).status).toBe(400);
    expect((await check('{}', 'fs_live_demo_momo2026_finshield')).status).toBe(400);
    expect(await repos.audit.listRecent()).toEqual(before);
  });
  it('returns 401 when x-api-key header is missing or invalid', async () => {
    const repos = createInMemoryRepos();
    const res = await handlePublicShieldCheck(
      new Request('http://localhost/api/v1/shield/check', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ channel: 'UNIVERSAL', text: 'hello' }),
      }),
      { repos, hmacSecret: 'sec' },
    );
    expect(res.status).toBe(401);
  });

  it('returns 200 ApiCheckResponse, writes audit_logs, and does NOT pollute scam_alerts', async () => {
    const repos = createInMemoryRepos();
    const beforeAlerts = (await repos.alerts.listAlerts(50)).length;
    const res = await handlePublicShieldCheck(
      new Request('http://localhost/api/v1/shield/check', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': 'fs_live_demo_momo2026_finshield' },
        body: JSON.stringify({ channel: 'UNIVERSAL', url: 'https://m0mo-hoantien.xyz/vneid.apk' }),
      }),
      { repos, hmacSecret: 'sec' },
    );
    expect(res.status).toBe(200);
    expect(res.headers.get('X-FinShield-Latency-Ms')).toBeTruthy();
    const body = await res.json();
    expect(body.riskLevel).toBe('CRITICAL');
    expect(Object.keys(body).sort()).toEqual(['verdictId', 'riskScore', 'riskLevel', 'typology', 'recommendedAction',
      'matchedPolicyIds', 'signals', 'telemetry'].sort());
    expect((await repos.audit.listRecent())[0]).toMatchObject({ actor: 'API_CLIENT', targetId: body.verdictId });
    expect(JSON.stringify((await repos.audit.listRecent())[0])).not.toContain('vneid.apk');
    const afterAlerts = (await repos.alerts.listAlerts(50)).length;
    expect(afterAlerts).toBe(beforeAlerts);
  });

  it('enforces 20 req/min per-IP rate limit with HTTP 429', async () => {
    const repos = createInMemoryRepos();
    vi.stubEnv('VERCEL', '1');
    vi.useFakeTimers();
    const start = Date.now();
    async function send(ip: string) {
      return handlePublicShieldCheck(
        new Request('http://localhost/api/v1/shield/check', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-api-key': 'fs_live_demo_momo2026_finshield', 'x-vercel-forwarded-for': ip },
          body: JSON.stringify({ channel: 'UNIVERSAL', text: 'Chuyển tiền ăn trưa 50k' }),
        }),
        { repos, hmacSecret: 'sec' },
      );
    }
    expect((await send('203.0.113.99')).headers.get('X-FinShield-RateLimit-Remaining')).toBe('19');
    vi.setSystemTime(start + 30_000);
    const batch = await Promise.all(Array.from({ length: 20 }, () => send('203.0.113.99')));
    expect(batch.filter(r => r.status === 200)).toHaveLength(19);
    expect(batch.find(r => r.status === 429)?.headers.get('Retry-After')).toBe('30');
    expect((await send('203.0.113.100')).status).toBe(200);
    vi.setSystemTime(start + 60_000);
    expect((await send('203.0.113.99')).headers.get('X-FinShield-RateLimit-Remaining')).toBe('0');
    expect((await send('203.0.113.99')).status).toBe(429);
  });
});
