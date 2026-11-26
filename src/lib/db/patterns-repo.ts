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

export function createPatternsRepo(client: SupabaseClient): PatternsRepo {
  return {
    async searchPatterns(query: string, limit = 3): Promise<ScamPatternRecord[]> {
      const cleaned = query
        .replace(/[^\p{L}\p{N}\s]/gu, ' ')
        .trim();

      if (!cleaned) {
        const all = await this.listAll();
        return all.slice(0, limit);
      }

      // P2 #13: Primary Postgres RPC using indexed `to_tsvector('simple', title || ' ' || pattern_text)`
      //         with in-DB `pg_trgm` similarity fallback (`idx_scam_patterns_fts` + `idx_scam_patterns_trgm`).
      const { data: rpcData, error: rpcErr } = await client.rpc('search_scam_patterns_kb', {
        p_query: cleaned,
        p_limit: limit,
      });

      if (!rpcErr && Array.isArray(rpcData)) {
        return (rpcData as ScamPatternRow[]).map(mapPatternRow);
      }

      // Graceful secondary fallback if migration 002 RPC is not yet installed
      const all = await this.listAll();
      const tokens = cleaned
        .toLowerCase()
        .split(/\s+/)
        .filter((t) => t.length >= 2);
      if (tokens.length === 0) return all.slice(0, limit);

      return all
        .map((p) => {
          const hay = `${p.title} ${p.patternText}`.toLowerCase();
          const hits = tokens.reduce((acc, tok) => acc + (hay.includes(tok) ? 1 : 0), 0);
          return { p, hits };
        })
        .filter((item) => item.hits > 0)
        .sort((a, b) => b.hits - a.hits)
        .slice(0, limit)
        .map((item) => item.p);
    },

    async listAll(): Promise<ScamPatternRecord[]> {
      const { data, error } = await client
        .from('scam_patterns_kb')
        .select('id, typology, title, pattern_text, source_note')
        .order('id', { ascending: true });

      if (error) throw new Error(`Failed to list scam patterns: ${error.message}`);
      return ((data as ScamPatternRow[] | null) ?? []).map(mapPatternRow);
    },
  };
}
