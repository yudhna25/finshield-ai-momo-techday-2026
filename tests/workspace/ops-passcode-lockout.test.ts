import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetServerReposCache } from '@/lib/db';

const PASSCODE = 'correct-ops-passcode-2026';

async function loadRoute() {
  // Fresh module = fresh in-memory failure counter for each test.
  vi.resetModules();
  return import('@/app/api/ops/session/route');
}

function login(post: (request: Request) => Promise<Response>, ip: string, passcode: string, spoofed = '198.51.100.9') {
  return post(
    new Request('http://localhost/api/ops/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-vercel-forwarded-for': ip, 'x-forwarded-for': spoofed },
      body: JSON.stringify({ passcode }),
    }),
  );
}

describe('ops passcode login: lockout after repeated wrong passcodes (review L2)', () => {
  beforeEach(() => {
    resetServerReposCache();
    vi.stubEnv('VERCEL', '1');
    vi.stubEnv('OPS_DEMO_PASSCODE', PASSCODE);
    vi.stubEnv('FINSHIELD_OPS_SESSION_SECRET', 'test-only-ops-session-secret-lockout');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', '');
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it('allows 10 wrong passcodes per IP, then answers 429 even for the right one, per IP and not spoofable', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const start = Date.now();
    const { POST } = await loadRoute();
    const attacker = '203.0.113.7';

    for (let i = 0; i < 10; i += 1) {
      expect((await login(POST, attacker, `guess-${i}`)).status).toBe(401);
    }
    const blocked = await login(POST, attacker, PASSCODE, `192.0.2.${Math.floor(Math.random() * 200)}`);
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get('Retry-After'))).toBeGreaterThan(0);
    expect(await blocked.json()).toMatchObject({ error: 'RATE_LIMIT_EXCEEDED', message: expect.stringContaining('Vui lòng') });

    // Another IP is unaffected.
    expect((await login(POST, '203.0.113.8', PASSCODE)).status).toBe(200);

    // After the 15-minute window the right passcode works again.
    vi.setSystemTime(start + 15 * 60_000 + 1_000);
    expect((await login(POST, attacker, PASSCODE)).status).toBe(200);
  });

  it('a correct login clears earlier failures, so real users never get locked out by a few typos', async () => {
    const { POST } = await loadRoute();
    const analyst = '203.0.113.20';
    for (let i = 0; i < 9; i += 1) expect((await login(POST, analyst, 'typo')).status).toBe(401);
    expect((await login(POST, analyst, PASSCODE)).status).toBe(200);
    for (let i = 0; i < 9; i += 1) expect((await login(POST, analyst, 'typo')).status).toBe(401);
    expect((await login(POST, analyst, PASSCODE)).status).toBe(200);
  });
});
