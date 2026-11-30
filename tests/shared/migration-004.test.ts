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

  it('restricts the moderation and burst RPCs to service_role and keeps audit in the locked transaction', () => {
    const migration = sql();
    for (const name of ['community_moderate_with_audit', 'community_list_report_bursts']) {
      expect(migration).toMatch(new RegExp(`REVOKE EXECUTE ON FUNCTION public\\.${name}\\([^;]+FROM PUBLIC,\\s*anon,\\s*authenticated`, 'i'));
      expect(migration).toMatch(new RegExp(`GRANT EXECUTE ON FUNCTION public\\.${name}\\([^;]+TO service_role`, 'i'));
    }
    const moderation = migration.split('CREATE FUNCTION public.community_moderate_with_audit(')[1]?.split('$$;')[0] ?? '';
    expect(moderation).toMatch(/FOR UPDATE/i);
    expect(moderation).toMatch(/UPDATE public\.community_posts[\s\S]+WHERE id = p_id AND status = v_source_status/i);
    expect(moderation).toMatch(/UPDATE public\.post_comments[\s\S]+WHERE id = p_id AND status = v_source_status/i);
    expect(moderation).toMatch(/INSERT INTO public\.audit_logs[\s\S]+'HUMAN_ANALYST'[\s\S]+'COMMUNITY_'/i);
    expect(moderation).not.toMatch(/EXCEPTION\s+WHEN|COMMIT|SECURITY DEFINER/i);
    const burst = migration.split('CREATE FUNCTION public.community_list_report_bursts(')[1]?.split('$$;')[0] ?? '';
    expect(burst).toMatch(/created_at >= p_since/i);
    expect(burst).toMatch(/COUNT\(DISTINCT r\.ip_hash\)/i);
    expect(burst).toMatch(/HAVING COUNT\(\*\) >= 20 AND COUNT\(DISTINCT r\.ip_hash\) <= 3/i);
    expect(burst).toMatch(/ORDER BY[\s\S]+LIMIT/i);
  });
});
