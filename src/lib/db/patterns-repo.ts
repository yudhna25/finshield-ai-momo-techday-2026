import type { SupabaseClient } from '@supabase/supabase-js';
import type { PatternsRepo } from '@/shared/db-interfaces';
import type { ScamPatternRecord } from '@/shared/types';

interface ScamPatternRow {
  id: string;
  typology: ScamPatternRecord['typology'];
  title: string;
  pattern_text: string;
  source_note: string;
}

function mapPatternRow(row: ScamPatternRow): ScamPatternRecord {
  return {
    id: row.id,
    typology: row.typology,
    title: row.title,
    patternText: row.pattern_text,
    sourceNote: row.source_note,
  };
}

/** The KB has ~20 rows and changes only via migrations; a short cache saves a round trip per analysis. */
export const PATTERNS_CACHE_TTL_MS = 5 * 60_000;

/**
 * Token-overlap ranking — identical to `createInMemoryRepos().patterns.searchPatterns`
 * (src/shared/in-memory-repos.ts), which the eval benchmark uses.
 *
 * T-025 / P1-2: the previous `search_scam_patterns_kb` RPC used `websearch_to_tsquery`, which ANDs
 * every word of a user message, so real messages almost never matched in production while the
 * in-memory eval matched on any shared token. Ranking the small KB here keeps production and
 * eval behaviour the same. The RPC stays in migration 002 (unused) because migrations are additive.
 */
export function rankPatterns(patterns: ScamPatternRecord[], query: string, limit: number): ScamPatternRecord[] {
  const tokens = query
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length >= 2);
  if (tokens.length === 0) return patterns.slice(0, limit);
  return patterns
    .map((p) => {
      const hay = `${p.title} ${p.patternText}`.toLowerCase();
      const hits = tokens.reduce((acc, tok) => acc + (hay.includes(tok) ? 1 : 0), 0);
      return { p, hits };
    })
    .filter((x) => x.hits > 0)
    .sort((a, b) => b.hits - a.hits)
    .slice(0, limit)
    .map((x) => x.p);
}

export function createPatternsRepo(
  client: SupabaseClient,
  options: { now?: () => number } = {},
): PatternsRepo {
  const now = options.now ?? Date.now;
  let cache: { at: number; rows: ScamPatternRecord[] } | null = null;

  async function loadAll(): Promise<ScamPatternRecord[]> {
    const { data, error } = await client
      .from('scam_patterns_kb')
      .select('id, typology, title, pattern_text, source_note')
      .order('id', { ascending: true });

    if (error) throw new Error(`Failed to list scam patterns: ${error.message}`);
    return ((data as ScamPatternRow[] | null) ?? []).map(mapPatternRow);
  }

  return {
    async searchPatterns(query: string, limit = 3): Promise<ScamPatternRecord[]> {
      return rankPatterns(await this.listAll(), query, limit);
    },

    async listAll(): Promise<ScamPatternRecord[]> {
      if (cache && now() - cache.at < PATTERNS_CACHE_TTL_MS) return [...cache.rows];
      const rows = await loadAll();
      cache = { at: now(), rows };
      return [...rows];
    },
  };
}
