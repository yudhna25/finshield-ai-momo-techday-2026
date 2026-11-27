import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as getStopRate } from '@/app/api/ops/stop-rate/route';
import { POST as postDecision } from '@/app/api/shield/decision/route';
import * as db from '@/lib/db';
import { issueOpsSessionCookieValue, OPS_SESSION_COOKIE } from '@/lib/db/ops-session';
import type { AuditLogEntry } from '@/shared/types';

const verdictId = '00000000-0000-4000-8000-000000000001';

function decisionRequest(body: unknown, ip = '192.0.2.10') {
  return new Request('https://example.invalid/api/shield/decision', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-vercel-forwarded-for': ip },
    body: JSON.stringify(body),
  });
}

function opsRequest(cookie = '') {
  return new Request('https://example.invalid/api/ops/stop-rate', { headers: { Cookie: cookie } });
}

function signedOpsRequest() {
  const token = issueOpsSessionCookieValue({ mode: 'DEMO' });
  return opsRequest(`${OPS_SESSION_COOKIE}=${token}`);
}

describe('consumer decisions and Ops stop rate', () => {
  beforeEach(() => {
    vi.stubEnv('VERCEL', '1');
    vi.stubEnv('FINSHIELD_OPS_SESSION_SECRET', 'test-stop-rate-signing-key');
    vi.stubEnv('OPS_DEMO_PASSCODE', undefined);
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', undefined);
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', undefined);
    db.resetServerReposCache();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    db.resetServerReposCache();
  });

  it('writes only the decision details and aggregates valid consumer decisions', async () => {
    const { audit } = db.getServerRepos();
    const listRecent = vi.spyOn(audit, 'listRecent');
    const append = vi.spyOn(audit, 'append');
    const entries = [
      { verdictId, decision: 'STOPPED' },
      { verdictId, decision: 'PROCEEDED' },
      { verdictId: 'vrd-abcdef01', decision: 'GUARDIAN_REQUESTED' },
    ];
    for (const entry of entries) {
      const response = await postDecision(decisionRequest({ ...entry, extra: 'discard' }));
      expect(response.status).toBe(204);
      expect(await response.text()).toBe('');
      expect(append).toHaveBeenLastCalledWith({
        actor: 'CONSUMER', action: 'CONSUMER_DECISION', targetId: entry.verdictId, metadata: { decision: entry.decision },
      });
    }
    const ignored: AuditLogEntry[] = [
      { actor: 'HUMAN_ANALYST', action: 'CONSUMER_DECISION', metadata: { decision: 'STOPPED' } },
      { actor: 'CONSUMER', action: 'USER_REPORT_ESCALATED', metadata: { decision: 'STOPPED' } },
      { actor: 'CONSUMER', action: 'CONSUMER_DECISION', metadata: { decision: 'OTHER' } },
      { actor: 'CONSUMER', action: 'CONSUMER_DECISION' },
    ];
    for (const entry of ignored) await audit.append(entry);

    const response = await getStopRate(signedOpsRequest());
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('private, no-store');
    expect(listRecent).toHaveBeenCalledExactlyOnceWith(2000);
    expect(await response.json()).toEqual({ decisions: 3, stopped: 1, proceeded: 1, guardian: 1, stopRate: 2 / 3 });
  });

  it('requires a signed Ops session before reading audit and returns null when the sample is empty', async () => {
    const listRecent = vi.spyOn(db.getServerRepos().audit, 'listRecent');
    expect((await getStopRate(opsRequest())).status).toBe(401);
    expect((await getStopRate(opsRequest(`${OPS_SESSION_COOKIE}=invalid`))).status).toBe(401);
    expect(listRecent).not.toHaveBeenCalled();
    expect(await (await getStopRate(signedOpsRequest())).json()).toEqual({
      decisions: 0, stopped: 0, proceeded: 0, guardian: 0, stopRate: null,
    });
  });

  it.each([undefined, {}, { verdictId, decision: 'OTHER' }, { verdictId: '123456789012', decision: 'STOPPED' }])(
    'rejects invalid decision input %j without appending', async body => {
      const append = vi.spyOn(db.getServerRepos().audit, 'append');
      expect((await postDecision(decisionRequest(body, '192.0.2.11'))).status).toBe(400);
      expect(append).not.toHaveBeenCalled();
    },
  );

  it('limits repeated requests by IP and gives another address its own budget', async () => {
    const body = { verdictId, decision: 'STOPPED' };
    for (let i = 0; i < 20; i++) {
      expect((await postDecision(decisionRequest(body, '192.0.2.12'))).status).toBe(204);
    }
    const limited = await postDecision(decisionRequest(body, '192.0.2.12'));
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get('Retry-After'))).toBeGreaterThan(0);
    expect((await postDecision(decisionRequest(body, '192.0.2.13'))).status).toBe(204);
    expect(await db.getServerRepos().audit.listRecent()).toHaveLength(21);
  });

  it('returns an error when audit is unavailable', async () => {
    const { audit } = db.getServerRepos();
    vi.spyOn(audit, 'append').mockRejectedValue(new Error('detail for server only'));
    vi.spyOn(audit, 'listRecent').mockRejectedValue(new Error('detail for server only'));
    const write = await postDecision(decisionRequest({ verdictId, decision: 'STOPPED' }, '192.0.2.14'));
    const read = await getStopRate(signedOpsRequest());
    expect(write.status).toBe(500);
    expect(read.status).toBe(500);
    expect(await write.text()).not.toContain('detail for server only');
    expect(await read.text()).not.toContain('detail for server only');
  });
});
