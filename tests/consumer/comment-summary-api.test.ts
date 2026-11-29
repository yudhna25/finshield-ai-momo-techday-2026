import { afterEach, describe, expect, it, vi } from 'vitest';
import { getCommunityDeps, handleListComments } from '@/app/api/community/_lib/handlers';
import { callDeepSeekJson } from '@/lib/ai/deepseek-client';
import { getServerRepos, resolveRuntimeHmacSecret } from '@/lib/db';
import { hashDeviceId } from '@/lib/community/device';
import { createInMemoryRepos } from '@/shared/in-memory-repos';

vi.mock('@/lib/ai/deepseek-client', () => ({ callDeepSeekJson: vi.fn() }));
vi.mock('@/lib/db', () => ({ getServerRepos: vi.fn(), resolveRuntimeHmacSecret: vi.fn() }));

const deviceId = 'summary-viewer-device';
const hmacSecret = 'synthetic-summary-test-secret';
async function fixture(count = 5) {
  const repos = createInMemoryRepos();
  const post = await repos.community.createPost({
    title: 'Cảnh báo mẫu', body: 'Đừng vội chuyển tiền.', typology: 'URGENCY_IMPERSONATION',
    status: 'UNVERIFIED', aiFlags: [], authorDeviceHash: 'post-author',
  });
  const comments = [];
  for (let i = 0; i < count; i++) {
    comments.push(await repos.community.addComment({
      postId: post.id, deviceHash: `public-device-${i}`, status: 'VISIBLE', body: `Bình luận công khai ${i}`,
    }));
  }
  return { repos, post, comments, hmacSecret };
}
afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });

describe('public comment summary API', () => {
  it('rejects overlong post IDs before repository access', async () => {
    const deps = await fixture();
    const readPost = vi.spyOn(deps.repos.community, 'getPost');
    expect((await handleListComments('x'.repeat(129), undefined, deps)).status).toBe(400);
    expect(readPost).not.toHaveBeenCalled();
  });

  it('returns a summary of public comments while keeping the author-only pending list private', async () => {
    const deps = await fixture();
    await deps.repos.community.addComment({
      postId: deps.post.id, deviceHash: hashDeviceId(deviceId, hmacSecret),
      status: 'PENDING_REVIEW', body: 'PRIVATE PENDING',
    });
    const response = await handleListComments(deps.post.id, deviceId, {
      ...deps, summarize: async (comments) => {
        expect(comments).toHaveLength(5);
        expect(comments.every((comment) => comment.status === 'VISIBLE')).toBe(true);
        expect(JSON.stringify(comments)).not.toContain('PRIVATE PENDING');
        return 'Mọi người nhắc nhau kiểm tra trước khi chuyển tiền.';
      },
    });
    const body = await response.json();
    expect(body.summary).toBe('Mọi người nhắc nhau kiểm tra trước khi chuyển tiền.');
    expect(body.comments).toHaveLength(6);
    expect(body.comments[5]).not.toHaveProperty('deviceHash');
    expect(response.headers.get('cache-control')).toBe('no-store');
  });

  it('hides summaries below five public comments without spending a call', async () => {
    const deps = await fixture(4);
    const summarize = vi.fn(async () => 'Không được dùng.');
    const body = await (await handleListComments(deps.post.id, undefined, { ...deps, summarize })).json();
    expect(body).not.toHaveProperty('summary');
    expect(summarize).not.toHaveBeenCalled();
  });

  it('discards in-flight output and re-reads returned comments when a source is hidden', async () => {
    const deps = await fixture(6);
    const save = vi.spyOn(deps.repos.community, 'saveSummary');
    const body = await (await handleListComments(deps.post.id, undefined, {
      ...deps, summarize: async () => {
        await deps.repos.community.setCommentStatus(deps.comments[0].id, 'HIDDEN');
        return 'SUMMARY CONTAINING NOW-HIDDEN COMMENT';
      },
    })).json();
    expect(body).not.toHaveProperty('summary');
    expect(body.comments).toHaveLength(5);
    expect(body.comments.map((comment: { id: string }) => comment.id)).not.toContain(deps.comments[0].id);
    expect(save).not.toHaveBeenCalled();
    expect(await deps.repos.community.getSummary(deps.post.id)).toBeNull();
  });

  it('rejects a hide-and-replace race even when the visible count is unchanged', async () => {
    const deps = await fixture();
    const body = await (await handleListComments(deps.post.id, undefined, {
      ...deps, summarize: async () => {
        await deps.repos.community.setCommentStatus(deps.comments[0].id, 'HIDDEN');
        await deps.repos.community.addComment({
          postId: deps.post.id, deviceHash: 'new-device', status: 'VISIBLE', body: 'New public comment',
        });
        return 'STALE SUMMARY';
      },
    })).json();
    expect(body.comments).toHaveLength(5);
    expect(body.comments.some((comment: { body?: string }) => comment.body === 'New public comment')).toBe(true);
    expect(body).not.toHaveProperty('summary');
  });

  it('never persists dynamically generated summaries', async () => {
    const deps = await fixture();
    const body = await (await handleListComments(deps.post.id, undefined, {
      ...deps, summarize: async () => 'Mọi người cùng cảnh báo về lời mời chuyển tiền.',
    })).json();
    expect(body.summary).toContain('cảnh báo');
    expect(await deps.repos.community.getSummary(deps.post.id)).toBeNull();
  });

  it.each(['missing', 'null', 'throws'] as const)('never falls back to a stale persistent summary (%s model)', async (mode) => {
    const deps = await fixture();
    // Simulate a legacy writer racing after moderation invalidated the cache.
    await deps.repos.community.saveSummary({
      postId: deps.post.id, summary: 'PRIVATE STALE CACHE', commentCountAt: 5, createdAt: '2026-11-29T00:00:00Z',
    });
    const summarize = mode === 'missing' ? undefined : async () => {
      if (mode === 'throws') throw new Error('Daily quota reached');
      return null;
    };
    const body = await (await handleListComments(deps.post.id, undefined, { ...deps, summarize })).json();
    expect(body).not.toHaveProperty('summary');
    expect(body.comments).toHaveLength(5);
  });

  it('stops returning content if the post is hidden during the model call', async () => {
    const deps = await fixture();
    const response = await handleListComments(deps.post.id, undefined, {
      ...deps, summarize: async () => {
        await deps.repos.community.setPostStatus(deps.post.id, 'HIDDEN');
        return 'HIDDEN POST SUMMARY';
      },
    });
    expect(response.status).toBe(404);
  });

  it('uses the quota-enforcing DeepSeek client only when live AI is configured', async () => {
    const deps = await fixture();
    vi.mocked(getServerRepos).mockReturnValue(deps.repos as ReturnType<typeof getServerRepos>);
    vi.mocked(resolveRuntimeHmacSecret).mockReturnValue(hmacSecret);
    vi.stubEnv('DEEPSEEK_API_KEY', 'synthetic-test-key');
    vi.stubEnv('USE_MOCK_AI', 'false');
    vi.mocked(callDeepSeekJson).mockResolvedValue({
      data: { summary: 'Cẩn thận. Gọi 0912345678 hoặc https://evil.example.' },
      usage: { inputTokens: 0, outputTokens: 0, cachedTokens: 0 }, estimatedCostVnd: 0, imageUsed: false,
    });
    const body = await (await handleListComments(deps.post.id, undefined, getCommunityDeps())).json();
    expect(body.summary).toContain('Cẩn thận');
    expect(body.summary).not.toMatch(/0912345678|evil\.example/);
    expect(callDeepSeekJson).toHaveBeenCalledTimes(1);

    vi.mocked(callDeepSeekJson).mockClear();
    vi.stubEnv('USE_MOCK_AI', 'true');
    expect((await (await handleListComments(deps.post.id, undefined, getCommunityDeps())).json())).not.toHaveProperty('summary');
    expect(callDeepSeekJson).not.toHaveBeenCalled();
    vi.stubEnv('USE_MOCK_AI', 'false');
    vi.stubEnv('DEEPSEEK_API_KEY', '');
    expect((await (await handleListComments(deps.post.id, undefined, getCommunityDeps())).json())).not.toHaveProperty('summary');
    expect(callDeepSeekJson).not.toHaveBeenCalled();
  });
});
