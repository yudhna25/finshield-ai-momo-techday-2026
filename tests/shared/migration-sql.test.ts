import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

describe('Supabase 001_init.sql Security & Schema Check (Review Focus #4)', () => {
  const sqlPath = join(process.cwd(), 'supabase/migrations/001_init.sql');

  it('creates pg_trgm extension and all 8 required tables', () => {
    const sql = readFileSync(sqlPath, 'utf8');
    expect(sql).toMatch(/CREATE EXTENSION IF NOT EXISTS pg_trgm/i);
    for (const tbl of [
      'scam_alerts',
      'guardian_requests',
      'investigation_cases',
      'policy_rules',
      'scam_patterns_kb',
      'api_keys_demo',
      'eval_runs',
      'audit_logs',
    ]) {
      expect(sql).toMatch(new RegExp(`CREATE TABLE IF NOT EXISTS ${tbl}`, 'i'));
    }
  });

  it('locks down guardian_requests and api_keys_demo from anon SELECT and excludes guardian_requests from postgres_changes', () => {
    const sql = readFileSync(sqlPath, 'utf8');
    expect(sql).toMatch(/ALTER TABLE guardian_requests ENABLE ROW LEVEL SECURITY/i);
    expect(sql).toMatch(/ALTER TABLE api_keys_demo ENABLE ROW LEVEL SECURITY/i);
    expect(sql).not.toMatch(/CREATE POLICY.*ON guardian_requests.*FOR SELECT.*TO anon/is);
    expect(sql).not.toMatch(/CREATE POLICY.*ON api_keys_demo.*FOR SELECT.*TO anon/is);
    expect(sql).not.toMatch(/ADD TABLE[^;]*guardian_requests/i);
  });

  it('enables Realtime publication on scam_alerts and policy_rules and seeds 4 protected baseline rules', () => {
    const sql = readFileSync(sqlPath, 'utf8');
    expect(sql).toMatch(/ALTER PUBLICATION supabase_realtime ADD TABLE scam_alerts,\s*policy_rules/i);
    const baselineInserts = sql.match(/'BASE-[A-Z]+-0[1-4]'/g) ?? [];
    expect(baselineInserts).toHaveLength(4);
    expect(sql).toMatch(/is_protected\s+BOOLEAN\s+NOT NULL\s+DEFAULT FALSE/i);
  });

  it('enforces unique verdict_id on scam_alerts and unique share_token on guardian_requests', () => {
    const sql = readFileSync(sqlPath, 'utf8');
    expect(sql).toMatch(/verdict_id\s+TEXT\s+NOT NULL\s+UNIQUE/i);
    expect(sql).toMatch(/share_token\s+TEXT\s+NOT NULL\s+UNIQUE/i);
  });
});
