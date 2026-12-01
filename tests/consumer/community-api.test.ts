import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  handleAddComment,
  handleCreatePost,
  handleFeed,
  handleFlag,
  handleGetImage,
  handleGetPost,
  handleListComments,
  handleRemoveReport,
  handleReport,
  handleToggleReaction,
  recoverStagedCommunityPosts,
} from '@/app/api/community/_lib/handlers';
import { GET as getPostRoute } from '@/app/api/community/posts/[id]/route';
import { POST as createPostRoute } from '@/app/api/community/posts/route';
import { callDeepSeekJson } from '@/lib/ai/deepseek-client';
import { getServerRepos, resolveRuntimeHmacSecret } from '@/lib/db';
import { createInMemoryRepos } from '@/shared/in-memory-repos';

vi.mock('@/lib/ai/deepseek-client', () => ({ callDeepSeekJson: vi.fn() }));
vi.mock('@/lib/db', () => ({ getServerRepos: vi.fn(), resolveRuntimeHmacSecret: vi.fn() }));

const author = 'synthetic-author-a';
const viewer = 'synthetic-viewer-a';
const hmacSecret = 'synthetic-community-api-key';
const input = {
  deviceId: author,
  title: 'Tin nhắn chuyển tiền',
  body: 'Họ yêu cầu mình chuyển khoản trước.',
  typology: 'URGENCY_IMPERSONATION',
} as const;

function makeDeps() {
  return {
    repos: createInMemoryRepos(),
    hmacSecret,
    classify: vi.fn(async (): Promise<{ flags: string[] }> => ({ flags: [] })),
  };
}

function mockRouteRepos(repos: ReturnType<typeof createInMemoryRepos>) {
  vi.mocked(getServerRepos).mockReturnValue({
    ...repos, alerts: { ...repos.alerts, getByVerdictId: vi.fn() },
  });
  vi.mocked(resolveRuntimeHmacSecret).mockReturnValue(hmacSecret);
}

function postRequest(body: unknown, ip?: string) {
  return new Request('https://finshield.example/api/community/posts', {
    method: 'POST',
    headers: ip ? { 'x-vercel-forwarded-for': ip } : undefined,
    body: JSON.stringify(body),
  });
}

async function createPost(deps: ReturnType<typeof makeDeps>) {
  const response = await handleCreatePost(input, deps);
  expect(response.status).toBe(201);
  return (await response.json()).post;
}

afterEach(() => vi.unstubAllEnvs());

describe('community API', () => {
  it('creates an UNVERIFIED post and one ops alert', async () => {
    const deps = makeDeps();
    const upsertAlert = vi.spyOn(deps.repos.alerts, 'upsertAlert');
    const response = await handleCreatePost({
      ...input,
      body: 'Nguyễn Minh Ví hẹn mình tại 8A Lối Mẫu. Họ gửi số 0912.345.678.',
      sourceVerdictId: '00112233-4455-4677-8899-aabbccddeeff',
    }, deps);
    const { post } = await response.json();

    expect(response.status).toBe(201);
    expect(post).toMatchObject({ status: 'UNVERIFIED', title: input.title, reportCount: 0 });
    expect(post).not.toHaveProperty('authorDeviceHash');
    const stored = await deps.repos.community.getPost(post.id);
    expect(stored?.body).not.toMatch(/Nguyễn Minh Ví|8A Lối Mẫu|0912\.345\.678/);
    expect(upsertAlert).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      verdictId: post.id, source: 'USER_REPORT', userReported: true,
    }));
    expect((await deps.repos.alerts.listAlerts()).filter((alert) => alert.verdictId === post.id)).toHaveLength(1);
  });

  it('rejects a second agree from the same device', async () => {
    const deps = makeDeps();
    const post = await createPost(deps);
    const request = postRequest({});
    const agree = () => handleReport(post.id, { deviceId: viewer, kind: 'AGREE' }, deps, request);
    expect((await agree()).status).toBe(200);
    expect((await agree()).status).toBe(409);
    expect((await deps.repos.community.getPost(post.id))?.reportCount).toBe(1);
  });

  it('lets a device undo its agree, then agree again; undo is idempotent', async () => {
    const deps = makeDeps();
    const post = await createPost(deps);
    const request = postRequest({});
    const agree = () => handleReport(post.id, { deviceId: viewer, kind: 'AGREE' }, deps, request);
    const undo = () => handleRemoveReport(post.id, { deviceId: viewer }, deps, request);
    await agree();
    const undone = await undo();
    expect(undone.status).toBe(200);
    expect(await undone.json()).toEqual({ reportCount: 0 });
    expect(await (await undo()).json()).toEqual({ reportCount: 0 });
    expect((await agree()).status).toBe(200);
    expect((await deps.repos.community.getPost(post.id))?.reportCount).toBe(1);
    expect((await handleRemoveReport(post.id, {}, deps, request)).status).toBe(400);
  });

  it("a 'SAME_CALL' quick reply counts as an agree once", async () => {
    const deps = makeDeps();
    const post = await createPost(deps);
    deps.classify.mockClear();
    const reply = () => handleAddComment(post.id, { deviceId: viewer, quickReply: 'SAME_CALL' }, deps);
    expect((await reply()).status).toBe(201);
    expect((await reply()).status).toBe(201);
    expect((await handleAddComment(post.id, { deviceId: 'synthetic-thanks-a', quickReply: 'THANKS' }, deps)).status).toBe(201);
    expect(deps.classify).not.toHaveBeenCalled();
    expect(await deps.repos.community.getPost(post.id)).toMatchObject({ commentCount: 3, reportCount: 1 });
  });

  it('does not leak authorDeviceHash in the feed', async () => {
    const deps = makeDeps();
    const post = await createPost(deps);
    const result = await handleFeed({ deviceId: viewer }, deps);
    const { posts } = await result.json();
    expect(posts).toContainEqual(expect.objectContaining({ id: post.id }));
    expect(posts.every((item: object) => !Object.hasOwn(item, 'authorDeviceHash'))).toBe(true);
  });

  it('holds a post for review on the 5th distinct flag; analysts dismiss or restore', async () => {
    const deps = makeDeps();
    const post = await createPost(deps);
    const flag = (device: string) => handleFlag(post.id, { deviceId: device, reason: 'SPAM' }, deps, postRequest({}, `203.0.113.${device.length}`));
    for (let i = 1; i <= 4; i += 1) expect(await (await flag(`synthetic-flagger-${i}`)).json()).toEqual({ held: false });
    expect((await flag('synthetic-flagger-1')).status).toBe(409);
    expect(await (await flag('synthetic-flagger-5')).json()).toEqual({ held: true });
    expect(await deps.repos.community.getPost(post.id)).toMatchObject({ status: 'PENDING_REVIEW', flagCount: 5 });
    expect((await flag('synthetic-flagger-6')).status).toBe(404);
    expect((await deps.repos.community.listFlagReasons([post.id]))).toHaveLength(5);

    const moderate = (action: 'APPROVE' | 'HIDE' | 'RESTORE' | 'DISMISS') =>
      deps.repos.community.moderateWithAudit({ id: post.id, target: 'post', action });
    expect((await moderate('APPROVE')).outcome).toBe('updated');
    expect(await deps.repos.community.getPost(post.id)).toMatchObject({ status: 'UNVERIFIED', flagCount: 0 });
    expect(await deps.repos.community.listFlagReasons([post.id])).toEqual([]);
    expect((await moderate('DISMISS')).outcome).toBe('conflict');
    await flag('synthetic-flagger-7');
    expect((await moderate('DISMISS')).outcome).toBe('updated');
    expect((await moderate('APPROVE')).outcome).toBe('conflict');
    expect((await moderate('HIDE')).outcome).toBe('updated');
    expect((await moderate('APPROVE')).outcome).toBe('conflict');
    expect((await moderate('RESTORE')).outcome).toBe('updated');
    expect((await deps.repos.community.getPost(post.id))?.status).toBe('UNVERIFIED');
  });

  it('sends posts with images to review, stores severity, and serves images only once public', async () => {
    const deps = makeDeps();
    const jpeg = `data:image/jpeg;base64,${Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]).toString('base64')}`;
    const png = `data:image/jpeg;base64,${Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3, 4]).toString('base64')}`;
    expect((await handleCreatePost({ ...input, images: [png] }, deps)).status).toBe(400);
    const response = await handleCreatePost({ ...input, severity: 'SERIOUS', images: [jpeg] }, deps);
    const { post } = await response.json();
    expect(post).toMatchObject({ status: 'PENDING_REVIEW', severity: 'SERIOUS', imageCount: 1, aiFlags: ['HAS_IMAGES'] });
    const image = () => handleGetImage(post.id, '0', new Request('https://finshield.example/x'), deps);
    expect((await image()).status).toBe(404);
    await deps.repos.community.moderateWithAudit({ id: post.id, target: 'post', action: 'APPROVE' });
    const served = await image();
    expect(served.headers.get('content-type')).toBe('image/jpeg');
    expect([...new Uint8Array(await served.arrayBuffer())].slice(0, 3)).toEqual([0xff, 0xd8, 0xff]);
    expect((await handleGetImage(post.id, '3', new Request('https://finshield.example/x'), deps)).status).toBe(404);
    const discussion = (await (await handleCreatePost({ ...input, severity: 'DISCUSSION' }, deps)).json()).post;
    expect(discussion).toMatchObject({ status: 'UNVERIFIED', severity: 'DISCUSSION', imageCount: 0 });
  });

  it('gives each device a stable 4-char author tag', async () => {
    const deps = makeDeps();
    const first = await createPost(deps);
    const second = await createPost(deps);
    const other = (await (await handleCreatePost({ ...input, deviceId: 'synthetic-author-b' }, deps)).json()).post;
    expect(first.authorTag).toMatch(/^[0-9A-F]{4}$/);
    expect(second.authorTag).toBe(first.authorTag);
    expect(other.authorTag).not.toBe(first.authorTag);
  });

  it('limits the feed to 20 and ignores seen IDs after the first 200', async () => {
    const deps = makeDeps();
    const base = await createPost(deps);
    const candidates = Array.from({ length: 22 }, (_, index) => ({ ...base, authorDeviceHash: 'ab12', id: `candidate-${index}` }));
    const list = vi.spyOn(deps.repos.community, 'listCandidates').mockResolvedValue(candidates);
    const now = new Date('2026-11-30T00:00:00Z');
    const seen = [...Array.from({ length: 200 }, (_, index) => `unknown-${index}`), 'candidate-0'];
    const result = await handleFeed({ deviceId: viewer, seen }, { ...deps, now: () => now });
    const { posts } = await result.json();
    expect(list).toHaveBeenCalledWith('2026-10-31T00:00:00.000Z', expect.any(Number));
    expect(posts).toHaveLength(20);
    expect(posts[0].id).toBe('candidate-0');
  });

  it('returns 400 for an over-length title (121 chars)', async () => {
    const deps = makeDeps();
    expect((await handleCreatePost({ ...input, title: 'x'.repeat(121) }, deps)).status).toBe(400);
    expect(deps.classify).not.toHaveBeenCalled();
  });

  it('rejects post and comment text emptied by moderation before a write', async () => {
    const deps = makeDeps();
    const post = await createPost(deps);
    const invisible = '\u200b\u200d';
    expect((await handleCreatePost({ ...input, title: invisible }, deps)).status).toBe(400);
    expect((await handleCreatePost({ ...input, body: invisible }, deps)).status).toBe(400);
    expect((await handleAddComment(post.id, { deviceId: viewer, body: invisible }, deps)).status).toBe(400);
    expect(await deps.repos.community.listComments(post.id)).toEqual([]);
  });

  it('returns 429 after the post rate limit', async () => {
    const deps = makeDeps();
    vi.stubEnv('VERCEL', '1');
    mockRouteRepos(deps.repos);
    vi.mocked(callDeepSeekJson).mockResolvedValue({
      data: { flags: [] }, usage: { inputTokens: 0, outputTokens: 0, cachedTokens: 0 },
      estimatedCostVnd: 0, imageUsed: false,
    });
    const route = () => createPostRoute(postRequest(input, '192.0.2.45'));
    for (let n = 0; n < 5; n += 1) expect((await route()).status).toBe(201);
    const limited = await route();
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get('Retry-After'))).toBeGreaterThan(0);
    expect((await createPostRoute(postRequest(input, '192.0.2.46'))).status).toBe(201);
  });

  it('only shows a pending post to its author on the feed and detail route', async () => {
    const deps = makeDeps();
    deps.classify.mockRejectedValue(new Error('Synthetic quota failure'));
    const { post } = await (await handleCreatePost(input, deps)).json();
    expect(post.status).toBe('PENDING_REVIEW');
    const publicFeed = await (await handleFeed({ deviceId: viewer }, deps)).json();
    const authorFeed = await (await handleFeed({ deviceId: author }, deps)).json();
    expect(publicFeed.posts).not.toContainEqual(expect.objectContaining({ id: post.id }));
    expect(authorFeed.posts).toContainEqual(expect.objectContaining({ id: post.id }));

    mockRouteRepos(deps.repos);
    const context = { params: Promise.resolve({ id: post.id }) };
    const url = `https://finshield.example/api/community/posts/${post.id}`;
    expect((await getPostRoute(new Request(url), context)).status).toBe(404);
    const detail = await getPostRoute(new Request(url, { headers: { 'x-finshield-device': author } }), context);
    expect(detail.status).toBe(200);
    expect(detail.headers.get('Cache-Control')).toBe('no-store');
    expect((await detail.json()).post).not.toHaveProperty('authorDeviceHash');
  });

  it('blocks an AI-flagged comment with a reason and stores nothing', async () => {
    const deps = makeDeps();
    const post = await createPost(deps);
    deps.classify.mockImplementation(async () => ({ flags: ['INSULT'] }));
    const response = await handleAddComment(post.id, { deviceId: 'synthetic-private-a', body: 'Đồ ngốc.' }, deps);
    expect(response.status).toBe(422);
    expect((await response.json()).error).toContain('xúc phạm');
    expect(await (await handleListComments(post.id, 'synthetic-private-a', deps)).json()).toEqual({ comments: [] });
  });

  it('publishes a comment when the AI layer is unavailable, with personal data masked', async () => {
    const deps = makeDeps();
    const post = await createPost(deps);
    deps.classify.mockImplementation(async () => { throw new Error('down'); });
    const response = await handleAddComment(post.id, { deviceId: viewer, body: 'Gọi 0912345678 hỏi thử.' }, deps);
    expect(response.status).toBe(201);
    const { comment } = await response.json();
    expect(comment).toMatchObject({ status: 'VISIBLE', authorTag: expect.stringMatching(/^[0-9A-F]{4}$/) });
    expect(comment.body).not.toContain('0912345678');
    expect(comment).not.toHaveProperty('deviceHash');
  });

  it('threads replies one level deep and toggles reactions per device', async () => {
    const deps = makeDeps();
    const post = await createPost(deps);
    const add = async (deviceId: string, body: string, parentId?: string) =>
      (await (await handleAddComment(post.id, { deviceId, body, ...(parentId ? { parentId } : {}) }, deps)).json()).comment;
    const root = await add(viewer, 'Mình cũng bị gọi.');
    const reply = await add(author, 'Cảm ơn bạn.', root.id);
    const nested = await add(viewer, 'Không có chi.', reply.id);
    expect(reply.parentId).toBe(root.id);
    expect(nested.parentId).toBe(root.id);
    expect((await handleAddComment(post.id, { deviceId: viewer, body: 'x', parentId: 'missing' }, deps)).status).toBe(404);
    expect((await handleAddComment(post.id, { deviceId: viewer, quickReply: 'THANKS', parentId: root.id }, deps)).status).toBe(400);

    const req = () => new Request('https://finshield.example/api/community/comments/x/reactions', { method: 'POST' });
    const toggle = async (deviceId: string, emoji: string) =>
      (await (await handleToggleReaction(root.id, { deviceId, emoji }, deps, req())).json()).reactions;
    expect(await toggle(viewer, 'LOVE')).toEqual({ LOVE: 1 });
    expect(await toggle(author, 'LOVE')).toEqual({ LOVE: 2 });
    expect(await toggle(author, 'PRAY')).toEqual({ LOVE: 2, PRAY: 1 });
    expect(await toggle(viewer, 'LOVE')).toEqual({ LOVE: 1, PRAY: 1 });
    expect((await handleToggleReaction(root.id, { deviceId: viewer, emoji: 'NOPE' }, deps, req())).status).toBe(400);
    expect((await handleToggleReaction('missing', { deviceId: viewer, emoji: 'LIKE' }, deps, req())).status).toBe(404);

    const { comments } = await (await handleListComments(post.id, author, deps)).json();
    expect(comments.find((c: { id: string }) => c.id === root.id)).toMatchObject({ reactions: { LOVE: 1, PRAY: 1 }, myReactions: ['LOVE', 'PRAY'] });
    expect(comments.find((c: { id: string }) => c.id === reply.id)).toMatchObject({ reactions: {}, myReactions: [] });
  });

  it('enforces a rolling ten comments per hour per device', async () => {
    const deps = makeDeps();
    const post = await createPost(deps);
    const deviceId = 'synthetic-comment-cap';
    const now = new Date('2026-11-29T12:00:00Z');
    const reply = (device: string, at: Date) => handleAddComment(post.id,
      { deviceId: device, quickReply: 'THANKS' }, { ...deps, now: () => at });
    for (let i = 0; i < 10; i += 1) expect((await reply(deviceId, now)).status).toBe(201);
    expect((await reply(deviceId, new Date(now.getTime() + 59 * 60_000))).status).toBe(429);
    expect((await reply('synthetic-other-cap', now)).status).toBe(201);
    expect((await reply(deviceId, new Date(now.getTime() + 60 * 60_000))).status).toBe(201);
  });

  it('omits clusterKey and authorDeviceHash from create, feed, and detail responses while keeping clusterKey stored', async () => {
    const deps = makeDeps();
    const createRes = await handleCreatePost({ ...input, account: '1903 6543 2109 88' }, deps);
    expect(createRes.status).toBe(201);
    const { post: created } = await createRes.json();

    const stored = await deps.repos.community.getPost(created.id);
    expect(stored?.clusterKey).toMatch(/^[a-f0-9]{64}$/);
    expect(stored?.authorDeviceHash).toMatch(/^[a-f0-9]{64}$/);

    const feedRes = await handleFeed({ deviceId: viewer }, deps);
    const { posts } = await feedRes.json();
    const fromFeed = posts.find((item: { id: string }) => item.id === created.id);

    const detailRes = await handleGetPost(created.id, viewer, deps);
    expect(detailRes.status).toBe(200);
    const { post: fromDetail } = await detailRes.json();

    for (const payload of [created, fromFeed, fromDetail]) {
      expect(payload).toBeDefined();
      expect(payload.maskedAccount).toBe('***0988');
      expect(Object.hasOwn(payload, 'clusterKey')).toBe(false);
      expect(Object.hasOwn(payload, 'authorDeviceHash')).toBe(false);
    }
  });

  it('enforces ten comments per hour per device across separate handler modules sharing the same repo', async () => {
    const deps = makeDeps();
    const post = await createPost(deps);
    const deviceId = 'synthetic-cross-proc-cap';
    const now = new Date('2026-11-29T14:00:00Z');
    for (let i = 0; i < 10; i += 1) {
      expect((await handleAddComment(post.id, { deviceId, quickReply: 'THANKS' }, { ...deps, now: () => now })).status).toBe(201);
    }

    vi.resetModules();
    const reloaded = await import('@/app/api/community/_lib/handlers');
    deps.classify.mockClear();
    const blocked = await reloaded.handleAddComment(
      post.id,
      { deviceId, body: 'Bình luận thứ mười một từ tiến trình khác.' },
      { ...deps, now: () => new Date(now.getTime() + 30 * 60_000) },
    );
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get('Retry-After'))).toBeGreaterThan(0);
    expect(deps.classify).not.toHaveBeenCalled();
  });

  it('keeps a new post hidden until the ops alert is stored and leaves it hidden when alert write fails', async () => {
    const deps = makeDeps();
    let visibleDuringAlertWrite = false;
    vi.spyOn(deps.repos.alerts, 'upsertAlert').mockImplementationOnce(async (alertInput) => {
      const feed = await (await handleFeed({ deviceId: viewer }, deps)).json();
      const authorFeed = await (await handleFeed({ deviceId: author }, deps)).json();
      const detail = await handleGetPost(alertInput.verdictId, author, deps);
      visibleDuringAlertWrite = feed.posts.some((item: { id: string }) => item.id === alertInput.verdictId)
        || authorFeed.posts.some((item: { id: string }) => item.id === alertInput.verdictId)
        || detail.status === 200;
      throw new Error('Synthetic alert write failure');
    });
    vi.spyOn(deps.repos.community, 'setPostStatus').mockRejectedValueOnce(new Error('Synthetic compensating hide failure'));

    const res = await handleCreatePost(input, deps);
    expect(res.status).toBe(503);
    expect(visibleDuringAlertWrite).toBe(false);
    const feed = await (await handleFeed({ deviceId: author }, deps)).json();
    expect(feed.posts.some((item: { title: string }) => item.title === input.title)).toBe(false);
    expect((await deps.repos.community.listForReview(50)).some((item) => item.title === input.title)).toBe(false);
  });

  it('recovers a staged post whose ops alert was saved before an interruption during publish', async () => {
    const deps = makeDeps();
    vi.spyOn(deps.repos.community, 'publishPost').mockRejectedValueOnce(new Error('Synthetic publish interruption'));
    const failed = await handleCreatePost(input, deps);
    expect(failed.status).toBe(503);

    const stagedBefore = await deps.repos.community.listStagedPosts();
    expect(stagedBefore).toHaveLength(1);
    expect(stagedBefore[0].status).toBe('HIDDEN');
    expect(stagedBefore[0].reviewedAt).toBeUndefined();

    const orphan = await deps.repos.community.createPost({
      title: 'Bản nháp mồ côi', body: 'Không có cảnh báo Ops.', typology: 'PHISHING_QR_URL',
      status: 'HIDDEN', aiFlags: [], authorDeviceHash: 'synthetic-orphan',
    });

    const recovered = await recoverStagedCommunityPosts(deps.repos, { staleBeforeMs: 0 });
    expect(recovered.published).toEqual([stagedBefore[0].id]);
    expect(recovered.closed).toEqual([orphan.id]);

    const published = await deps.repos.community.getPost(stagedBefore[0].id);
    expect(published).toMatchObject({ status: 'UNVERIFIED' });
    expect(published?.reviewedAt).toBeUndefined();
    expect((await handleGetPost(stagedBefore[0].id, viewer, deps)).status).toBe(200);
    expect((await deps.repos.community.getPost(orphan.id))?.status).toBe('HIDDEN');
    expect((await deps.repos.community.getPost(orphan.id))?.reviewedAt).toBeDefined();
    expect(await deps.repos.community.listStagedPosts()).toEqual([]);

    // A feed pass leaves a freshly interrupted draft alone, then recovers it once it is stale.
    vi.spyOn(deps.repos.community, 'publishPost').mockRejectedValueOnce(new Error('Second synthetic interruption'));
    expect((await handleCreatePost({ ...input, title: 'Bài tự phục hồi' }, deps)).status).toBe(503);
    const freshFeed = await (await handleFeed({ deviceId: viewer }, deps)).json();
    expect(freshFeed.posts.some((item: { title: string }) => item.title === 'Bài tự phục hồi')).toBe(false);
    const later = new Date(Date.now() + 61_000);
    const feedRes = await handleFeed({ deviceId: viewer }, { ...deps, now: () => later });
    const { posts } = await feedRes.json();
    expect(posts).toContainEqual(expect.objectContaining({ title: 'Bài tự phục hồi', status: 'UNVERIFIED' }));
  });

  it('returns 201 without a duplicate when a recovery pass publishes the draft mid-create', async () => {
    const deps = makeDeps();
    const upsertAlert = deps.repos.alerts.upsertAlert.bind(deps.repos.alerts);
    vi.spyOn(deps.repos.alerts, 'upsertAlert').mockImplementationOnce(async (alertInput) => {
      const alert = await upsertAlert(alertInput);
      // A concurrent feed request runs the recovery pass and publishes the staged draft.
      await recoverStagedCommunityPosts(deps.repos, { staleBeforeMs: 0 });
      return alert;
    });

    const res = await handleCreatePost(input, deps);
    expect(res.status).toBe(201);
    const { post } = await res.json();
    expect(post.status).toBe('UNVERIFIED');

    const candidates = await deps.repos.community.listCandidates(new Date(0).toISOString(), 100);
    expect(candidates.filter((item) => item.title === input.title)).toHaveLength(1);
    expect((await deps.repos.alerts.listAlerts()).filter((alert) => alert.verdictId === post.id)).toHaveLength(1);
  });

  it('returns 201 without a duplicate when a recovery pass publishes an AI-flagged draft mid-create', async () => {
    const deps = makeDeps();
    deps.classify.mockResolvedValue({ flags: ['INSULT'] });
    const upsertAlert = deps.repos.alerts.upsertAlert.bind(deps.repos.alerts);
    vi.spyOn(deps.repos.alerts, 'upsertAlert').mockImplementationOnce(async (alertInput) => {
      const alert = await upsertAlert(alertInput);
      // A concurrent feed request runs the recovery pass and publishes the staged draft.
      await recoverStagedCommunityPosts(deps.repos, { staleBeforeMs: 0 });
      return alert;
    });

    const res = await handleCreatePost(input, deps);
    expect(res.status).toBe(201);
    const { post } = await res.json();
    expect(post.status).toBe('PENDING_REVIEW');

    const candidates = await deps.repos.community.listCandidates(new Date(0).toISOString(), 100);
    expect(candidates.filter((item) => item.title === input.title)).toHaveLength(1);
    expect((await deps.repos.alerts.listAlerts()).filter((alert) => alert.verdictId === post.id)).toHaveLength(1);
  });

  it('omits sourceVerdictId from create, feed, and detail responses and exposes only a fromCheck flag', async () => {
    const deps = makeDeps();
    const sourceVerdictId = '00112233-4455-4677-8899-aabbccddeeff';
    const createRes = await handleCreatePost({ ...input, sourceVerdictId }, deps);
    expect(createRes.status).toBe(201);
    const { post: created } = await createRes.json();

    const { posts } = await (await handleFeed({ deviceId: viewer }, deps)).json();
    const fromFeed = posts.find((item: { id: string }) => item.id === created.id);
    const detailRes = await handleGetPost(created.id, viewer, deps);
    expect(detailRes.status).toBe(200);
    const { post: fromDetail } = await detailRes.json();

    for (const payload of [created, fromFeed, fromDetail]) {
      expect(payload).toBeDefined();
      expect(Object.hasOwn(payload, 'sourceVerdictId')).toBe(false);
      expect(payload.fromCheck).toBe(true);
    }
    expect((await deps.repos.community.getPost(created.id))?.sourceVerdictId).toBe(sourceVerdictId);
  });

  it('does not increment reportCount when a quick reply fails to persist and still allows commenting after prior agree', async () => {
    const deps = makeDeps();
    const createRes = await handleCreatePost({ ...input, account: '1903 6543 2109 88' }, deps);
    const { post } = await createRes.json();
    const clusterKey = (await deps.repos.community.getPost(post.id))!.clusterKey!;

    const addReportSpy = vi.spyOn(deps.repos.community, 'addReport');
    vi.spyOn(deps.repos.community, 'submitComment').mockRejectedValueOnce(new Error('Synthetic comment write failure'));
    await expect(handleAddComment(post.id, { deviceId: viewer, quickReply: 'SAME_CALL' }, deps)).rejects.toThrow();
    expect(addReportSpy).not.toHaveBeenCalled();
    expect((await deps.repos.community.getPost(post.id))?.reportCount).toBe(0);
    expect(await deps.repos.community.countReportsByCluster(clusterKey)).toBe(0);

    expect((await handleReport(post.id, { deviceId: viewer, kind: 'AGREE' }, deps, postRequest({}))).status).toBe(200);
    const afterDuplicate = await handleAddComment(post.id, { deviceId: viewer, quickReply: 'SAME_CALL' }, deps);
    expect(afterDuplicate.status).toBe(201);
    expect(await deps.repos.community.getPost(post.id)).toMatchObject({ reportCount: 1, commentCount: 1 });
  });

  it('returns 404 without writing when a post is hidden or rejected between pre-check and write', async () => {
    const deps = makeDeps();
    const post = await createPost(deps);

    deps.classify.mockImplementationOnce(async () => {
      await deps.repos.community.setPostStatus(post.id, 'HIDDEN');
      return { flags: [] };
    });
    const commentRes = await handleAddComment(post.id, { deviceId: viewer, body: 'Bình luận đang kiểm duyệt.' }, deps);
    expect(commentRes.status).toBe(404);
    expect(await deps.repos.community.listComments(post.id, viewer)).toEqual([]);
    expect((await deps.repos.community.getPost(post.id))?.commentCount).toBe(0);

    const post2 = await createPost(deps);
    const origGetPost = deps.repos.community.getPost.bind(deps.repos.community);
    vi.spyOn(deps.repos.community, 'getPost').mockImplementationOnce(async (id) => {
      const current = await origGetPost(id);
      await deps.repos.community.setPostStatus(id, 'REJECTED', 'NOT_SCAM');
      return current;
    });
    const reportRes = await handleReport(post2.id, { deviceId: viewer, kind: 'AGREE' }, deps, postRequest({}));
    expect(reportRes.status).toBe(404);
    expect((await origGetPost(post2.id))?.reportCount).toBe(0);

    const post3 = await createPost(deps);
    vi.spyOn(deps.repos.community, 'getPost').mockImplementationOnce(async (id) => {
      const current = await origGetPost(id);
      await deps.repos.community.setPostStatus(id, 'HIDDEN');
      return current;
    });
    const quickReplyRes = await handleAddComment(post3.id, { deviceId: viewer, quickReply: 'SAME_CALL' }, deps);
    expect(quickReplyRes.status).toBe(404);
    expect(await origGetPost(post3.id)).toMatchObject({ reportCount: 0, commentCount: 0 });
  });
});
