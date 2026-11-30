import { createClient } from '@supabase/supabase-js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createCommunityRepo } from '@/lib/db/community-repo';
import { CommentRateLimitError, DuplicateReportError, PostNotPublicError } from '@/shared/db-interfaces';
import { createInMemoryRepos } from '@/shared/in-memory-repos';

type Row = Record<string, string | number | boolean | string[] | null>;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const UUID_COLUMNS: Record<string, Set<string>> = {
  community_posts: new Set(['id']),
  post_reports: new Set(['post_id']),
  post_comments: new Set(['id', 'post_id']),
  post_summaries: new Set(['post_id']),
};

function splitTopLevelCommas(expr: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let inQuotes = false;
  let escaped = false;
  let start = 0;
  for (let i = 0; i < expr.length; i += 1) {
    const ch = expr[i];
    if (inQuotes) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inQuotes = false;
      }
      continue;
    }
    if (ch === '"') inQuotes = true;
    else if (ch === '(') depth += 1;
    else if (ch === ')') depth -= 1;
    else if (ch === ',' && depth === 0) {
      parts.push(expr.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(expr.slice(start));
  return parts.map((part) => part.trim()).filter(Boolean);
}

function unquotePostgrestValue(raw: string): string {
  if (raw.startsWith('"') && raw.endsWith('"') && raw.length >= 2) {
    return raw.slice(1, -1).replace(/\\(["\\])/g, '$1');
  }
  return raw;
}

function matchesPostgrestExpr(row: Row, expr: string): boolean {
  const trimmed = expr.trim();
  if (trimmed.startsWith('and(') && trimmed.endsWith(')')) {
    return splitTopLevelCommas(trimmed.slice(4, -1)).every((part) => matchesPostgrestExpr(row, part));
  }
  if (trimmed.startsWith('or(') && trimmed.endsWith(')')) {
    return splitTopLevelCommas(trimmed.slice(3, -1)).some((part) => matchesPostgrestExpr(row, part));
  }
  const firstDot = trimmed.indexOf('.');
  const secondDot = trimmed.indexOf('.', firstDot + 1);
  if (firstDot <= 0 || secondDot <= firstDot + 1) {
    throw new Error(`Unsupported PostgREST filter expression: ${trimmed}`);
  }
  const column = trimmed.slice(0, firstDot);
  const operator = trimmed.slice(firstDot + 1, secondDot);
  const value = unquotePostgrestValue(trimmed.slice(secondDot + 1));
  if (operator === 'eq') return String(row[column]) === value;
  if (operator === 'gt') return String(row[column]) > value;
  throw new Error(`Unsupported PostgREST filter operator: ${operator}`);
}

interface FakeTransportOptions {
  maxRows?: number;
  omitContentRange?: boolean;
  failCommentSubmit?: boolean;
  failModerationAudit?: boolean;
  onAfterSelect?: (info: { table: string; method: string; url: URL; tables: Record<string, Row[]> }) => void;
}

function createFakeSupabaseHarness(options: FakeTransportOptions = {}) {
  const maxRows = options.maxRows ?? 1000;
  const tables: Record<string, Row[]> = { community_posts: [], post_comments: [], post_summaries: [], post_reports: [], audit_logs: [] };
  const requests: { method: string; table: string; url: URL; payload: Record<string, unknown> }[] = [];
  let id = 0;
  const nextUuid = () => `00000000-0000-4000-8000-${String(++id).padStart(12, '0')}`;
  const timestamp = () => new Date(Date.UTC(2026, 10, 28, 0, 0, ++id)).toISOString();
  const json = (data: unknown, status = 200, headers?: HeadersInit) => Response.json(data, { status, headers });
  const invalidUuid = (value: string) => json({
    code: '22P02',
    message: `invalid input syntax for type uuid: "${value}"`,
  }, 400);

  const fetch: typeof globalThis.fetch = async (input, init) => {
    const url = new URL(String(input));
    const table = url.pathname.split('/').at(-1)!;
    const method = init?.method ?? 'GET';
    const params = url.searchParams;
    const headers = new Headers(init?.headers);
    const payload = JSON.parse(String(init?.body ?? '{}'));
    const post = (postId: string) => tables.community_posts.find((row) => row.id === postId)!;
    requests.push({ method, table, url, payload });

    const isPublicPost = (row: Row | undefined) => row?.status === 'UNVERIFIED' || row?.status === 'VERIFIED';

    // Fake RPC responses model the database contract, not PostgreSQL's locking engine.
    // Lock/predicate/audit structure and ACLs are separately checked in migration-004.test.
    if (table === 'community_moderate_with_audit') {
      const { p_id, p_target, p_action, p_reason } = payload;
      if ((p_action === 'REJECT' && !p_reason) || (p_target === 'comment' && p_action === 'VERIFY')) {
        return json({ code: '22023', message: 'Invalid community moderation action.' }, 400);
      }
      const row = tables[p_target === 'post' ? 'community_posts' : 'post_comments'].find((item) => item.id === p_id);
      if (!row) return json({ outcome: 'not_found' });
      const allowed = p_action === 'APPROVE' ? row.status === 'PENDING_REVIEW'
        : p_action === 'VERIFY' ? ['PENDING_REVIEW', 'UNVERIFIED'].includes(String(row.status))
        : ['PENDING_REVIEW', 'UNVERIFIED', 'VERIFIED', 'VISIBLE'].includes(String(row.status));
      if (!allowed) return json({ outcome: 'conflict' });
      if (options.failModerationAudit) return json({ code: '23514', message: 'synthetic audit insert failure' }, 400);
      const before = row.status;
      const status = p_target === 'post'
        ? ({ APPROVE: 'UNVERIFIED', VERIFY: 'VERIFIED', REJECT: 'REJECTED', HIDE: 'HIDDEN' } as Record<string, string>)[p_action]
        : p_action === 'APPROVE' ? 'VISIBLE' : 'HIDDEN';
      Object.assign(row, p_target === 'post'
        ? { status, reject_reason: p_action === 'REJECT' ? p_reason : null, reviewed_at: timestamp() }
        : { status });
      if (p_target === 'comment') {
        const parent = post(String(row.post_id));
        parent.comment_count = Number(parent.comment_count) + Number(status === 'VISIBLE') - Number(before === 'VISIBLE');
        if (before === 'VISIBLE' && status !== 'VISIBLE') {
          tables.post_summaries = tables.post_summaries.filter((summary) => summary.post_id !== row.post_id);
        }
      }
      tables.audit_logs.push({ actor: 'HUMAN_ANALYST', action: `COMMUNITY_${p_action}`, target_id: p_id });
      return json({ outcome: 'updated', content: row });
    }

    if (table === 'community_list_report_bursts') {
      const rows = tables.community_posts.filter(isPublicPost).map((row) => {
        const recent = tables.post_reports.filter((report) => report.post_id === row.id
          && Date.parse(String(report.created_at)) >= Date.parse(payload.p_since));
        return { post: row, reports: recent.length, distinct_ips: new Set(recent.map((report) => report.ip_hash)).size };
      }).filter((row) => row.reports >= 20 && row.distinct_ips <= 3)
        .sort((a, b) => b.reports - a.reports || String(b.post.created_at).localeCompare(String(a.post.created_at))
          || String(a.post.id).localeCompare(String(b.post.id)))
        .slice(0, Math.max(0, Math.min(payload.p_limit, 100)));
      return json(rows);
    }

    if (table === 'community_public_summary_snapshot') {
      const parent = post(payload.p_post_id);
      if (!isPublicPost(parent)) return json(null);
      const visible = tables.post_comments.filter((row) => row.post_id === payload.p_post_id && row.status === 'VISIBLE');
      const comments = visible.toSorted((a, b) => String(b.created_at).localeCompare(String(a.created_at))
        || String(b.id).localeCompare(String(a.id))).slice(0, 50).reverse();
      return json({ visible_count: visible.length, comments });
    }

    if (table === 'community_add_report') {
      const { p_post_id, p_device_hash, p_ip_hash, p_kind } = payload;
      if (!UUID_RE.test(String(p_post_id))) return invalidUuid(String(p_post_id));
      const parent = post(p_post_id);
      if (!isPublicPost(parent)) return json({ code: 'P0002', message: 'Community post is not open for interaction.' }, 400);
      if (p_kind === 'THANKS') return json(parent);
      if (tables.post_reports.some((row) => row.post_id === p_post_id && row.device_hash === p_device_hash)) {
        return json({ code: '23505', message: 'unique report' }, 409);
      }
      tables.post_reports.push({
        post_id: p_post_id, device_hash: p_device_hash, ip_hash: p_ip_hash, kind: p_kind, created_at: timestamp(),
      });
      parent.report_count = Number(parent.report_count) + 1;
      return json(parent);
    }

    if (table === 'community_submit_comment') {
      const {
        p_post_id, p_device_hash, p_body, p_quick_reply_code, p_status, p_ip_hash, p_now, p_hourly_limit,
      } = payload;
      if (!UUID_RE.test(String(p_post_id))) return invalidUuid(String(p_post_id));
      const parent = post(p_post_id);
      if (!isPublicPost(parent)) return json({ code: 'P0002', message: 'Community post is not open for interaction.' }, 400);
      const nowIso = p_now ? String(p_now) : timestamp();
      const nowMs = Date.parse(nowIso);
      if (p_hourly_limit !== null && p_hourly_limit !== undefined) {
        const cutoffMs = nowMs - 3_600_000;
        const recent = tables.post_comments.filter((row) => row.device_hash === p_device_hash
          && Date.parse(String(row.created_at)) > cutoffMs);
        if (recent.length >= Number(p_hourly_limit)) {
          const oldestMs = Math.min(...recent.map((row) => Date.parse(String(row.created_at))));
          const retryAfter = Math.max(1, Math.ceil((oldestMs + 3_600_000 - nowMs) / 1000));
          return json({ code: 'P0001', message: 'COMMENT_RATE_LIMIT', details: String(retryAfter) }, 400);
        }
      }
      if (options.failCommentSubmit) {
        return json({ code: '23514', message: 'synthetic comment constraint failure' }, 400);
      }
      const commentRow: Row = {
        id: nextUuid(),
        post_id: p_post_id,
        device_hash: p_device_hash,
        body: p_body ?? null,
        quick_reply_code: p_quick_reply_code ?? null,
        status: p_status,
        created_at: nowIso,
      };
      tables.post_comments.push(commentRow);
      if (commentRow.status === 'VISIBLE') {
        parent.comment_count = Number(parent.comment_count) + 1;
      }
      if (['SAME_CALL', 'SAME_MESSAGE', 'ALMOST_LOST', 'LOST_MONEY'].includes(String(p_quick_reply_code))) {
        const dup = tables.post_reports.some((row) => row.post_id === p_post_id && row.device_hash === p_device_hash);
        if (!dup) {
          tables.post_reports.push({
            post_id: p_post_id, device_hash: p_device_hash, ip_hash: p_ip_hash ?? '',
            kind: p_quick_reply_code, created_at: nowIso,
          });
          parent.report_count = Number(parent.report_count) + 1;
        }
      }
      return json(commentRow);
    }

    let rows = tables[table];
    if (!rows) throw new Error(`Unexpected database resource: ${table}`);
    if (method === 'POST') {
      if (table === 'post_summaries') {
        if (!UUID_RE.test(String(payload.post_id))) return invalidUuid(String(payload.post_id));
        tables[table] = [...rows.filter((row) => row.post_id !== payload.post_id), payload];
        return new Response(null, { status: 201 });
      }
      if (table === 'post_comments') {
        if (!UUID_RE.test(String(payload.post_id))) return invalidUuid(String(payload.post_id));
        if (!isPublicPost(post(String(payload.post_id)))) {
          return json({ code: 'P0002', message: 'Community post is not open for interaction.' }, 400);
        }
      }
      const row = {
        id: nextUuid(), created_at: timestamp(), ...payload,
        ...(table === 'community_posts' ? { is_seed: false, report_count: 0, comment_count: 0 } : {}),
      };
      rows.push(row);
      if (table === 'post_comments' && row.status === 'VISIBLE') {
        const parent = post(row.post_id);
        parent.comment_count = Number(parent.comment_count) + 1;
      }
      return json(row, 201);
    }

    const uuidCols = UUID_COLUMNS[table] ?? new Set<string>();
    for (const [key, value] of params) {
      if (value.startsWith('eq.')) {
        const expected = value.slice(3);
        if (uuidCols.has(key) && !UUID_RE.test(expected)) return invalidUuid(expected);
        rows = rows.filter((row) => String(key === 'community_posts.cluster_key'
          ? post(String(row.post_id)).cluster_key : row[key]) === expected);
      } else if (value.startsWith('gte.')) {
        rows = rows.filter((row) => Date.parse(String(row[key])) >= Date.parse(value.slice(4)));
      } else if (value.startsWith('gt.')) {
        rows = rows.filter((row) => Date.parse(String(row[key])) > Date.parse(value.slice(3)));
      } else if (value === 'is.null') {
        rows = rows.filter((row) => row[key] === null || row[key] === undefined);
      } else if (value.startsWith('in.(')) {
        const values = value.slice(4, -1).split(',');
        if (uuidCols.has(key)) {
          const bad = values.find((candidate) => !UUID_RE.test(candidate));
          if (bad !== undefined) return invalidUuid(bad);
        }
        rows = rows.filter((row) => values.includes(String(row[key])));
      } else if (key === 'or' && value.startsWith('(') && value.endsWith(')')) {
        rows = rows.filter((row) => matchesPostgrestExpr(row, `or${value}`));
      }
    }
    if (method === 'HEAD') {
      return new Response(null, { headers: { 'Content-Range': `*/${rows.length}` } });
    }
    if (method === 'PATCH') {
      for (const row of rows) {
        if (table === 'post_comments') {
          const parent = post(String(row.post_id));
          const delta = Number(payload.status === 'VISIBLE') - Number(row.status === 'VISIBLE');
          parent.comment_count = Number(parent.comment_count) + delta;
          if (row.status === 'VISIBLE' && payload.status !== 'VISIBLE') {
            tables.post_summaries = tables.post_summaries.filter((summary) => summary.post_id !== row.post_id);
          }
        }
        Object.assign(row, payload);
      }
    }
    const order = params.get('order')?.split(',') ?? [];
    const sorted = [...rows].sort((a, b) => {
      for (const ordering of order) {
        const [column, direction] = ordering.split('.');
        const left = a[column];
        const right = b[column];
        const comparison = typeof left === 'number' ? left - Number(right) : String(left).localeCompare(String(right));
        if (comparison !== 0) return direction === 'desc' ? -comparison : comparison;
      }
      return 0;
    });
    const total = sorted.length;
    const offset = Number(params.get('offset') ?? 0);
    if (offset > 0 && offset >= total && total > 0) {
      return json({ code: 'PGRST103', message: 'Requested range not satisfiable' }, 416);
    }
    const requestedLimit = params.has('limit') ? Number(params.get('limit')) : maxRows;
    const effectiveLimit = Math.min(requestedLimit, maxRows);
    const page = sorted.slice(offset, offset + effectiveLimit);
    const single = headers.get('accept') === 'application/vnd.pgrst.object+json';
    const responseHeaders: Record<string, string> = {};
    if (!options.omitContentRange && (headers.get('prefer') ?? '').includes('count=exact')) {
      responseHeaders['Content-Range'] = page.length === 0 ? `*/${total}` : `${offset}-${offset + page.length - 1}/${total}`;
    }
    const response = json(single ? page[0] ?? null : page, 200, responseHeaders);
    if (method === 'GET') {
      options.onAfterSelect?.({ table, method, url, tables });
    }
    return response;
  };

  const repo = createCommunityRepo(createClient('https://db.example', 'synthetic-test-key', {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch },
  }));

  return { repo, tables, requests };
}

function supabaseRepoWithFakeTransport() {
  return createFakeSupabaseHarness().repo;
}

describe.each([
  ['in-memory', () => createInMemoryRepos().community],
  ['Supabase', supabaseRepoWithFakeTransport],
] as const)('CommunityRepo parity (%s)', (_name, makeRepo) => {
  afterEach(() => vi.useRealTimers());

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

  it('enforces source statuses inside concurrent moderation writes and cannot resurrect hidden content', async () => {
    const repo = makeRepo();
    for (const action of ['APPROVE', 'VERIFY'] as const) {
      const post = await repo.createPost({ ...input, status: 'PENDING_REVIEW' });
      // Both analysts held the same pending snapshot. The HIDE reaches storage first.
      const results = await Promise.all([
        repo.moderateWithAudit({ id: post.id, target: 'post', action: 'HIDE' }),
        repo.moderateWithAudit({ id: post.id, target: 'post', action }),
      ]);
      expect(results.map((result) => result.outcome)).toEqual(['updated', 'conflict']);
      expect((await repo.getPost(post.id))?.status).toBe('HIDDEN');
    }
    const parent = await repo.createPost({ ...input, status: 'VERIFIED' });
    const comment = await repo.addComment({ postId: parent.id, deviceHash: 'other', body: 'Chờ duyệt', status: 'PENDING_REVIEW' });
    const results = await Promise.all([
      repo.moderateWithAudit({ id: comment.id, target: 'comment', action: 'HIDE' }),
      repo.moderateWithAudit({ id: comment.id, target: 'comment', action: 'APPROVE' }),
    ]);
    expect(results.map((result) => result.outcome)).toEqual(['updated', 'conflict']);
    expect(await repo.listComments(parent.id, 'other')).toEqual([]);
    expect((await repo.getPost(parent.id))?.commentCount).toBe(0);
    for (const status of ['HIDDEN', 'REJECTED', 'UNVERIFIED', 'VERIFIED'] as const) {
      const post = await repo.createPost({ ...input, status });
      expect(await repo.moderateWithAudit({ id: post.id, target: 'post', action: 'APPROVE' })).toEqual({ outcome: 'conflict' });
      if (status === 'HIDDEN' || status === 'REJECTED' || status === 'VERIFIED') {
        expect(await repo.moderateWithAudit({ id: post.id, target: 'post', action: 'VERIFY' })).toEqual({ outcome: 'conflict' });
      }
    }
    const visible = await repo.addComment({ postId: parent.id, deviceHash: 'visible', body: 'Công khai', status: 'VISIBLE' });
    expect(await repo.moderateWithAudit({ id: visible.id, target: 'comment', action: 'APPROVE' })).toEqual({ outcome: 'conflict' });
  });

  it('aggregates all recent public reports before ordering and limiting burst results', async () => {
    const repo = makeRepo();
    const cutoff = '2026-11-29T00:00:00.000Z';
    const add = async (count: number, ips: number, time: string, finalStatus = 'VERIFIED') => {
      const post = await repo.createPost({ ...input, status: 'UNVERIFIED' });
      for (let i = 0; i < count; i++) await repo.submitComment({ postId: post.id, deviceHash: `d-${i}`, quickReply: 'SAME_CALL',
        status: 'VISIBLE', ipHash: `ip-${i % ips}`, nowIso: time });
      await repo.setPostStatus(post.id, finalStatus as 'VERIFIED' | 'HIDDEN');
      return post.id;
    };
    await add(25, 4, cutoff); // High count but too many IPs: must not consume the limit.
    await add(30, 2, '2026-11-28T23:59:59.999Z');
    await add(19, 2, cutoff);
    await add(40, 2, cutoff, 'HIDDEN');
    const smaller = await add(20, 3, cutoff);
    const larger = await add(21, 2, cutoff);
    const bursts = await repo.listReportBursts(cutoff, 1);
    expect(bursts).toEqual([{ post: expect.objectContaining({ id: larger, status: 'VERIFIED' }), reports: 21, distinctIps: 2 }]);
    expect((await repo.listReportBursts(cutoff, 10)).map((burst) => burst.post.id)).toEqual([larger, smaller]);
    expect(await repo.listReportBursts(cutoff, 0)).toEqual([]);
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

  it('lists only VERIFIED posts since the inclusive cutoff, ranked before limiting', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-28T00:00:00.000Z'));
    const repo = makeRepo();
    const older = await repo.createPost({ ...input, status: 'VERIFIED' });
    await repo.addReport(older.id, 'dev-1', 'ip-1', 'AGREE');
    await repo.addReport(older.id, 'dev-2', 'ip-2', 'AGREE');
    await repo.addReport(older.id, 'dev-3', 'ip-3', 'AGREE');
    vi.setSystemTime(new Date('2026-11-28T01:00:00.000Z'));
    const cutoff = await repo.createPost({ ...input, status: 'VERIFIED' });
    await repo.addReport(cutoff.id, 'dev-1', 'ip-1', 'AGREE');
    vi.setSystemTime(new Date('2026-11-28T02:00:00.000Z'));
    const newerTie = await repo.createPost({ ...input, status: 'VERIFIED' });
    await repo.addReport(newerTie.id, 'dev-1', 'ip-1', 'AGREE');
    vi.setSystemTime(new Date('2026-11-28T03:00:00.000Z'));
    const newestLow = await repo.createPost({ ...input, status: 'VERIFIED' });
    for (const status of ['UNVERIFIED', 'PENDING_REVIEW', 'HIDDEN', 'REJECTED'] as const) {
      const post = await repo.createPost({ ...input, status: 'VERIFIED' });
      await repo.addReport(post.id, 'dev-1', 'ip-1', 'AGREE');
      await repo.addReport(post.id, 'dev-2', 'ip-2', 'AGREE');
      await repo.setPostStatus(post.id, status);
    }

    expect((await repo.listVerifiedSince(cutoff.createdAt, 10)).map((post) => post.id))
      .toEqual([newerTie.id, cutoff.id, newestLow.id]);
    expect((await repo.listVerifiedSince(cutoff.createdAt, 1)).map((post) => post.id)).toEqual([newerTie.id]);
    expect(await repo.listVerifiedSince(cutoff.createdAt, 0)).toEqual([]);
    expect(await repo.listVerifiedSince('2100-01-01T00:00:00.000Z', 1)).toEqual([]);
  });

  it('finds the top VERIFIED post beyond the 200 newest candidates', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const start = Date.parse('2026-11-28T00:00:00.000Z');
    vi.setSystemTime(start);
    const repo = makeRepo();
    const top = await repo.createPost({ ...input, status: 'VERIFIED' });
    await repo.addReport(top.id, 'dev-1', 'ip-1', 'AGREE');
    for (let i = 1; i <= 200; i += 1) {
      vi.setSystemTime(start + i * 1000);
      await repo.createPost({ ...input, status: i % 2 === 0 ? 'UNVERIFIED' : 'VERIFIED' });
    }

    expect((await repo.listCandidates(top.createdAt, 200)).map((post) => post.id)).not.toContain(top.id);
    expect((await repo.listVerifiedSince(top.createdAt, 1)).map((post) => post.id)).toEqual([top.id]);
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

  it('lists all-device pending comments before visible comments regardless of parent status', async () => {
    const repo = makeRepo();
    const parent = await repo.createPost({ ...input, status: 'VERIFIED' });
    const add = (deviceHash: string, status: 'VISIBLE' | 'PENDING_REVIEW' | 'HIDDEN', nowIso: string) =>
      repo.submitComment({ postId: parent.id, deviceHash, body: deviceHash, status, nowIso });
    const older = await add('other-a', 'PENDING_REVIEW', '2026-11-28T01:00:00.000Z');
    const tiedA = await add('other-b', 'PENDING_REVIEW', '2026-11-28T02:00:00.000Z');
    const tiedB = await add('other-c', 'PENDING_REVIEW', tiedA.createdAt);
    const visible = await add('other-d', 'VISIBLE', '2026-11-28T03:00:00.000Z');
    await add('other-e', 'HIDDEN', '2026-11-28T04:00:00.000Z');
    const tied = [tiedA, tiedB].sort((a, b) => b.id.localeCompare(a.id));
    expect(await repo.listCommentsForReview(10)).toEqual([...tied, older, visible]);
    expect(await repo.listCommentsForReview(2)).toEqual(tied);
    expect(await repo.listCommentsForReview(0)).toEqual([]);
    expect(await repo.listComments(parent.id)).toEqual([visible]);
    await repo.setPostStatus(parent.id, 'HIDDEN');
    expect(await repo.listCommentsForReview(10)).toEqual([...tied, older, visible]);
  });

  it('returns null or empty for malformed ids and nonexistent valid UUIDs', async () => {
    const repo = makeRepo();
    const validMissingUuid = '00000000-0000-4000-8000-999999999999';
    for (const id of ['missing-post', 'community-seed-999', validMissingUuid]) {
      expect(await repo.getPost(id)).toBeNull();
      expect(await repo.setPostStatus(id, 'VERIFIED')).toBeNull();
      expect(await repo.setCommentStatus(id, 'HIDDEN')).toBeNull();
      expect(await repo.getSummary(id)).toBeNull();
      expect(await repo.listComments(id, 'dev-a')).toEqual([]);
      expect(await repo.recentReportIpHashes(id, since)).toEqual([]);
    }
  });

  it('keeps THANKS out of reports and invalidates summary when a visible comment is hidden', async () => {
    const repo = makeRepo();
    const post = await repo.createPost({ ...input, status: 'UNVERIFIED' });
    await repo.addComment({ postId: post.id, deviceHash: 'dev-a', quickReply: 'THANKS', status: 'VISIBLE' });
    const afterThanks = await repo.addReport(post.id, 'dev-a', 'ip-thanks', 'THANKS');
    expect(afterThanks.reportCount).toBe(0);
    expect(await repo.countReportsByCluster(input.clusterKey)).toBe(0);
    expect(await repo.recentReportIpHashes(post.id, since)).toEqual([]);

    const afterAgree = await repo.addReport(post.id, 'dev-a', 'ip-agree', 'AGREE');
    expect(afterAgree.reportCount).toBe(1);
    expect(await repo.recentReportIpHashes(post.id, since)).toEqual(['ip-agree']);

    const comments = [];
    for (let i = 0; i < 6; i += 1) {
      comments.push(await repo.addComment({
        postId: post.id,
        deviceHash: `dev-c-${i}`,
        body: `Bình luận ${i}`,
        status: 'VISIBLE',
      }));
    }
    await repo.saveSummary({ postId: post.id, commentCountAt: 7, summary: 'AI tóm tắt cũ', createdAt: since });
    await repo.setCommentStatus(comments[0].id, 'HIDDEN');
    expect(await repo.getSummary(post.id)).toBeNull();
  });

  it('publishes only unreviewed staged drafts and rejects writes against non-public posts', async () => {
    const repo = makeRepo();
    const staged = await repo.createPost({ ...input, status: 'HIDDEN' });
    const analystHidden = await repo.createPost({ ...input, status: 'UNVERIFIED' });
    await repo.setPostStatus(analystHidden.id, 'HIDDEN');
    const rejected = await repo.createPost({ ...input, status: 'UNVERIFIED' });
    await repo.setPostStatus(rejected.id, 'REJECTED', 'NOT_SCAM');
    const pending = await repo.createPost({ ...input, status: 'PENDING_REVIEW' });

    expect((await repo.listStagedPosts()).map((item) => item.id)).toEqual([staged.id]);
    expect(await repo.publishPost(analystHidden.id, 'UNVERIFIED')).toBeNull();

    for (const closed of [staged, analystHidden, rejected, pending]) {
      await expect(repo.addReport(closed.id, 'dev-x', 'ip-x', 'AGREE')).rejects.toBeInstanceOf(PostNotPublicError);
      await expect(repo.addComment({ postId: closed.id, deviceHash: 'dev-x', quickReply: 'THANKS', status: 'VISIBLE' }))
        .rejects.toBeInstanceOf(PostNotPublicError);
      await expect(repo.submitComment({
        postId: closed.id, deviceHash: 'dev-x', quickReply: 'SAME_CALL', status: 'VISIBLE', ipHash: 'ip-x',
      })).rejects.toBeInstanceOf(PostNotPublicError);
    }

    const published = await repo.publishPost(staged.id, 'UNVERIFIED');
    expect(published).toMatchObject({ id: staged.id, status: 'UNVERIFIED' });
    expect(published?.reviewedAt).toBeUndefined();
    expect(await repo.listStagedPosts()).toEqual([]);
  });

  it('enforces shared hourly comment limits and deduplicates quick-reply reports inside submitComment', async () => {
    const repo = makeRepo();
    const post = await repo.createPost({ ...input, status: 'UNVERIFIED' });
    const baseMs = Date.parse('2026-11-29T10:00:00.000Z');

    await repo.submitComment({
      postId: post.id, deviceHash: 'dev-limit', quickReply: 'SAME_CALL', status: 'VISIBLE',
      ipHash: 'ip-1', nowIso: new Date(baseMs).toISOString(), hourlyLimit: 2,
    });
    await repo.submitComment({
      postId: post.id, deviceHash: 'dev-limit', quickReply: 'SAME_CALL', status: 'VISIBLE',
      ipHash: 'ip-2', nowIso: new Date(baseMs + 60_000).toISOString(), hourlyLimit: 2,
    });
    expect(await repo.getPost(post.id)).toMatchObject({ commentCount: 2, reportCount: 1 });
    expect(await repo.countRecentDeviceComments('dev-limit', new Date(baseMs - 1000).toISOString()))
      .toEqual({ count: 2, oldestCreatedAt: new Date(baseMs).toISOString() });

    await expect(repo.submitComment({
      postId: post.id, deviceHash: 'dev-limit', quickReply: 'THANKS', status: 'VISIBLE',
      nowIso: new Date(baseMs + 30 * 60_000).toISOString(), hourlyLimit: 2,
    })).rejects.toBeInstanceOf(CommentRateLimitError);

    const afterWindow = await repo.submitComment({
      postId: post.id, deviceHash: 'dev-limit', quickReply: 'THANKS', status: 'VISIBLE',
      nowIso: new Date(baseMs + 60 * 60_000).toISOString(), hourlyLimit: 2,
    });
    expect(afterWindow.quickReply).toBe('THANKS');
    expect(await repo.getPost(post.id)).toMatchObject({ commentCount: 3, reportCount: 1 });
  });
});

describe('Supabase CommunityRepo regressions', () => {
  it.each(['memory', 'supabase'])('reads a cloned, bounded atomic public summary snapshot (%s)', async (kind) => {
    const harness = createFakeSupabaseHarness();
    const repo = kind === 'memory' ? createInMemoryRepos().community : harness.repo;
    const post = await repo.createPost({
      title: 'Mẫu', body: 'Bài mẫu', typology: 'CHARITY_SCAM', status: 'UNVERIFIED', aiFlags: [], authorDeviceHash: 'author',
    });
    for (let i = 0; i < 55; i++) await repo.addComment({ postId: post.id, deviceHash: 'dev', status: 'VISIBLE', body: `Public ${i}` });
    await repo.addComment({ postId: post.id, deviceHash: 'dev', status: 'PENDING_REVIEW', body: 'PRIVATE' });
    harness.requests.length = 0;
    const snapshot = await repo.readPublicSummarySnapshot(post.id);
    expect(snapshot?.visibleCount).toBe(55);
    expect(snapshot?.comments).toHaveLength(50);
    expect(snapshot?.comments.every((comment) => comment.status === 'VISIBLE')).toBe(true);
    const ordered = (await repo.listComments(post.id)).toSorted((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
    expect(snapshot?.comments.map((c) => c.id)).toEqual(ordered.slice(-50).map((c) => c.id));
    snapshot!.comments[0].body = 'MUTATED SNAPSHOT';
    expect((await repo.listComments(post.id)).some((c) => c.body === 'MUTATED SNAPSHOT')).toBe(false);
    if (kind === 'supabase') {
      expect(harness.requests[0]).toMatchObject({ method: 'POST', table: 'community_public_summary_snapshot' });
    }
    await repo.setPostStatus(post.id, 'HIDDEN');
    expect(await repo.readPublicSummarySnapshot(post.id)).toBeNull();
    expect(await repo.readPublicSummarySnapshot('missing')).toBeNull();
  });
  const since = '2000-01-01T00:00:00.000Z';
  const input = {
    title: 'Tin lạ', body: 'Một lời kêu gọi giả.', typology: 'CHARITY_SCAM' as const,
    clusterKey: 'quyen-gop.test.example', domainNormalized: 'quyen-gop.test.example',
    maskedAccount: '***0000', aiFlags: ['flag'], authorDeviceHash: 'author-a', sourceVerdictId: 'vrd-test',
  };

  it('queries VERIFIED posts by report count and recency in a single bounded request', async () => {
    const { repo, requests } = createFakeSupabaseHarness();
    const top = await repo.createPost({ ...input, status: 'VERIFIED' });
    await repo.addReport(top.id, 'dev-1', 'ip-1', 'AGREE');
    await repo.createPost({ ...input, status: 'VERIFIED' });
    requests.length = 0;

    expect((await repo.listVerifiedSince(top.createdAt, 1)).map((post) => post.id)).toEqual([top.id]);
    expect(requests).toHaveLength(1);
    expect(requests[0]).toMatchObject({ method: 'GET', table: 'community_posts' });
    const query = requests[0].url.searchParams;
    expect(query.get('status')).toBe('eq.VERIFIED');
    expect(query.get('created_at')).toBe(`gte.${top.createdAt}`);
    expect(query.get('order')?.split(',').slice(0, 2)).toEqual(['report_count.desc', 'created_at.desc']);
    expect(query.get('limit')).toBe('1');
  });

  it('uses a single transactional RPC with attribution and propagates an audit failure for retry', async () => {
    const options = { failModerationAudit: true };
    const { repo, requests, tables } = createFakeSupabaseHarness(options);
    const post = await repo.createPost({ ...input, status: 'PENDING_REVIEW' });
    const decision = { id: post.id, target: 'post' as const, action: 'VERIFY' as const,
      analystName: 'synthetic-analyst', sessionId: 'synthetic-session' };
    requests.length = 0;
    await expect(repo.moderateWithAudit(decision)).rejects.toThrow('synthetic audit insert failure');
    expect(requests.map(({ table }) => table)).toEqual(['community_moderate_with_audit']);
    expect(requests[0].payload).toEqual({
      p_id: post.id, p_target: 'post', p_action: 'VERIFY', p_reason: null,
      p_analyst_name: 'synthetic-analyst', p_session_id: 'synthetic-session',
    });
    expect(await repo.getPost(post.id)).toEqual(post);
    expect(tables.audit_logs).toEqual([]);
    options.failModerationAudit = false;
    expect(await repo.moderateWithAudit(decision)).toMatchObject({ outcome: 'updated', content: { id: post.id, status: 'VERIFIED', reviewedAt: expect.any(String) } });
    expect(tables.audit_logs).toEqual([{ actor: 'HUMAN_ANALYST', action: 'COMMUNITY_VERIFY', target_id: post.id }]);
  });

  it('sends the cutoff and bounded result limit to one bulk report RPC', async () => {
    const { repo, requests } = createFakeSupabaseHarness();
    expect(await repo.listReportBursts('2026-11-29T00:00:00.000Z', 1000)).toEqual([]);
    expect(requests).toHaveLength(1);
    expect(requests[0]).toMatchObject({ table: 'community_list_report_bursts', method: 'POST',
      payload: { p_since: '2026-11-29T00:00:00.000Z', p_limit: 100 } });
    expect(await repo.listReportBursts(since, 0)).toEqual([]);
    expect(requests).toHaveLength(1);
  });

  it('reads public comments and the author pending comment in one query even if approved mid-read', async () => {
    let flipped = false;
    const harness = createFakeSupabaseHarness({
      onAfterSelect({ table, tables }) {
        if (table === 'post_comments' && !flipped) {
          flipped = true;
          const pending = tables.post_comments.find((row) => row.device_hash === 'dev-a' && row.status === 'PENDING_REVIEW');
          if (pending) pending.status = 'VISIBLE';
        }
      },
    });
    const { repo, requests } = harness;
    const post = await repo.createPost({ ...input, status: 'UNVERIFIED' });
    const otherPost = await repo.createPost({ ...input, status: 'UNVERIFIED' });
    const pendingByA = await repo.addComment({ postId: post.id, deviceHash: 'dev-a', body: 'Chờ duyệt của A', status: 'PENDING_REVIEW' });
    await repo.addComment({ postId: post.id, deviceHash: 'dev-b', body: 'Chờ duyệt của B', status: 'PENDING_REVIEW' });
    await repo.addComment({ postId: post.id, deviceHash: 'dev-a', body: 'Đã ẩn của A', status: 'HIDDEN' });
    await repo.addComment({ postId: otherPost.id, deviceHash: 'dev-c', body: 'Bài khác', status: 'VISIBLE' });

    requests.length = 0;
    const comments = await repo.listComments(post.id, 'dev-a');
    expect(comments).toEqual([pendingByA]);
    expect(requests.filter((req) => req.method === 'GET' && req.table === 'post_comments')).toHaveLength(1);
    // Filter-special characters in viewerDeviceHash must not match HIDDEN rows or break PostgREST quoting.
    expect(await repo.listComments(post.id, 'dev-x),status.eq.HIDDEN')).toEqual([{ ...pendingByA, status: 'VISIBLE' }]);
  });

  it.each([
    ['with Content-Range', { maxRows: 2 }],
    ['without Content-Range', { maxRows: 2, omitContentRange: true }],
  ])('paginates recentReportIpHashes and listComments beyond a two-row limit (%s)', async (_label, options) => {
    const { repo } = createFakeSupabaseHarness(options);
    const post = await repo.createPost({ ...input, status: 'UNVERIFIED' });

    await repo.addReport(post.id, 'dev-1', 'ip-1', 'AGREE');
    await repo.addReport(post.id, 'dev-2', 'ip-2', 'SAME_CALL');
    await repo.addReport(post.id, 'dev-3', 'ip-1', 'ALMOST_LOST');
    expect(await repo.recentReportIpHashes(post.id, since)).toEqual(['ip-1', 'ip-2', 'ip-1']);

    const c1 = await repo.addComment({ postId: post.id, deviceHash: 'dev-1', body: 'Bình luận 1', status: 'VISIBLE' });
    const c2 = await repo.addComment({ postId: post.id, deviceHash: 'dev-2', body: 'Bình luận 2', status: 'VISIBLE' });
    const c3 = await repo.addComment({ postId: post.id, deviceHash: 'dev-a', body: 'Bình luận 3 chờ duyệt', status: 'PENDING_REVIEW' });
    const c4 = await repo.addComment({ postId: post.id, deviceHash: 'dev-3', body: 'Bình luận 4', status: 'VISIBLE' });

    expect(await repo.listComments(post.id, 'dev-a')).toEqual([c1, c2, c3, c4]);
    expect(await repo.listComments(post.id)).toEqual([c1, c2, c4]);
  });

  it.each([
    { hidden: ['A'], bodies: ['A', 'B', 'C', 'D'] },
    { hidden: ['A', 'B'], bodies: ['A', 'B', 'C'] },
  ])('returns all still-visible comments after hiding $hidden between pages', async ({ hidden, bodies }) => {
    let selected = false;
    const { repo, tables } = createFakeSupabaseHarness({
      maxRows: 2,
      onAfterSelect({ table, tables }) {
        if (table !== 'post_comments' || selected) return;
        selected = true;
        for (const row of tables.post_comments) {
          if (hidden.includes(String(row.body))) row.status = 'HIDDEN';
        }
      },
    });
    const post = await repo.createPost({ ...input, status: 'UNVERIFIED' });
    for (const body of bodies) {
      await repo.addComment({ postId: post.id, deviceHash: 'dev-a', body, status: 'VISIBLE' });
    }
    // The cursor must distinguish rows with the same timestamp at the page boundary.
    tables.post_comments[2].created_at = tables.post_comments[1].created_at;
    expect((await repo.listComments(post.id, 'dev-a')).map((comment) => comment.body)).toEqual(bodies);
  });

  it('does not skip report hashes when an earlier report disappears between pages', async () => {
    let selected = false;
    const { repo, tables } = createFakeSupabaseHarness({
      maxRows: 2,
      onAfterSelect({ table, tables }) {
        if (table !== 'post_reports' || selected) return;
        selected = true;
        tables.post_reports.shift();
      },
    });
    const post = await repo.createPost({ ...input, status: 'UNVERIFIED' });
    for (const device of ['a', 'b', 'c', 'd']) {
      await repo.addReport(post.id, `dev-${device}`, `ip-${device}`, 'AGREE');
    }
    tables.post_reports[2].created_at = tables.post_reports[1].created_at;
    expect(await repo.recentReportIpHashes(post.id, since)).toEqual(['ip-a', 'ip-b', 'ip-c', 'ip-d']);
  });

  it('distinguishes malformed non-UUID ids from nonexistent valid UUIDs', async () => {
    const { repo, requests } = createFakeSupabaseHarness();
    const validMissingUuid = '00000000-0000-4000-8000-999999999999';

    requests.length = 0;
    expect(await repo.getPost('missing-post')).toBeNull();
    expect(await repo.setPostStatus('missing-post', 'VERIFIED')).toBeNull();
    expect(await repo.setCommentStatus('missing-comment', 'HIDDEN')).toBeNull();
    expect(await repo.getSummary('missing-post')).toBeNull();
    expect(await repo.listComments('missing-post', 'dev-a')).toEqual([]);
    expect(await repo.recentReportIpHashes('missing-post', since)).toEqual([]);
    expect(requests).toHaveLength(0);

    expect(await repo.getPost(validMissingUuid)).toBeNull();
    expect(await repo.setPostStatus(validMissingUuid, 'VERIFIED')).toBeNull();
    expect(await repo.setCommentStatus(validMissingUuid, 'HIDDEN')).toBeNull();
    expect(await repo.getSummary(validMissingUuid)).toBeNull();
    expect(requests).toHaveLength(4);
  });

  it('keeps report_count unchanged when community_submit_comment fails before committing', async () => {
    const { repo, tables } = createFakeSupabaseHarness({ failCommentSubmit: true });
    const post = await repo.createPost({ ...input, status: 'UNVERIFIED' });
    await expect(repo.submitComment({
      postId: post.id, deviceHash: 'dev-fail', quickReply: 'SAME_CALL', status: 'VISIBLE', ipHash: 'ip-fail',
    })).rejects.toThrow();
    expect(tables.post_reports).toHaveLength(0);
    expect((await repo.getPost(post.id))?.reportCount).toBe(0);
    expect(await repo.countReportsByCluster(input.clusterKey)).toBe(0);
  });
});
