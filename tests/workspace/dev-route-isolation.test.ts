import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// T-027 / P1-4 regression: `next dev` can load a separate copy of `@/lib/db` per route bundle.
// Reproduced in the browser on 27/11: /api/shield/analyze stored an alert that
// /api/shield/guardian and /api/shield/report could not find (404). `vi.resetModules()`
// gives each import its own module instance, like separate route bundles.

const SUPABASE_ENV = ['NEXT_PUBLIC_SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'DEEPSEEK_API_KEY'] as const;

async function freshModule<T>(path: string): Promise<T> {
  vi.resetModules();
  return (await import(path)) as T;
}

describe('in-memory repos shared across route bundles', () => {
  beforeEach(() => {
    for (const name of SUPABASE_ENV) vi.stubEnv(name, '');
    delete (globalThis as { __finshieldServerRepos?: unknown }).__finshieldServerRepos;
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    delete (globalThis as { __finshieldServerRepos?: unknown }).__finshieldServerRepos;
  });

  it('returns the same repos from two separate module instances', async () => {
    const a = await freshModule<typeof import('@/lib/db')>('@/lib/db');
    const b = await freshModule<typeof import('@/lib/db')>('@/lib/db');
    expect(a).not.toBe(b);
    expect(a.getServerRepos()).toBe(b.getServerRepos());
  });

  it('lets the report route find an alert written by the analyze route', async () => {
    const analyze = await freshModule<typeof import('@/app/api/shield/analyze/route')>('@/app/api/shield/analyze/route');
    const res = await analyze.POST(new Request('http://localhost/api/shield/analyze', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ channel: 'TRANSFER', amountVnd: 15_000_000, isOnSuspiciousCall: true,
        text: 'Anh bấm nhầm gói hội viên 4 triệu/tháng, chuyển 15 triệu trong 15 phút, tuyệt đối giữ bí mật không nói với ai.' }),
    }));
    const verdictId = /"verdictId":"([^"]+)"/.exec(await res.text())?.[1];
    expect(verdictId).toBeTruthy();

    const report = await freshModule<typeof import('@/app/api/shield/report/route')>('@/app/api/shield/report/route');
    const reported = await report.POST(new Request('http://localhost/api/shield/report', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ verdictId }),
    }));
    expect(reported.status).toBe(200);
    expect(await reported.json()).toMatchObject({ reported: true });
  });
});
