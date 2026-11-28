import fs from 'node:fs';
import path from 'node:path';
import type { SupabaseClient } from '@supabase/supabase-js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET as listOpsAlerts } from '@/app/api/ops/alerts/route';
import { getShieldRepos } from '@/app/api/shield/_lib/repos';
import { handleGuardianGet } from '@/app/api/shield/_lib/guardian';
import { createSupabaseNudgeStore } from '@/app/api/shield/_lib/guardian-nudges-store';
import { createMockAnalyzer, runShieldAnalysis } from '@/app/api/shield/analyze/engine';
import { resetServerReposCache } from '@/lib/db';
import { subscribeOpsRealtimeEvents } from '@/lib/db/ops-events';
import { issueOpsSessionCookieValue, OPS_SESSION_COOKIE } from '@/lib/db/ops-session';
import { DEMO_PRESETS } from '@/shared/mocks';

afterEach(() => {
  resetServerReposCache();
  vi.unstubAllEnvs();
});

function useDemoStorage() {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', '');
  vi.stubEnv('OPS_DEMO_PASSCODE', '');
  resetServerReposCache();
  return getShieldRepos();
}

describe('Consumer, Guardian & Ops end-to-end integration', () => {
  it('stores consumer analysis in shared repos visible on Ops and pushes alerts_changed events', async () => {
    const repos = useDemoStorage();
    const onEvent = vi.fn();
    const off = subscribeOpsRealtimeEvents(onEvent);
    try {
      const verdict = await runShieldAnalysis(DEMO_PRESETS[0].request, {
        analyzer: createMockAnalyzer({ simulateLatency: false }),
        repos,
        emit: () => {},
      });
      expect(verdict).toBeTruthy();
      await repos.alerts.escalateUserReport(verdict!.verdictId);

      const cookie = `${OPS_SESSION_COOKIE}=${issueOpsSessionCookieValue()}`;
      const response = await listOpsAlerts(
        new Request('http://localhost/api/ops/alerts', { headers: { cookie } }),
      );
      expect(response.status).toBe(200);
      const payload = await response.json();
      expect(payload.alerts).toContainEqual(
        expect.objectContaining({
          verdictId: verdict!.verdictId,
          userReported: true,
        }),
      );
      expect(onEvent.mock.calls.map(([event]) => event.type)).toEqual([
        'alerts_changed',
        'alerts_changed',
      ]);
    } finally {
      off();
    }
  });

  it('issues Guardian Realtime JWT only for an active link and capped to remaining lifetime', async () => {
    const repos = useDemoStorage();
    const row = await repos.guardian.createRequest({
      alertId: 'alert-seed-01',
      senderAlias: 'Người gửi mẫu',
      guardianName: 'Người thân mẫu',
      amountVnd: 1500,
      riskSummary: 'Mẫu tổng hợp',
    });
    const mintRealtimeJwt = vi.fn(() => 'realtime-fixture');
    const expiry = Date.parse(row.expiresAt);
    const pending = await handleGuardianGet(row.shareToken, {
      repos,
      now: () => new Date(expiry - 8_400),
      mintRealtimeJwt,
    });
    expect((await pending.json()).realtimeAccessToken).toBe('realtime-fixture');
    expect(mintRealtimeJwt).toHaveBeenCalledExactlyOnceWith(row.shareToken, 8);

    const expired = await handleGuardianGet(row.shareToken, {
      repos,
      now: () => new Date(expiry),
      mintRealtimeJwt,
    });
    expect(expired.status).toBe(410);
    expect(await expired.json()).not.toHaveProperty('realtimeAccessToken');
    expect(mintRealtimeJwt).toHaveBeenCalledTimes(1);
  });

  it('persists and lists guardian quick nudges via Supabase store backed by RLS-protected migration 003', async () => {
    const rows: Array<{ share_token: string; code: string; created_at: string }> = [];
    const fakeClient = {
      from: (table: string) => {
        expect(table).toBe('guardian_nudges');
        return {
          insert: async (record: { share_token: string; code: string; created_at: string }) => {
            rows.push(record);
            return { error: null };
          },
          select: () => ({
            eq: (_col: string, token: string) => ({
              order: async () => ({
                data: rows.filter((r) => r.share_token === token),
                error: null,
              }),
            }),
          }),
        };
      },
    } as unknown as SupabaseClient;

    const store = createSupabaseNudgeStore(fakeClient);
    const sentAt = new Date('2026-11-26T12:00:00.000Z');
    const nudges = await store.add('a'.repeat(32), 'HANG_UP_CALL_ME', sentAt);
    expect(nudges).toEqual([{ code: 'HANG_UP_CALL_ME', sentAt: sentAt.toISOString() }]);

    const sql = fs.readFileSync(
      path.join(process.cwd(), 'supabase/migrations/003_guardian_nudges.sql'),
      'utf8',
    );
    expect(sql).toMatch(/CREATE TABLE IF NOT EXISTS guardian_nudges/i);
    expect(sql).toMatch(/ALTER TABLE guardian_nudges ENABLE ROW LEVEL SECURITY/i);
    expect(sql).not.toMatch(/CREATE POLICY[\s\S]*guardian_nudges[\s\S]*TO anon/i);
  });

  it('hides Ops/Developers navigation links on /guardian/* inside AppShell', () => {
    const shellSrc = fs.readFileSync(
      path.join(process.cwd(), 'src/components/shared/AppShell.tsx'),
      'utf8',
    );
    expect(shellSrc).toMatch(/if\s*\(\s*shellHiddenFor\(pathname\)\s*\)/);
  });
});
