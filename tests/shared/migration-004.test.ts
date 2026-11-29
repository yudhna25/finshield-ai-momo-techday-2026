import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const sql = () => readFileSync('supabase/migrations/004_community.sql', 'utf8');
const tables = ['community_posts', 'post_reports', 'post_comments', 'post_summaries'];

describe('community migration 004', () => {
  it('defines a stable single-statement public parent and latest-50 summary snapshot with service-only execute', () => {
    const fn = sql().match(/CREATE FUNCTION public\.community_public_summary_snapshot\(p_post_id UUID\)([\s\S]*?)\$\$;/i)?.[1];
    expect(fn).toBeDefined();
    expect(fn).toMatch(/RETURNS JSONB/i);
    expect(fn).toMatch(/LANGUAGE sql\s+STABLE/i);
    expect(fn).toMatch(/status IN \('UNVERIFIED', 'VERIFIED'\)/);
    expect(fn).toMatch(/status = 'VISIBLE'/);
    expect(fn).toMatch(/LIMIT 50/);
    expect(fn).toMatch(/ORDER BY c\.created_at DESC, c\.id DESC/);
    expect(fn).not.toMatch(/FOR UPDATE|\bINSERT\b|\bUPDATE\b/i);
    expect(sql()).toMatch(/REVOKE EXECUTE ON FUNCTION public\.community_public_summary_snapshot\(UUID\) FROM PUBLIC, anon, authenticated/);
  });
  it('creates four RLS-protected tables without browser access', () => {
    const migration = sql();
    for (const table of tables) {
      expect(migration).toMatch(new RegExp(`CREATE TABLE (?:IF NOT EXISTS )?(?:public\\.)?${table}\\s*\\(`, 'i'));
      expect(migration).toMatch(new RegExp(`ALTER TABLE (?:public\\.)?${table} ENABLE ROW LEVEL SECURITY`, 'i'));
    }
    expect(migration).not.toMatch(/CREATE\s+POLICY\b/i);
    expect(migration).not.toMatch(/GRANT\b[^;]*\bTO\b[^;]*\b(?:anon|authenticated|PUBLIC)\b/i);
    expect(migration).toMatch(/REVOKE\s+EXECUTE\b[^;]*\bFROM\s+PUBLIC,\s*anon,\s*authenticated/i);
  });

  it('enforces report uniqueness and post status and is additive and seed-free', () => {
    const migration = sql();
    expect(migration).toMatch(/UNIQUE\s*\(\s*post_id\s*,\s*device_hash\s*\)/i);
    expect(migration).toMatch(/CHECK\s*\(status IN\s*\('PENDING_REVIEW',\s*'UNVERIFIED',\s*'VERIFIED',\s*'REJECTED',\s*'HIDDEN'\)\)/i);
    expect(migration).not.toMatch(/ALTER TABLE (?:public\.)?scam_alerts|\bDROP\b/i);
    expect(migration).not.toMatch(/INSERT INTO\s+(?:public\.)?community_posts/i);
  });
});
