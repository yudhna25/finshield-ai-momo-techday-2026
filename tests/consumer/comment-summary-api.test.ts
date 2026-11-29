import { afterEach, describe, expect, it, vi } from 'vitest';
import { getCommunityDeps, handleGetSummary, handleListComments } from '@/app/api/community/_lib/handlers';
import { callDeepSeekJson } from '@/lib/ai/deepseek-client';
import { getServerRepos, resolveRuntimeHmacSecret } from '@/lib/db';
import { hashDeviceId } from '@/lib/community/device';
import { createSummaryService } from '@/lib/community/summary-service';
import { createInMemoryRepos } from '@/shared/in-memory-repos';

vi.mock('@/lib/ai/deepseek-client', () => ({ callDeepSeekJson: vi.fn() }));
vi.mock('@/lib/db', () => ({ getServerRepos: vi.fn(), resolveRuntimeHmacSecret: vi.fn() }));
const text = 'Thảo luận nhắc đến những trải nghiệm tương tự.';
const deviceId = 'summary-viewer-device';
const hmacSecret = 'synthetic-summary-test-secret';
const request = () => new Request('https://finshield.example/api/community/posts/id/summary');
let clock = Date.UTC(2026, 10, 29, 0);
async function fixture(count = 5) {
  clock += 120_000;
  const time = clock;
  const repos = createInMemoryRepos();
  const post = await repos.community.createPost({ title: 'Mẫu', body: 'Bài mẫu', typology: 'CHARITY_SCAM', status: 'UNVERIFIED', aiFlags: [], authorDeviceHash: 'author' });
  for (let i = 0; i < count; i++) await repos.community.addComment({ postId: post.id, deviceHash: 'dev', status: 'VISIBLE', body: 'Cùng gặp chuyện này.' });
  return { repos, post, hmacSecret, now: () => new Date(time), summaryService: createSummaryService() };
}
afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });

describe('optional summary endpoint', () => {
  it('never calls AI or reads summary snapshots from normal comments GET', async () => {
    const deps = await fixture();
    const summarize = vi.fn(async () => text);
    const read = vi.spyOn(deps.repos.community, 'readPublicSummarySnapshot');
    const body = await (await handleListComments(deps.post.id, undefined, { ...deps, summarize })).json();
    expect(body.comments).toHaveLength(5);
    expect(body).not.toHaveProperty('summary');
    expect(summarize).not.toHaveBeenCalled();
    expect(read).not.toHaveBeenCalled();
  });

  it('rejects overlong post IDs before repository access', async () => {
    const deps = await fixture();
    const read = vi.spyOn(deps.repos.community, 'readPublicSummarySnapshot');
    expect((await handleGetSummary('x'.repeat(129), deps, request())).status).toBe(400);
    expect(read).not.toHaveBeenCalled();
  });

  it('does not include private pending comments and reuses an unchanged validated summary', async () => {
    const deps = await fixture();
    await deps.repos.community.addComment({ postId: deps.post.id, deviceHash: hashDeviceId(deviceId, hmacSecret), status: 'PENDING_REVIEW', body: 'PRIVATE' });
    const summarize = vi.fn(async (comments) => {
      expect(comments).toHaveLength(5);
      expect(JSON.stringify(comments)).not.toContain('PRIVATE');
      return text;
    });
    for (let i = 0; i < 2; i++) {
      const response = await handleGetSummary(deps.post.id, { ...deps, summarize }, request());
      expect(await response.json()).toEqual({ summary: text });
      expect(response.headers.get('cache-control')).toBe('no-store');
    }
    expect(summarize).toHaveBeenCalledTimes(1);
    expect((await (await handleListComments(deps.post.id, deviceId, deps)).json()).comments).toHaveLength(6);
  });

  it('rate-limits optional requests before provider calls and leaves comments usable', async () => {
    const deps = await fixture();
    const summarize = vi.fn(async () => text);
    for (let i = 0; i < 6; i++) expect((await handleGetSummary(deps.post.id, { ...deps, summarize }, request())).status).toBe(200);
    const response = await handleGetSummary(deps.post.id, { ...deps, summarize }, request());
    expect(response.status).toBe(429);
    expect(response.headers.get('retry-after')).toBeTruthy();
    expect(summarize).toHaveBeenCalledTimes(1);
    expect((await handleListComments(deps.post.id, undefined, deps)).status).toBe(200);
  });

  it('returns 404 from the fresh atomic final snapshot after parent moderation', async () => {
    const deps = await fixture();
    const response = await handleGetSummary(deps.post.id, { ...deps, summarize: async () => {
      await deps.repos.community.setPostStatus(deps.post.id, 'HIDDEN'); return text;
    } }, request());
    expect(response.status).toBe(404);
    expect(await response.json()).not.toHaveProperty('summary');
  });

  it('uses the quota-reserving provider client with strict themes and mock/key gating', async () => {
    const deps = await fixture();
    vi.mocked(getServerRepos).mockReturnValue(deps.repos as ReturnType<typeof getServerRepos>);
    vi.mocked(resolveRuntimeHmacSecret).mockReturnValue(hmacSecret);
    vi.stubEnv('DEEPSEEK_API_KEY', 'synthetic-key'); vi.stubEnv('USE_MOCK_AI', 'false');
    vi.mocked(callDeepSeekJson).mockResolvedValue({ data: { themes: ['SIMILAR_EXPERIENCES'] }, usage: { inputTokens: 0, outputTokens: 0, cachedTokens: 0 }, estimatedCostVnd: 0, imageUsed: false });
    const live = { ...getCommunityDeps(), now: deps.now, summaryService: deps.summaryService };
    expect(await (await handleGetSummary(deps.post.id, live, request())).json()).toEqual({ summary: text });
    expect(callDeepSeekJson).toHaveBeenCalledTimes(1);
    vi.mocked(callDeepSeekJson).mockClear();
    for (const disabled of ['mock', 'key']) {
      vi.stubEnv('USE_MOCK_AI', disabled === 'mock' ? 'true' : 'false');
      vi.stubEnv('DEEPSEEK_API_KEY', disabled === 'key' ? '' : 'synthetic-key');
      expect(await (await handleGetSummary(deps.post.id, { ...getCommunityDeps(), now: deps.now, summaryService: createSummaryService() }, request())).json()).toEqual({});
      expect(callDeepSeekJson).not.toHaveBeenCalled();
    }
  });
});
