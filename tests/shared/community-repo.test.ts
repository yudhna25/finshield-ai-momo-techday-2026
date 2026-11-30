import { describe, expect, it } from 'vitest';
import { DuplicateReportError } from '@/shared/db-interfaces';
import { createInMemoryRepos } from '@/shared/in-memory-repos';
import type { PostStatus } from '@/shared/types';

const since = '2000-01-01T00:00:00.000Z';
const newPost = {
  title: 'Cảnh báo tin nhắn giả',
  body: 'Một tin nhắn lạ yêu cầu chuyển tiền.',
  typology: 'PHISHING_QR_URL',
  aiFlags: [],
  authorDeviceHash: 'author',
} as const;

describe('in-memory CommunityRepo', () => {
  const makeCommunity = () => createInMemoryRepos().community;

  it('seeds about twelve posts labelled as seed', async () => {
    const posts = await makeCommunity().listCandidates(since, 100);
    expect(posts.length).toBeGreaterThanOrEqual(10);
    for (const post of posts) {
      expect(post.isSeed).toBe(true);
      expect(post.domainNormalized).toMatch(/\.example$/);
      expect(post.maskedAccount).toMatch(/^\*\*\*\d{4}$/);
      expect(post.reportCount).toBeGreaterThanOrEqual(5);
      expect(post.reportCount).toBeLessThanOrEqual(1240);
    }
    expect(posts.some((post) => post.typology === 'CHARITY_SCAM')).toBe(true);
    expect(posts.some((post) => post.status === 'VERIFIED')).toBe(true);
  });

  it('rejects a second report from the same device', async () => {
    const repo = makeCommunity();
    const [post] = await repo.listCandidates(since, 1);
    const before = post.reportCount;
    await repo.addReport(post.id, 'dev-a', 'ip-1', 'AGREE');
    await expect(repo.addReport(post.id, 'dev-a', 'ip-2', 'SAME_CALL')).rejects.toBeInstanceOf(DuplicateReportError);
    expect((await repo.getPost(post.id))?.reportCount).toBe(before + 1);
  });

  it('counts reports by cluster key', async () => {
    const repo = makeCommunity();
    const input = { ...newPost, aiFlags: [], status: 'UNVERIFIED' as const, clusterKey: 'nhan-tin.example' };
    const first = await repo.createPost(input);
    const second = await repo.createPost(input);
    await repo.addReport(first.id, 'dev-a', 'ip-1', 'AGREE');
    await repo.addReport(first.id, 'dev-b', 'ip-1', 'ALMOST_LOST');
    await repo.addReport(second.id, 'dev-a', 'ip-2', 'SAME_MESSAGE');
    expect(await repo.countReportsByCluster(input.clusterKey)).toBe(3);
    expect(await repo.recentReportIpHashes(first.id, since)).toEqual(['ip-1', 'ip-1']);
  });

  it('hides pending comments from other viewers', async () => {
    const repo = makeCommunity();
    const [post] = await repo.listCandidates(since, 1);
    const comment = await repo.addComment({
      postId: post.id, deviceHash: 'dev-a', body: 'Mình cũng nhận được tin đó.', status: 'PENDING_REVIEW',
    });
    expect(await repo.listComments(post.id, 'dev-a')).toEqual([comment]);
    expect(await repo.listComments(post.id, 'dev-b')).toEqual([]);
    expect(await repo.listComments(post.id)).toEqual([]);
    expect((await repo.getPost(post.id))?.commentCount).toBe(0);
    await repo.setCommentStatus(comment.id, 'VISIBLE');
    await repo.setCommentStatus(comment.id, 'VISIBLE');
    expect((await repo.getPost(post.id))?.commentCount).toBe(1);
    await repo.setCommentStatus(comment.id, 'HIDDEN');
    expect(await repo.listComments(post.id, 'dev-a')).toEqual([]);
    expect((await repo.getPost(post.id))?.commentCount).toBe(0);
  });

  it('excludes rejected and hidden posts from candidates', async () => {
    const repo = makeCommunity();
    async function createPost(status: PostStatus) {
      return repo.createPost({ ...newPost, aiFlags: [], status });
    }
    const pending = await createPost('PENDING_REVIEW');
    const rejected = await createPost('REJECTED');
    const hidden = await createPost('HIDDEN');
    const candidates = await repo.listCandidates(since, 100);
    const ids = candidates.map((post) => post.id);
    expect(ids).toContain(pending.id);
    expect(ids).not.toContain(rejected.id);
    expect(ids).not.toContain(hidden.id);
  });

  it('does not count THANKS as a report and still allows AGREE from the same device', async () => {
    const repo = makeCommunity();
    const post = await repo.createPost({
      ...newPost, aiFlags: [], status: 'UNVERIFIED', clusterKey: 'thanks-cluster.example',
    });

    await repo.addComment({ postId: post.id, deviceHash: 'dev-a', quickReply: 'THANKS', status: 'VISIBLE' });
    const afterThanks = await repo.addReport(post.id, 'dev-a', 'ip-thanks', 'THANKS');
    expect(afterThanks.reportCount).toBe(0);
    expect((await repo.getPost(post.id))?.reportCount).toBe(0);
    expect(await repo.countReportsByCluster('thanks-cluster.example')).toBe(0);
    expect(await repo.recentReportIpHashes(post.id, since)).toEqual([]);

    const afterAgree = await repo.addReport(post.id, 'dev-a', 'ip-agree', 'AGREE');
    expect(afterAgree.reportCount).toBe(1);
    expect((await repo.getPost(post.id))?.reportCount).toBe(1);
    expect(await repo.countReportsByCluster('thanks-cluster.example')).toBe(1);
    expect(await repo.recentReportIpHashes(post.id, since)).toEqual(['ip-agree']);

    await expect(repo.addReport(post.id, 'dev-a', 'ip-repeat', 'SAME_CALL')).rejects.toBeInstanceOf(DuplicateReportError);
    const thanksAgain = await repo.addReport(post.id, 'dev-a', 'ip-thanks-2', 'THANKS');
    expect(thanksAgain.reportCount).toBe(1);
    expect(await repo.recentReportIpHashes(post.id, since)).toEqual(['ip-agree']);
  });

  it('invalidates the saved summary when a visible comment leaves VISIBLE with five visible comments left', async () => {
    const repo = makeCommunity();
    const post = await repo.createPost({ ...newPost, aiFlags: [], status: 'UNVERIFIED' });
    const comments = [];
    for (let i = 0; i < 6; i += 1) {
      comments.push(await repo.addComment({
        postId: post.id,
        deviceHash: `dev-${i}`,
        body: i === 0 ? 'Chi tiết nhạy cảm cần ẩn sau khi duyệt.' : `Bình luận số ${i}.`,
        status: 'VISIBLE',
      }));
    }
    expect((await repo.getPost(post.id))?.commentCount).toBe(6);

    await repo.saveSummary({
      postId: post.id,
      summary: 'AI tóm tắt: Chi tiết nhạy cảm cần ẩn sau khi duyệt.',
      commentCountAt: 6,
      createdAt: since,
    });
    expect(await repo.getSummary(post.id)).not.toBeNull();

    await repo.setCommentStatus(comments[0].id, 'HIDDEN');
    expect((await repo.getPost(post.id))?.commentCount).toBe(5);
    expect(await repo.getSummary(post.id)).toBeNull();

    const refreshed = {
      postId: post.id,
      summary: 'AI tóm tắt mới sau khi ẩn bình luận.',
      commentCountAt: 5,
      createdAt: since,
    };
    await repo.saveSummary(refreshed);
    await repo.setCommentStatus(comments[1].id, 'PENDING_REVIEW');
    expect((await repo.getPost(post.id))?.commentCount).toBe(4);
    expect(await repo.getSummary(post.id)).toBeNull();

    await repo.saveSummary(refreshed);
    await repo.setCommentStatus(comments[1].id, 'VISIBLE');
    expect(await repo.getSummary(post.id)).toEqual(refreshed);
  });
});

describe('shared domain errors across route bundles (409 not 500)', () => {
  it('recognises an error thrown by another bundle copy of the class by name', async () => {
    // Giả lập lớp lỗi bị nhân bản ở bundle khác: khác danh tính lớp, cùng `name`.
    class ForeignDuplicate extends Error { constructor() { super('dup'); this.name = 'DuplicateReportError'; } }
    const foreign = new ForeignDuplicate();
    const { DuplicateReportError: Dup, PostNotPublicError } = await import('@/shared/db-interfaces');
    expect(foreign instanceof Dup).toBe(true);
    expect(new Dup() instanceof Dup).toBe(true);
    expect(new Dup().name).toBe('DuplicateReportError');
    expect(foreign instanceof PostNotPublicError).toBe(false);
    expect(new Error('x') instanceof Dup).toBe(false);
  });
});
