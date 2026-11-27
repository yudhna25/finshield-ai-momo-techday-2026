import { afterEach, describe, expect, it, vi } from 'vitest';
import { POST as analyze } from '@/app/api/shield/analyze/route';
import { POST as investigate } from '@/app/api/ops/investigate/route';
import { issueOpsSessionCookieValue, OPS_SESSION_COOKIE } from '@/lib/db/ops-session';

describe('AI route rate limits', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it('limits each route independently and trusts only the validated Vercel client IP', async () => {
    vi.stubEnv('VERCEL', '1');
    vi.stubEnv('OPS_DEMO_PASSCODE', '');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', '');
    vi.useFakeTimers({ toFake: ['Date'] });
    const start = Date.now();
    const cookie = `${OPS_SESSION_COOKIE}=${issueOpsSessionCookieValue({ mode: 'DEMO' })}`;
    const send = (route: typeof analyze, ip: string, spoofed: string, auth = true) => route(new Request('http://localhost', {
      method: 'POST', body: '{',
      headers: { 'x-vercel-forwarded-for': ip, 'x-forwarded-for': spoofed, ...(auth ? { cookie } : {}) },
    }));
    const ip = '203.0.113.73';
    const consumer = await Promise.all(Array.from({ length: 11 }, (_, i) => send(analyze, ip, `192.0.2.${i}`)));
    expect(consumer.filter(response => response.status === 400)).toHaveLength(10);
    const limited = consumer.find(response => response.status === 429);
    expect(limited?.headers.get('Retry-After')).toBe('60');
    expect(await limited?.json()).toMatchObject({ error: expect.stringContaining('Vui lòng') });
    expect((await send(analyze, '2001:db8::a', ip)).status).toBe(400);

    expect((await send(investigate, ip, ip, false)).status).toBe(401);
    const ops = await Promise.all(Array.from({ length: 7 }, () => send(investigate, ip, ip)));
    expect(ops.filter(response => response.status === 400)).toHaveLength(6);
    expect(await ops.find(response => response.status === 429)?.json()).toMatchObject({
      error: 'RATE_LIMIT_EXCEEDED', message: expect.stringContaining('Vui lòng'),
    });
    vi.setSystemTime(start + 59_500);
    expect((await send(investigate, ip, ip)).headers.get('Retry-After')).toBe('1');
    vi.setSystemTime(start + 60_000);
    expect((await send(investigate, ip, ip)).status).toBe(400);
  });
});
