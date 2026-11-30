import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { parseAlertsCsv, CsvValidationError } from '@/lib/db/csv-parser';
import { handlePolicyDecision } from '@/lib/db/ops-policy-service';
import { buildDynamicInvestigation } from '@/lib/db/ops-investigation-service';
import { createApiKeysRepo } from '@/lib/db/api-keys-repo';
import { createPatternsRepo } from '@/lib/db/patterns-repo';
import { createInMemoryRepos } from '@/shared/in-memory-repos';
import { computeNextFocusIndex } from '@/components/ops/useDialogA11y';

describe('Codex Independent Review — P2 #6-#14 Quality & Integrity Fixes', () => {
  it('P2 #6: persists CONTAINED status on server strictly for alerts linked to the approved policy investigation', async () => {
    const repos = createInMemoryRepos();
    const alerts = await repos.alerts.listAlerts(10);
    const patterns = await repos.patterns.listAll();
    const targetAlert = alerts[0];
    const unrelatedAlert = alerts[1];

    const inv = buildDynamicInvestigation(targetAlert, alerts, patterns);
    await repos.alerts.updateStatus(targetAlert.id, 'INVESTIGATING');
    await repos.policies.saveDraft(inv.draftPolicy);
    await repos.investigations.saveInvestigation(inv);

    const decision = await handlePolicyDecision(
      { policyId: inv.draftPolicy.id, action: 'APPROVE', analystName: 'Analyst #01' },
      { repos },
    );

    expect(decision.status).toBe(200);
    expect(decision.body.containedAlertIds).toEqual([targetAlert.id]);

    const refreshedTarget = await repos.alerts.getById(targetAlert.id);
    const refreshedOther = await repos.alerts.getById(unrelatedAlert.id);
    expect(refreshedTarget?.status).toBe('CONTAINED');
    expect(refreshedOther?.status).not.toBe('CONTAINED');
  });

  it('P2 #6 rollback: restores linked alert status if audit logging fails during APPROVE', async () => {
    const repos = createInMemoryRepos();
    const alerts = await repos.alerts.listAlerts(10);
    const patterns = await repos.patterns.listAll();
    const targetAlert = alerts[0];

    const inv = buildDynamicInvestigation(targetAlert, alerts, patterns);
    await repos.alerts.updateStatus(targetAlert.id, 'INVESTIGATING');
    await repos.policies.saveDraft(inv.draftPolicy);
    await repos.investigations.saveInvestigation(inv);

    const failingRepos = {
      ...repos,
      audit: {
        ...repos.audit,
        async append() {
          throw new Error('audit db error');
        },
      },
    };

    const res = await handlePolicyDecision(
      { policyId: inv.draftPolicy.id, action: 'APPROVE', analystName: 'Analyst #01' },
      { repos: failingRepos },
    );
    expect(res.status).toBe(500);
    expect((await repos.alerts.getById(targetAlert.id))?.status).toBe('INVESTIGATING');
  });

  it('P2 #7: marks local correlator honestly as fallback/simulated without fabricating 0% eval impact or LLM cost', async () => {
    const repos = createInMemoryRepos();
    const alerts = await repos.alerts.listAlerts(10);
    const patterns = await repos.patterns.listAll();
    const inv = buildDynamicInvestigation(alerts[0], alerts, patterns);

    expect(inv.telemetry.fallbackUsed).toBe(true);
    expect(inv.telemetry.estimatedCostVnd).toBe(0);
    expect(inv.telemetry.modelUsed).not.toMatch(/^deepseek-flash/i);
    expect(inv.draftPolicy.estimatedImpact).toBeUndefined();
  });

  it('P2 #8: rejects unclosed CSV quotes and malformed amount/numeric cells with row-specific CsvValidationError while accepting VNĐ suffix', () => {
    // Valid VNĐ suffix parses cleanly
    const valid = parseAlertsCsv('noi_dung,so_tien\n"Giả danh Shipper",15.000.000 VNĐ\n');
    expect(valid[0].amountVnd).toBe(15_000_000);

    // Unclosed quote must throw instead of silently merging rows
    const unclosedQuote = 'noi_dung,so_tien\n"Dòng thiếu ngoặc,100000\n"Dòng 2",200000\n';
    expect(() => parseAlertsCsv(unclosedQuote)).toThrow(CsvValidationError);

    // Malformed amount must throw instead of silently dropping to undefined
    const badAmount = 'noi_dung,so_tien\n"Giả danh công an",muoi-trieu\n';
    expect(() => parseAlertsCsv(badAmount)).toThrow(CsvValidationError);

    // Malformed account_age_days must throw
    const badAge = 'noi_dung,tuoi_tai_khoan\n"Giả danh công an",-12\n';
    expect(() => parseAlertsCsv(badAge)).toThrow(CsvValidationError);
  });

  it('P2 #9: increments sandbox API key usage atomically via Postgres RPC increment_api_key_usage', async () => {
    const rpcCalls: Array<{ fn: string; params: Record<string, unknown> }> = [];
    const fakeSupabase = {
      async rpc(fn: string, params: Record<string, unknown>) {
        rpcCalls.push({ fn, params });
        return { data: true, error: null };
      },
    };

    const repo = createApiKeysRepo(fakeSupabase as never);
    const ok = await repo.verifyAndIncrement('fs_live_demo_momo2026_finshield');
    expect(ok).toBe(true);
    expect(rpcCalls).toEqual([
      {
        fn: 'increment_api_key_usage',
        params: { p_api_key: 'fs_live_demo_momo2026_finshield' },
      },
    ]);
  });

  it('P2 #10 & #13 & #14: verifies VerifyBuild switch in packager, FTS+trgm RPC in patterns repo + SQL 002, and README disclosures', async () => {
    // T-025 supersedes P2 #13: the 20-row KB is ranked in TypeScript exactly like the in-memory
    // repo used by the eval, because the RPC's AND-tsquery missed real multi-word messages.
    const tables: string[] = [];
    const fakeSupabase = {
      from(table: string) {
        tables.push(table);
        return {
          select: () => ({
            order: async () => ({
              data: [
                {
                  id: 'pat-01',
                  typology: 'URGENCY_IMPERSONATION',
                  title: 'Combo Shipper',
                  pattern_text: 'shipper 4 triệu',
                  source_note: 'Synthetic',
                },
              ],
              error: null,
            }),
          }),
        };
      },
      async rpc() {
        throw new Error('search_scam_patterns_kb RPC must not be called');
      },
    };
    const patternsRepo = createPatternsRepo(fakeSupabase as never);
    const hits = await patternsRepo.searchPatterns('anh shipper vừa gọi đòi 4 triệu', 3);
    expect(hits).toHaveLength(1);
    expect(tables).toEqual(['scam_patterns_kb']);

    // SQL 002 defines increment_api_key_usage, search_scam_patterns_kb (title || pattern_text + pg_trgm), and CONTAINED update
    const sql002 = fs.readFileSync(
      path.join(process.cwd(), 'supabase/migrations/002_ops_security_and_tx.sql'),
      'utf8',
    );
    expect(sql002).toMatch(/CREATE OR REPLACE FUNCTION increment_api_key_usage/i);
    expect(sql002).toMatch(/CREATE OR REPLACE FUNCTION search_scam_patterns_kb/i);
    expect(sql002).toMatch(
      /to_tsvector\('simple',\s*(?:[a-z]+\.)?title\s*\|\|\s*' '\s*\|\|\s*(?:[a-z]+\.)?pattern_text\)/i,
    );
    expect(sql002).toMatch(/similarity\(/i);
    expect(sql002).toMatch(/status\s*=\s*'CONTAINED'/i);

    // P2 #10: VerifyBuild flag exists in package-submission.ps1
    const pkgScript = fs.readFileSync(
      path.join(process.cwd(), 'scripts/package-submission.ps1'),
      'utf8',
    );
    expect(pkgScript).toMatch(/\[switch\]\$VerifyBuild/i);
    expect(pkgScript).toMatch(/npm.*run build/i);

    // P2 #14: README discloses @vitejs/plugin-react, Gemini Pro reviewer, CSV sample & SIMULATED_DRILL
    const readme = fs.readFileSync(path.join(process.cwd(), 'README.md'), 'utf8');
    expect(readme).toContain('@vitejs/plugin-react');
    expect(readme).toMatch(/Gemini Pro/i);
    expect(readme).toContain('SIMULATED_DRILL');
  });

  it('P2 #12: focus trap helper wraps Tab and Shift+Tab cleanly across dialog focusable controls', () => {
    expect(computeNextFocusIndex(2, 3, false)).toBe(0);
    expect(computeNextFocusIndex(0, 3, true)).toBe(2);
    expect(computeNextFocusIndex(1, 3, false)).toBe(2);
    expect(computeNextFocusIndex(-1, 3, false)).toBe(0);
    expect(computeNextFocusIndex(0, 0, false)).toBe(-1);
  });

  it('P2 #11: AppShell and BottomNav fit 390px mobile viewports without horizontal overflow', () => {
    const shellSrc = fs.readFileSync(
      path.join(process.cwd(), 'src/components/shared/AppShell.tsx'),
      'utf8',
    );
    const bottomNavSrc = fs.readFileSync(
      path.join(process.cwd(), 'src/components/shared/BottomNav.tsx'),
      'utf8',
    );
    // Thanh trên 1 hàng: 48px · logo co giãn · 48px — không thể tràn ngang ở 390px.
    expect(shellSrc).toContain('grid-cols-[48px_1fr_48px]');
    expect(shellSrc).not.toContain('xs:inline');
    expect(bottomNavSrc).not.toContain('xs:inline');
    expect(bottomNavSrc).toContain('aria-label={tab.label}');
  });
});
