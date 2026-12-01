import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createInMemoryRepos } from '@/shared/in-memory-repos';
import { issueOpsSessionCookieValue, OPS_SESSION_COOKIE } from '@/lib/db/ops-session';
import { handleReviewAction, handleReviewList } from '@/app/api/ops/community/_lib/handlers';
import { GET } from '@/app/api/ops/community/route';
import { DELETE, POST } from '@/app/api/ops/community/[id]/route';

let repos = createInMemoryRepos();
vi.mock('@/lib/db', () => ({ getServerRepos: () => repos }));

const input = {
  title: 'Tin nhắn giả', body: 'Một đường link đáng ngờ.example.', typology: 'PHISHING_QR_URL' as const,
  authorDeviceHash: 'author-a', aiFlags: [],
};
const now = new Date('2026-11-29T02:00:00.000Z');
const deps = () => ({ repos, now: () => now });
const request = (body?: unknown, authenticated = false) => new Request('http://localhost/api/ops/community', {
  method: body === undefined ? 'GET' : 'POST',
  headers: {
    'Content-Type': 'application/json',
    ...(authenticated ? { cookie: `${OPS_SESSION_COOKIE}=${issueOpsSessionCookieValue()}` } : {}),
  },
  ...(body === undefined ? {} : { body: JSON.stringify(body) }),
});

beforeEach(() => {
  repos = createInMemoryRepos();
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', '');
  vi.stubEnv('OPS_DEMO_PASSCODE', '');
  vi.stubEnv('FINSHIELD_OPS_SESSION_SECRET', 'synthetic-session-signing-secret');
});
afterEach(() => { vi.unstubAllEnvs(); vi.useRealTimers(); });

describe('Ops community review', () => {
  const lookup = (id: string, authenticated = true) => {
    const base = request(undefined, authenticated);
    return GET(new Request(`${base.url}?postId=${encodeURIComponent(id)}`, base));
  };

  it('finds a verified post by ID and lists every status for the review tabs', async () => {
    const verified = await repos.community.createPost({ ...input, status: 'VERIFIED' });
    const pending = await repos.community.createPost({ ...input, status: 'PENDING_REVIEW' });
    const response = await lookup(verified.id);
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toMatchObject({ post: { id: verified.id, status: 'VERIFIED' } });
    const queue = await (await GET(request(undefined, true))).json();
    const queuedIds = queue.posts.map((p: { id: string }) => p.id);
    expect(queuedIds).toContain(pending.id);
    expect(queuedIds).toContain(verified.id);
    expect(await repos.audit.listRecent()).toEqual([]);
  });

  it('requires an ops session before looking up any post', async () => {
    const post = await repos.community.createPost({ ...input, status: 'PENDING_REVIEW' });
    const getPost = vi.spyOn(repos.community, 'getPost');
    expect((await lookup(post.id, false)).status).toBe(401);
    expect(getPost).not.toHaveBeenCalled();
  });

  it.each(['PENDING_REVIEW', 'HIDDEN', 'REJECTED'] as const)('shows the current %s state only to an authenticated reviewer', async (status) => {
    const post = await repos.community.createPost({ ...input, status });
    const response = await lookup(post.id);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ post: { id: post.id, status } });
  });

  it('returns 404 for an unknown lookup instead of an unrelated queue', async () => {
    expect((await lookup('missing-post')).status).toBe(404);
  });

  it('rejects empty, oversized and path-like lookup identifiers before repository access', async () => {
    const getPost = vi.spyOn(repos.community, 'getPost');
    for (const value of ['', 'a'.repeat(129), '../private', 'https://other.example/bai/id']) {
      expect((await lookup(value)).status).toBe(400);
    }
    expect(getPost).not.toHaveBeenCalled();
  });

  it('returns a retryable error when the lookup repository fails', async () => {
    vi.spyOn(repos.community, 'getPost').mockRejectedValue(new Error('database unavailable'));
    expect((await lookup('community-seed-1')).status).toBe(503);
  });

  it('returns 401 without an ops session', async () => {
    const post = await repos.community.createPost({ ...input, status: 'PENDING_REVIEW' });
    expect((await GET(request())).status).toBe(401);
    expect((await POST(request({ target: 'post', action: 'VERIFY' }), { params: Promise.resolve({ id: post.id }) })).status).toBe(401);
    expect((await repos.community.getPost(post.id))?.status).toBe('PENDING_REVIEW');
    expect(await repos.audit.listRecent()).toEqual([]);
  });

  it('verifies a post and records an audit entry', async () => {
    const post = await repos.community.createPost({ ...input, status: 'UNVERIFIED' });
    const response = await POST(request({ target: 'post', action: 'VERIFY' }, true), { params: Promise.resolve({ id: post.id }) });
    expect(response.status).toBe(200);
    expect(await repos.community.getPost(post.id)).toMatchObject({ status: 'VERIFIED', reviewedAt: expect.any(String) });
    expect(await repos.audit.listRecent()).toEqual([expect.objectContaining({
      actor: 'HUMAN_ANALYST', action: 'COMMUNITY_VERIFY', targetId: post.id,
      metadata: expect.objectContaining({ target: 'post', analystName: expect.any(String), sessionId: expect.any(String) }),
    })]);
    expect((await GET(request(undefined, true))).status).toBe(200);
  });

  it('rejects without a reason with 400', async () => {
    const post = await repos.community.createPost({ ...input, status: 'PENDING_REVIEW' });
    for (const reason of [undefined, 'OTHER', null]) {
      const response = await handleReviewAction(post.id, { target: 'post', action: 'REJECT', reason }, deps());
      expect(response.status).toBe(400);
    }
    expect((await repos.community.getPost(post.id))?.status).toBe('PENDING_REVIEW');
    expect(await repos.audit.listRecent()).toEqual([]);
  });

  it('approves a pending post as unverified and stores the rejection reason', async () => {
    const post = await repos.community.createPost({ ...input, status: 'PENDING_REVIEW' });
    expect((await handleReviewAction(post.id, { target: 'post', action: 'APPROVE' }, deps())).status).toBe(200);
    expect((await repos.community.getPost(post.id))?.status).toBe('UNVERIFIED');
    expect((await handleReviewAction(post.id, { target: 'post', action: 'APPROVE' }, deps())).status).toBe(409);
    expect((await handleReviewAction(post.id, { target: 'post', action: 'REJECT', reason: 'NO_EVIDENCE' }, deps())).status).toBe(200);
    expect(await repos.community.getPost(post.id)).toMatchObject({ status: 'REJECTED', rejectReason: 'NO_EVIDENCE' });
    expect((await repos.audit.listRecent()).map((item) => item.action)).toEqual(['COMMUNITY_REJECT', 'COMMUNITY_APPROVE']);
  });

  it('flags a burst of 25 reports from 2 IPs in one hour', async () => {
    const post = await repos.community.createPost({ ...input, status: 'UNVERIFIED' });
    for (let i = 0; i < 25; i++) {
      await repos.community.submitComment({ postId: post.id, deviceHash: `d-${i}`, quickReply: 'SAME_CALL', status: 'VISIBLE',
        ipHash: `ip-${i % 2}`, nowIso: '2026-11-29T01:00:00.000Z' });
    }
    const response = await handleReviewList(deps());
    expect(await response.json()).toMatchObject({ bursts: [{ postId: post.id, reports: 25, distinctIps: 2 }] });
  });

  it('rolls back a failed audit and allows the same moderation request to be retried', async () => {
    let fail = true;
    repos = createInMemoryRepos({ beforeAuditAppend: () => { if (fail) throw new Error('audit unavailable'); } });
    const post = await repos.community.createPost({ ...input, status: 'PENDING_REVIEW' });
    const approve = () => POST(request({ target: 'post', action: 'APPROVE' }, true), { params: Promise.resolve({ id: post.id }) });
    expect((await approve()).status).toBe(503);
    expect(await repos.community.getPost(post.id)).toEqual(post);
    expect(await repos.audit.listRecent()).toEqual([]);
    fail = false;
    expect((await approve()).status).toBe(200);
    expect((await repos.community.getPost(post.id))?.status).toBe('UNVERIFIED');
    expect(await repos.audit.listRecent()).toEqual([expect.objectContaining({ action: 'COMMUNITY_APPROVE', targetId: post.id })]);
  });

  it('returns a refreshable conflict for stale post and comment decisions after hiding', async () => {
    const post = await repos.community.createPost({ ...input, status: 'UNVERIFIED' });
    const comment = await repos.community.addComment({ postId: post.id, deviceHash: 'other', body: 'Chờ', status: 'PENDING_REVIEW' });
    for (const [target, id, action] of [['post', post.id, 'VERIFY'], ['comment', comment.id, 'APPROVE']] as const) {
      expect((await handleReviewAction(id, { target, action: 'HIDE' }, deps())).status).toBe(200);
      const response = await handleReviewAction(id, { target, action }, deps());
      expect(response.status).toBe(409);
      expect((await response.json()).message).toContain('tải lại');
    }
    expect((await repos.community.getPost(post.id))?.status).toBe('HIDDEN');
    expect(await repos.community.listComments(post.id)).toEqual([]);
    expect(await repos.audit.listRecent()).toHaveLength(2);
  });

  it('preserves comment visibility, count and cached summary on audit failure, then commits them on retry', async () => {
    let fail = true;
    repos = createInMemoryRepos({ beforeAuditAppend: () => { if (fail) throw new Error('audit unavailable'); } });
    const post = await repos.community.createPost({ ...input, status: 'VERIFIED' });
    const pending = await repos.community.addComment({ postId: post.id, deviceHash: 'other', body: 'Chờ', status: 'PENDING_REVIEW' });
    const visible = await repos.community.addComment({ postId: post.id, deviceHash: 'other-2', body: 'Hiện', status: 'VISIBLE' });
    const summary = { postId: post.id, summary: 'Tóm tắt cũ', commentCountAt: 1, createdAt: now.toISOString() };
    await repos.community.saveSummary(summary);
    const moderate = (id: string, action: string) => POST(request({ target: 'comment', action }, true), { params: Promise.resolve({ id }) });
    expect((await moderate(pending.id, 'APPROVE')).status).toBe(503);
    expect((await moderate(visible.id, 'HIDE')).status).toBe(503);
    expect(await repos.community.listComments(post.id)).toEqual([visible]);
    expect((await repos.community.getPost(post.id))?.commentCount).toBe(1);
    expect(await repos.community.getSummary(post.id)).toEqual(summary);
    expect(await repos.audit.listRecent()).toEqual([]);
    fail = false;
    expect((await moderate(pending.id, 'APPROVE')).status).toBe(200);
    expect((await repos.community.getPost(post.id))?.commentCount).toBe(2);
    expect((await moderate(visible.id, 'HIDE')).status).toBe(200);
    expect(await repos.community.listComments(post.id)).toEqual([expect.objectContaining({ id: pending.id, status: 'VISIBLE' })]);
    expect((await repos.community.getPost(post.id))?.commentCount).toBe(1);
    expect(await repos.community.getSummary(post.id)).toBeNull();
    expect((await repos.audit.listRecent()).map((entry) => entry.action)).toEqual(['COMMUNITY_HIDE', 'COMMUNITY_APPROVE']);
  });

  it('keeps a verified burst card actionable beyond the first 100 queued posts without per-post reads', async () => {
    const post = await repos.community.createPost({ ...input, status: 'UNVERIFIED' });
    for (let i = 0; i < 20; i++) {
      await repos.community.submitComment({ postId: post.id, deviceHash: `burst-${i}`, quickReply: 'SAME_CALL', status: 'VISIBLE',
        ipHash: `ip-${i % 3}`, nowIso: '2026-11-29T00:00:00.000Z' });
    }
    await handleReviewAction(post.id, { target: 'post', action: 'VERIFY' }, deps());
    for (let i = 0; i < 101; i++) await repos.community.createPost({ ...input, status: 'PENDING_REVIEW' });
    vi.spyOn(repos.community, 'recentReportIpHashes').mockRejectedValue(new Error('N+1 report read'));
    const list = await (await handleReviewList(deps())).json();
    expect(list.posts).toContainEqual(expect.objectContaining({ id: post.id, status: 'VERIFIED' }));
    expect(list.bursts).toEqual([{ postId: post.id, reports: 20, distinctIps: 3 }]);
    expect(new Set(list.posts.map((p: { id: string }) => p.id)).size).toBe(list.posts.length);
    expect((await handleReviewAction(post.id, { target: 'post', action: 'HIDE' }, deps())).status).toBe(200);
    expect((await (await handleReviewList(deps())).json()).bursts).toEqual([]);
  });

  it('does not flag old reports, fewer than 20 reports, or more than 3 IPs', async () => {
    for (const [count, ips, time] of [[19, 2, '01:00'], [20, 4, '01:00'], [25, 2, '23:00']] as const) {
      const post = await repos.community.createPost({ ...input, status: 'UNVERIFIED' });
      for (let i = 0; i < count; i++) {
        await repos.community.submitComment({ postId: post.id, deviceHash: `d-${i}`, quickReply: 'SAME_CALL', status: 'VISIBLE',
          ipHash: `ip-${i % ips}`, nowIso: `${time === '23:00' ? '2026-11-28' : '2026-11-29'}T${time}:00.000Z` });
      }
    }
    expect((await (await handleReviewList(deps())).json()).bursts).toEqual([]);
  });

  it('no longer lists comments for review but still hides a comment by id', async () => {
    const post = await repos.community.createPost({ ...input, status: 'VERIFIED' });
    const visible = await repos.community.addComment({ postId: post.id, deviceHash: 'someone', body: 'Công khai', status: 'VISIBLE' });
    expect(await (await handleReviewList(deps())).json()).not.toHaveProperty('comments');
    expect((await handleReviewAction(visible.id, { target: 'comment', action: 'HIDE' }, deps())).status).toBe(200);
    expect(await repos.community.listComments(post.id)).toEqual([]);
    expect(await repos.audit.listRecent()).toContainEqual(expect.objectContaining({ action: 'COMMUNITY_HIDE', targetId: visible.id }));
  });

  it('deletes a post for good with its comments, and audits it', async () => {
    const post = await repos.community.createPost({ ...input, status: 'UNVERIFIED' });
    await repos.community.addComment({ postId: post.id, deviceHash: 'someone', body: 'Công khai', status: 'VISIBLE' });
    const cookie = { cookie: `${OPS_SESSION_COOKIE}=${issueOpsSessionCookieValue()}` };
    const del = (id: string, headers?: Record<string, string>) =>
      DELETE(new Request(`http://localhost/api/ops/community/${id}`, { method: 'DELETE', headers }), { params: Promise.resolve({ id }) });
    expect((await del(post.id)).status).toBe(401);
    expect((await del(post.id, cookie)).status).toBe(200);
    expect(await repos.community.getPost(post.id)).toBeNull();
    expect(await repos.community.listComments(post.id)).toEqual([]);
    expect(await repos.audit.listRecent()).toContainEqual(expect.objectContaining({ action: 'COMMUNITY_DELETE', targetId: post.id }));
    expect((await del(post.id, cookie)).status).toBe(404);
  });

  it('returns 400 for unsupported actions and malformed JSON, and 404 for missing content', async () => {
    expect((await handleReviewAction('missing', { target: 'comment', action: 'VERIFY' }, deps())).status).toBe(400);
    expect((await handleReviewAction('missing', { target: 'post', action: 'DELETE' }, deps())).status).toBe(400);
    expect((await handleReviewAction('missing', { target: 'post', action: 'HIDE' }, deps())).status).toBe(404);
    expect((await handleReviewAction('missing', { target: 'comment', action: 'HIDE' }, deps())).status).toBe(404);
    const malformed = new Request('http://localhost/api/ops/community/id', { method: 'POST', body: '{',
      headers: { cookie: `${OPS_SESSION_COOKIE}=${issueOpsSessionCookieValue()}` } });
    expect((await POST(malformed, { params: Promise.resolve({ id: 'missing' }) })).status).toBe(400);
    expect(await repos.audit.listRecent()).toEqual([]);
  });
});
