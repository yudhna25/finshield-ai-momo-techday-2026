import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as getPolicies } from '@/app/api/ops/policies/route';
import { GET as getSession, POST as postSession } from '@/app/api/ops/session/route';
import * as db from '@/lib/db';
import { createInMemoryRepos } from '@/shared/in-memory-repos';

const passcode = 'test-analyst-passcode';
const signingKey = 'test-ops-session-signing-key';

function configureSupabase() {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://ops-session.example.invalid');
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'test-service-role');
}

function sessionRequest(body?: string) {
  return new Request('https://example.invalid/api/ops/session', { method: 'POST', body });
}

function requestWithSession(path: string, issued: Response) {
  const cookie = issued.headers.get('set-cookie')?.split(';')[0] ?? '';
  return new Request(`https://example.invalid${path}`, { headers: { Cookie: cookie } });
}

describe('Ops session isolation', () => {
  beforeEach(() => {
    vi.stubEnv('FINSHIELD_OPS_SESSION_SECRET', signingKey);
    vi.stubEnv('FINSHIELD_HMAC_SECRET', undefined);
    vi.stubEnv('OPS_DEMO_PASSCODE', undefined);
    vi.stubEnv('OPS_ALLOW_DEMO_SESSION', undefined);
    vi.stubEnv('OPS_VERIFIED_ANALYST_NAME', undefined);
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', undefined);
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', undefined);
    // Exercise route and session policy against a local repository only.
    vi.spyOn(db, 'getServerRepos').mockReturnValue(createInMemoryRepos());
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('reports that Supabase requires a configured passcode even with the legacy demo flag', async () => {
    configureSupabase();
    vi.stubEnv('OPS_ALLOW_DEMO_SESSION', 'true');

    const issued = await postSession(sessionRequest('{}'));
    expect(issued.status).toBe(503);
    expect(await issued.json()).toMatchObject({ error: 'OPS_AUTH_NOT_CONFIGURED' });

    const state = await getSession(new Request('https://example.invalid/api/ops/session'));
    expect(await state.json()).toMatchObject({ authenticated: false, passcodeRequired: true });
  });

  it('checks a previously issued in-memory session against the current deployment mode', async () => {
    const demo = await postSession(sessionRequest('{}'));
    expect(demo.status).toBe(200);
    const request = requestWithSession('/api/ops/session', demo);

    configureSupabase();
    vi.stubEnv('OPS_DEMO_PASSCODE', passcode);
    const state = await getSession(request);
    expect(await state.json()).toMatchObject({ authenticated: false, session: null });
  });

  it('requires a real signing key whenever Supabase is configured', async () => {
    configureSupabase();
    vi.stubEnv('OPS_DEMO_PASSCODE', passcode);
    vi.stubEnv('FINSHIELD_OPS_SESSION_SECRET', undefined);

    const issued = await postSession(sessionRequest(JSON.stringify({ passcode })));
    expect(issued.status).toBe(503);
    expect(await issued.json()).toMatchObject({ error: 'OPS_SESSION_MISCONFIGURED' });
  });

  it('requires a session before the Supabase policy route accesses its repository', async () => {
    configureSupabase();
    vi.stubEnv('OPS_DEMO_PASSCODE', passcode);

    const response = await getPolicies(new Request('https://example.invalid/api/ops/policies'));
    expect(response.status).toBe(401);
    expect(db.getServerRepos).not.toHaveBeenCalled();
  });

  it('accepts a verified session for live policies while the passcode is configured', async () => {
    configureSupabase();
    vi.stubEnv('OPS_DEMO_PASSCODE', passcode);
    vi.stubEnv('OPS_VERIFIED_ANALYST_NAME', 'Configured Analyst');
    const issued = await postSession(
      sessionRequest(JSON.stringify({ passcode, analystName: 'Ignored' })),
    );
    expect(issued.status).toBe(200);
    expect(await issued.json()).toMatchObject({
      session: { mode: 'VERIFIED', analystName: 'Configured Analyst (Verified)' },
    });

    const request = requestWithSession('/api/ops/policies', issued);
    expect((await getPolicies(request)).status).toBe(200);

    vi.stubEnv('OPS_DEMO_PASSCODE', undefined);
    expect((await getPolicies(request)).status).toBe(401);
  });

  it('rejects the old Ops session after rotation and accepts a newly verified operator', async () => {
    configureSupabase();
    vi.stubEnv('OPS_DEMO_PASSCODE', passcode);
    const signIn = (value: string) => postSession(sessionRequest(JSON.stringify({ passcode: value })));
    const original = await signIn(passcode);
    const oldRequest = requestWithSession('/api/ops/policies', original);
    expect((await getPolicies(oldRequest)).status).toBe(200);

    vi.stubEnv('FINSHIELD_OPS_SESSION_SECRET', 'rotated-test-session-signing-key');
    vi.stubEnv('OPS_DEMO_PASSCODE', 'new-test-passcode');
    expect((await getPolicies(oldRequest)).status).toBe(401);
    expect((await signIn(passcode)).status).toBe(401);
    const restored = await signIn('new-test-passcode');
    expect(restored.status).toBe(200);
    expect((await getPolicies(requestWithSession('/api/ops/policies', restored))).status).toBe(200);
    expect((await getPolicies(oldRequest)).status).toBe(401);
  });

  it('keeps one-click demo and private cookies in production with in-memory repositories', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    const issued = await postSession(sessionRequest());
    expect(issued.status).toBe(200);
    expect(issued.headers.get('set-cookie')).toMatch(/HttpOnly; SameSite=Lax; Max-Age=28800; Secure/);

    const state = await getSession(requestWithSession('/api/ops/session', issued));
    expect(state.headers.get('cache-control')).toBe('private, no-store');
    expect(await state.json()).toMatchObject({
      authenticated: true,
      passcodeRequired: false,
      session: { mode: 'DEMO', analystName: 'Demo Analyst #01' },
    });
  });

  it.each(['null', '[]', '"text"', '{"passcode":123}'])('rejects a malformed session body %s', async (body) => {
    const response = await postSession(sessionRequest(body));
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: 'VALIDATION_ERROR' });
  });
});
