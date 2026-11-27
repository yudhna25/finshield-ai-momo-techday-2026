import { describe, expect, it } from 'vitest';
import cases from '../../data/eval-cases.json';
import { createPatternsRepo, PATTERNS_CACHE_TTL_MS } from '@/lib/db/patterns-repo';
import { createInMemoryRepos } from '@/shared/in-memory-repos';

// T-025 / P1-2: production (Supabase) Threat KB search must rank exactly like the in-memory
// repo that `npm run eval` uses, otherwise eval numbers do not describe production.
async function supabaseRepoOverSameRows() {
  const memory = createInMemoryRepos();
  const rows = (await memory.patterns.listAll()).map((p) => ({
    id: p.id, typology: p.typology, title: p.title, pattern_text: p.patternText, source_note: p.sourceNote,
  }));
  let reads = 0;
  let clock = 0;
  const client = {
    from: () => ({ select: () => ({ order: async () => { reads++; return { data: rows, error: null }; } }) }),
  };
  const repo = createPatternsRepo(client as never, { now: () => clock });
  return { memory, repo, reads: () => reads, advance: (ms: number) => { clock += ms; } };
}

describe('Threat KB parity between Supabase and in-memory repos', () => {
  it('returns the same patterns for every eval message and for multi-word user text', async () => {
    const { memory, repo } = await supabaseRepoOverSameRows();
    const queries = [
      ...(cases as Array<{ request: { text?: string } }>).map((c) => c.request.text ?? ''),
      'Anh vừa bấm nhầm đăng ký gói hội viên 4 triệu/tháng, gọi tổng đài gấp',
      'cán bộ công an yêu cầu chuyển tiền vào tài khoản tạm giữ',
      '',
    ];
    let nonEmpty = 0;
    for (const q of queries) {
      const expected = (await memory.patterns.searchPatterns(q, 3)).map((p) => p.id);
      const actual = (await repo.searchPatterns(q, 3)).map((p) => p.id);
      expect(actual, q).toEqual(expected);
      if (q && actual.length) nonEmpty++;
    }
    // A realistic multi-word message must be able to match (the old AND-tsquery returned nothing).
    expect(nonEmpty).toBeGreaterThan(10);
  });

  it('reads the KB once per cache window', async () => {
    const { repo, reads, advance } = await supabaseRepoOverSameRows();
    await repo.searchPatterns('shipper', 3);
    await repo.searchPatterns('công an', 3);
    expect(reads()).toBe(1);
    advance(PATTERNS_CACHE_TTL_MS + 1);
    await repo.searchPatterns('vneid', 3);
    expect(reads()).toBe(2);
  });
});
