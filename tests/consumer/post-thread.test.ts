import { describe, expect, it, vi } from 'vitest';
import { CommunityApiError, type CommunityFeedPost } from '@/components/community/community-client';
import { createPostThreadController } from '@/components/community/post-thread';

const post: CommunityFeedPost = { id: 'post', title: 'Mẫu', body: 'Bài mẫu', typology: 'CHARITY_SCAM', status: 'UNVERIFIED', aiFlags: [], reportCount: 0, commentCount: 5, isSeed: true, createdAt: '2026-11-29' };
const comment = { id: 'comment', postId: 'post', body: 'Cẩn thận.', status: 'VISIBLE' as const, createdAt: '2026-11-29' };
const summary = 'Thảo luận nhắc đến những trải nghiệm tương tự.';
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}
function fixture() {
  const api = { fetchPost: vi.fn(async () => post), fetchComments: vi.fn(async () => [comment]), fetchSummary: vi.fn(async (): Promise<string | undefined> => summary) };
  return { api, thread: createPostThreadController(api) };
}
const settle = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };

describe('post thread optional-summary state', () => {
  it('preserves the author rejection view without fetching comments or summary', async () => {
    const { api, thread } = fixture();
    api.fetchPost.mockResolvedValueOnce({ ...post, status: 'REJECTED', rejectReason: 'NO_EVIDENCE' });
    await thread.load('post'); await settle();
    expect(thread.getSnapshot().post?.status).toBe('REJECTED');
    expect(api.fetchComments).not.toHaveBeenCalled();
    expect(api.fetchSummary).not.toHaveBeenCalled();
  });
  it('shows loaded post and then comments while the optional summary is still pending', async () => {
    const { api, thread } = fixture();
    const comments = deferred<typeof comment[]>(); const pending = deferred<string | undefined>();
    api.fetchComments.mockReturnValue(comments.promise); api.fetchSummary.mockReturnValue(pending.promise);
    await thread.load('post');
    expect(thread.getSnapshot()).toMatchObject({ loading: false, post, comments: [], summary: undefined });
    comments.resolve([comment]); await settle();
    expect(thread.getSnapshot()).toMatchObject({ loading: false, post, comments: [comment], summary: undefined });
    pending.resolve(summary); await settle();
    expect(thread.getSnapshot().summary).toBe(summary);
  });

  it.each(['post', 'comments', 'summary', 'text', 'quick'] as const)('invalidates all loaded data on active %s 404', async (path) => {
    const { api, thread } = fixture();
    await thread.load('post'); await settle();
    expect(thread.getSnapshot().summary).toBe(summary);
    const error = new CommunityApiError(404, 'Không tìm thấy bài đăng.');
    if (path === 'text' || path === 'quick') await thread.run(async () => { throw error; });
    else {
      api[path === 'post' ? 'fetchPost' : path === 'comments' ? 'fetchComments' : 'fetchSummary'].mockRejectedValueOnce(error);
      await thread.load('post'); await settle();
    }
    expect(thread.getSnapshot()).toMatchObject({ post: null, comments: [], summary: undefined, loading: false, notFound: true });
  });

  it('keeps the thread on summary throttling and ordinary network failure', async () => {
    const { api, thread } = fixture();
    await thread.load('post'); await settle();
    api.fetchSummary.mockRejectedValueOnce(new CommunityApiError(429, 'Chậm lại.'));
    await thread.load('post'); await settle();
    expect(thread.getSnapshot()).toMatchObject({ post, comments: [comment], summary: undefined, notFound: false });
    api.fetchComments.mockRejectedValueOnce(new Error('offline'));
    api.fetchSummary.mockRejectedValueOnce(new Error('offline'));
    await thread.load('post'); await settle();
    expect(thread.getSnapshot()).toMatchObject({ post, comments: [comment], summary: undefined, notFound: false });
    await expect(thread.run(async () => { throw new Error('offline'); })).rejects.toThrow('offline');
    expect(thread.getSnapshot().notFound).toBe(false);
  });

  it('clears an already loaded summary on a regular action failure', async () => {
    const { thread } = fixture();
    await thread.load('post'); await settle();
    expect(thread.getSnapshot().summary).toBe(summary);
    await expect(thread.run(async () => { throw new Error('offline'); })).rejects.toThrow('offline');
    expect(thread.getSnapshot()).toMatchObject({ post, comments: [comment], summary: undefined, notFound: false });
  });

  it('does not restore a late summary after comments fail', async () => {
    const { api, thread } = fixture();
    const pending = deferred<string | undefined>();
    api.fetchSummary.mockReturnValue(pending.promise);
    api.fetchComments.mockRejectedValueOnce(new Error('offline'));
    await thread.load('post'); await settle();
    pending.resolve(summary); await settle();
    expect(thread.getSnapshot()).toMatchObject({ post, summary: undefined, notFound: false });
  });

  it('ignores stale summary and action completions after route changes or unmount', async () => {
    const { api, thread } = fixture();
    const stale = deferred<string | undefined>(); const oldAction = deferred<void>();
    api.fetchSummary.mockReturnValueOnce(stale.promise);
    await thread.load('post');
    const action = thread.run(() => oldAction.promise);
    api.fetchPost.mockResolvedValueOnce({ ...post, id: 'other' });
    await thread.load('other'); await settle();
    stale.resolve('STALE PRIVATE TEXT'); oldAction.reject(new CommunityApiError(404, 'Old post hidden'));
    await action; await settle();
    expect(thread.getSnapshot()).toMatchObject({ post: { id: 'other' }, summary, notFound: false });
    const afterUnmount = deferred<string | undefined>(); api.fetchSummary.mockReturnValueOnce(afterUnmount.promise);
    await thread.load('other'); thread.dispose();
    afterUnmount.resolve('LATE RESULT'); await settle();
    expect(thread.getSnapshot().summary).toBeUndefined();
  });

  it('applies an action moderation 404 after the same post has reloaded', async () => {
    const { thread } = fixture();
    await thread.load('post'); await settle();
    const write = deferred<typeof comment>();
    const action = thread.run(() => write.promise);
    await thread.load('post'); await settle();
    expect(thread.getSnapshot().summary).toBe(summary);
    write.reject(new CommunityApiError(404, 'Post hidden during write'));
    await action; await settle();
    expect(thread.getSnapshot()).toMatchObject({ post: null, comments: [], summary: undefined, notFound: true });
  });

  it('keeps successful writes and the composer completion guard valid across same-post reloads', async () => {
    const { thread } = fixture();
    await thread.load('post'); await settle();
    const lifetime = thread.getVersion();
    const write = deferred<typeof comment>();
    const action = thread.run(() => write.promise);
    await thread.load('post'); await settle();
    write.resolve({ ...comment, id: 'saved-comment' });
    expect(await action).toEqual({ ...comment, id: 'saved-comment' });
    expect(thread.isCurrent(lifetime)).toBe(true);
  });

  it('a late action 404 invalidates successful GETs still pending from a same-post reload', async () => {
    const { api, thread } = fixture();
    await thread.load('post'); await settle();
    const write = deferred<typeof comment>();
    const action = thread.run(() => write.promise);
    const nextPost = deferred<CommunityFeedPost>();
    api.fetchPost.mockReturnValueOnce(nextPost.promise);
    const reload = thread.load('post');
    write.reject(new CommunityApiError(404, 'Hidden'));
    await action;
    nextPost.resolve(post); await reload; await settle();
    expect(thread.getSnapshot()).toMatchObject({ post: null, comments: [], summary: undefined, notFound: true });
  });

  it('uses load ordering for GET data but lifetime ordering for authoritative GET 404s', async () => {
    const { api, thread } = fixture();
    await thread.load('post'); await settle();
    const older = deferred<CommunityFeedPost>();
    api.fetchPost.mockReturnValueOnce(older.promise);
    const first = thread.load('post');
    await thread.load('post'); await settle();
    older.reject(new CommunityApiError(404, 'Hidden parent'));
    await first; await settle();
    expect(thread.getSnapshot()).toMatchObject({ post: null, comments: [], summary: undefined, notFound: true });
  });

  it('does not replace the latest GET with an older successful same-post response', async () => {
    const { api, thread } = fixture();
    const older = deferred<CommunityFeedPost>();
    api.fetchPost.mockReturnValueOnce(older.promise);
    const first = thread.load('post');
    api.fetchPost.mockResolvedValueOnce({ ...post, title: 'Latest title' });
    await thread.load('post'); await settle();
    older.resolve({ ...post, title: 'Older title' }); await first; await settle();
    expect(thread.getSnapshot().post?.title).toBe('Latest title');
  });

  it('drops successful writes after disposal or navigation away and back to the same ID', async () => {
    const { api, thread } = fixture();
    await thread.load('post'); await settle();
    const old = deferred<typeof comment>(); const action = thread.run(() => old.promise);
    api.fetchPost.mockResolvedValueOnce({ ...post, id: 'other' });
    await thread.load('other'); await thread.load('post');
    old.resolve(comment); expect(await action).toBeUndefined();
    const unmounted = deferred<typeof comment>(); const pending = thread.run(() => unmounted.promise);
    thread.dispose(); unmounted.resolve(comment); expect(await pending).toBeUndefined();
  });
});
