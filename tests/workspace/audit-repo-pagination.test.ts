import { createClient } from '@supabase/supabase-js';
import { expect, it, vi } from 'vitest';
import { createAuditLogRepo } from '@/lib/db/audit-repo';

const verdictId = '00000000-0000-4000-8000-000000000001';

it('reads 2,000 ordered Supabase audit rows across the page limit and resolves equal timestamps by ID', async () => {
  const timestamp = '2026-11-27T07:00:00+00:00';
  const rows = Array.from({ length: 2001 }, (_, i) => ({
    id: `aud-${(2000 - i).toString(16).padStart(8, '0')}`, actor: 'CONSUMER', action: 'CONSUMER_DECISION',
    target_id: verdictId, metadata_json: { decision: 'STOPPED' }, created_at: timestamp,
  }));
  const fetch = vi.fn(async (input: string | URL | Request) => {
    const query = new URL(String(input)).searchParams;
    const start = query.has('or') ? 1000 : 0;
    const size = Math.min(Number(query.get('limit')), 1000);
    return Response.json(rows.slice(start, start + size));
  });
  const client = createClient('https://audit.example.invalid', 'test-service-key', {
    global: { fetch }, auth: { autoRefreshToken: false, persistSession: false },
  });

  const entries = await createAuditLogRepo(client).listRecent(2000);

  expect(entries.map(entry => entry.id)).toEqual(rows.slice(0, 2000).map(row => row.id));
  expect(fetch).toHaveBeenCalledTimes(2);
  const queries = fetch.mock.calls.map(([url]) => new URL(String(url)).searchParams);
  expect(queries.map(query => query.get('order'))).toEqual(['created_at.desc,id.desc', 'created_at.desc,id.desc']);
  expect(queries[1].get('or')).toContain(`and(created_at.eq.${timestamp},id.lt."${rows[999].id}")`);
  expect(entries[0]).toMatchObject({ targetId: verdictId, metadata: { decision: 'STOPPED' }, createdAt: timestamp });
});
