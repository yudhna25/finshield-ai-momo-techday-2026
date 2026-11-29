import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createInMemoryRepos } from '@/shared/in-memory-repos';
import { issueOpsSessionCookieValue, OPS_SESSION_COOKIE } from '@/lib/db/ops-session';
import { handleReviewAction, handleReviewList } from '@/app/api/ops/community/_lib/handlers';
import { GET } from '@/app/api/ops/community/route';
import { POST } from '@/app/api/ops/community/[id]/route';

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

  it('includes another device pending comment on a verified post and hides a comment from the public list', async () => {
    const post = await repos.community.createPost({ ...input, status: 'VERIFIED' });
    const pending = await repos.community.addComment({ postId: post.id, deviceHash: 'other', body: 'Chờ duyệt', status: 'PENDING_REVIEW' });
    const visible = await repos.community.addComment({ postId: post.id, deviceHash: 'someone', body: 'Công khai', status: 'VISIBLE' });
    expect(await (await handleReviewList(deps())).json()).toMatchObject({ comments: [expect.objectContaining({ id: pending.id }), expect.objectContaining({ id: visible.id })] });
    expect((await handleReviewAction(pending.id, { target: 'comment', action: 'APPROVE' }, deps())).status).toBe(200);
    expect((await handleReviewAction(visible.id, { target: 'comment', action: 'HIDE' }, deps())).status).toBe(200);
    expect((await repos.community.listComments(post.id)).map((comment) => comment.id)).toEqual([pending.id]);
    expect(await repos.audit.listRecent()).toContainEqual(expect.objectContaining({ action: 'COMMUNITY_HIDE', targetId: visible.id }));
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
