import { createClient } from '@supabase/supabase-js';
import { describe, expect, it } from 'vitest';
import { createCommunityRepo } from '@/lib/db/community-repo';
import { DuplicateReportError } from '@/shared/db-interfaces';
import { createInMemoryRepos } from '@/shared/in-memory-repos';

type Row = Record<string, string | number | boolean | string[] | null>;

function supabaseRepoWithFakeTransport() {
  const tables: Record<string, Row[]> = { community_posts: [], post_comments: [], post_summaries: [], post_reports: [] };
  let id = 0;
  const timestamp = () => new Date(Date.UTC(2026, 10, 28, 0, 0, id++)).toISOString();
  const json = (data: unknown, status = 200) => Response.json(data, { status });

  const fetch: typeof globalThis.fetch = async (input, init) => {
    const url = new URL(String(input));
    const table = url.pathname.split('/').at(-1)!;
    const params = url.searchParams;
    const payload = JSON.parse(String(init?.body ?? '{}'));
    const post = (postId: string) => tables.community_posts.find((row) => row.id === postId)!;

    if (table === 'community_add_report') {
      const { p_post_id, p_device_hash, p_ip_hash, p_kind } = payload;
      if (tables.post_reports.some((row) => row.post_id === p_post_id && row.device_hash === p_device_hash)) {
        return json({ code: '23505', message: 'unique report' }, 409);
      }
      tables.post_reports.push({
        post_id: p_post_id, device_hash: p_device_hash, ip_hash: p_ip_hash, kind: p_kind, created_at: timestamp(),
      });
      const parent = post(p_post_id);
      parent.report_count = Number(parent.report_count) + 1;
      return json(parent);
    }

    let rows = tables[table];
    if (!rows) throw new Error(`Unexpected database resource: ${table}`);
    if (init?.method === 'POST') {
      if (table === 'post_summaries') {
        tables[table] = [...rows.filter((row) => row.post_id !== payload.post_id), payload];
        return new Response(null, { status: 201 });
      }
      const row = {
        id: String(id), created_at: timestamp(), ...payload,
        ...(table === 'community_posts' ? { is_seed: false, report_count: 0, comment_count: 0 } : {}),
      };
      rows.push(row);
      if (table === 'post_comments' && row.status === 'VISIBLE') {
        const parent = post(row.post_id);
        parent.comment_count = Number(parent.comment_count) + 1;
      }
      return json(row, 201);
    }

    for (const [key, value] of params) {
      if (value.startsWith('eq.')) {
        rows = rows.filter((row) => String(key === 'community_posts.cluster_key'
          ? post(String(row.post_id)).cluster_key : row[key]) === value.slice(3));
      } else if (value.startsWith('gte.')) {
        rows = rows.filter((row) => Date.parse(String(row[key])) >= Date.parse(value.slice(4)));
      } else if (value.startsWith('in.(')) {
        rows = rows.filter((row) => value.slice(4, -1).split(',').includes(String(row[key])));
      }
    }
    if (init?.method === 'HEAD') {
      return new Response(null, { headers: { 'Content-Range': `*/${rows.length}` } });
    }
    if (init?.method === 'PATCH') {
      for (const row of rows) {
        if (table === 'post_comments') {
          const parent = post(String(row.post_id));
          const delta = Number(payload.status === 'VISIBLE') - Number(row.status === 'VISIBLE');
          parent.comment_count = Number(parent.comment_count) + delta;
        }
        Object.assign(row, payload);
      }
    }
    const order = params.get('order')?.split(',') ?? [];
    rows = [...rows].sort((a, b) => {
      for (const ordering of order) {
        const [column, direction] = ordering.split('.');
        const left = a[column];
        const right = b[column];
        const comparison = typeof left === 'number' ? left - Number(right) : String(left).localeCompare(String(right));
        if (comparison !== 0) return direction === 'desc' ? -comparison : comparison;
      }
      return 0;
    }).slice(0, Number(params.get('limit') ?? rows.length));
    const single = new Headers(init?.headers).get('accept') === 'application/vnd.pgrst.object+json';
    return json(single ? rows[0] ?? null : rows);
  };

  return createCommunityRepo(createClient('https://db.example', 'synthetic-test-key', {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch },
  }));
}

describe.each([
  ['in-memory', () => createInMemoryRepos().community],
  ['Supabase', supabaseRepoWithFakeTransport],
] as const)('CommunityRepo parity (%s)', (_name, makeRepo) => {
  const since = '2000-01-01T00:00:00.000Z';
  const input = {
    title: 'Tin lạ', body: 'Một lời kêu gọi giả.', typology: 'CHARITY_SCAM' as const,
    clusterKey: 'quyen-gop.test.example', domainNormalized: 'quyen-gop.test.example',
    maskedAccount: '***0000', aiFlags: ['flag'], authorDeviceHash: 'author-a', sourceVerdictId: 'vrd-test',
  };

  it('round-trips posts and excludes rejected and hidden posts from candidates', async () => {
    const repo = makeRepo();
    const pending = await repo.createPost({ ...input, status: 'PENDING_REVIEW' });
    const unverified = await repo.createPost({ ...input, status: 'UNVERIFIED' });
    const hidden = await repo.createPost({ ...input, status: 'HIDDEN' });
    expect(await repo.getPost(pending.id)).toEqual(pending);
    expect(pending).toMatchObject(input);
    expect(pending.isSeed).toBe(false);
    expect((await repo.listForReview(1))[0].id).toBe(pending.id);
    const rejected = await repo.setPostStatus(unverified.id, 'REJECTED', 'NO_EVIDENCE');
    expect(rejected).toMatchObject({ status: 'REJECTED', rejectReason: 'NO_EVIDENCE', reviewedAt: expect.any(String) });
    const candidates = (await repo.listCandidates(since, 100)).map((post) => post.id);
    expect(candidates).toContain(pending.id);
    expect(candidates).not.toContain(unverified.id);
    expect(candidates).not.toContain(hidden.id);
    expect(await repo.listCandidates('2100-01-01T00:00:00.000Z', 100)).toEqual([]);
  });

  it('counts real reports by cluster and rejects a duplicate with no counter drift', async () => {
    const repo = makeRepo();
    const a = await repo.createPost({ ...input, status: 'UNVERIFIED' });
    const b = await repo.createPost({ ...input, status: 'UNVERIFIED' });
    const replies = await Promise.allSettled([
      repo.addReport(a.id, 'dev-a', 'ip-a', 'AGREE'),
      repo.addReport(a.id, 'dev-a', 'ip-b', 'SAME_CALL'),
    ]);
    expect(replies.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    expect(replies.find((result) => result.status === 'rejected')).toMatchObject({ reason: expect.any(DuplicateReportError) });
    await repo.addReport(a.id, 'dev-b', 'ip-a', 'ALMOST_LOST');
    await repo.addReport(b.id, 'dev-a', 'ip-b', 'LOST_MONEY');
    expect((await repo.getPost(a.id))?.reportCount).toBe(2);
    expect(await repo.countReportsByCluster(input.clusterKey)).toBe(3);
    expect(await repo.recentReportIpHashes(b.id, since)).toEqual(['ip-b']);
  });

  it('keeps pending comments private and updates counts only when visibility changes', async () => {
    const repo = makeRepo();
    const post = await repo.createPost({ ...input, status: 'UNVERIFIED' });
    const pending = await repo.addComment({ postId: post.id, deviceHash: 'dev-a', body: 'Mình cũng gặp.', status: 'PENDING_REVIEW' });
    const visible = await repo.addComment({ postId: post.id, deviceHash: 'dev-b', quickReply: 'THANKS', status: 'VISIBLE' });
    expect(await repo.listComments(post.id, 'dev-a')).toContainEqual(pending);
    expect(await repo.listComments(post.id, 'dev-b')).toEqual([visible]);
    expect(await repo.listComments(post.id)).toEqual([visible]);
    expect((await repo.getPost(post.id))?.commentCount).toBe(1);
    await repo.setCommentStatus(pending.id, 'VISIBLE');
    await repo.setCommentStatus(pending.id, 'VISIBLE');
    expect((await repo.getPost(post.id))?.commentCount).toBe(2);
    await repo.setCommentStatus(pending.id, 'HIDDEN');
    expect(await repo.listComments(post.id, 'dev-a')).toEqual([visible]);
    expect((await repo.getPost(post.id))?.commentCount).toBe(1);
    expect((await repo.getPost(post.id))?.reportCount).toBe(0);
  });

  it('upserts a summary for the same post', async () => {
    const repo = makeRepo();
    const post = await repo.createPost({ ...input, status: 'VERIFIED' });
    const first = { postId: post.id, commentCountAt: 5, summary: 'Cùng nhận tin nhắn.', createdAt: since };
    const second = { ...first, commentCountAt: 10, summary: 'Cùng nhận tin nhắn và cuộc gọi.' };
    expect(await repo.getSummary(post.id)).toBeNull();
    await repo.saveSummary(first);
    await repo.saveSummary(second);
    expect(await repo.getSummary(post.id)).toEqual(second);
  });
});
