import { describe, expect, it, vi } from 'vitest';
import { createSummaryService } from '@/lib/community/summary-service';
import { createInMemoryRepos } from '@/shared/in-memory-repos';

const text = 'Thảo luận nhắc đến những trải nghiệm tương tự.';
async function fixture(count = 5) {
  const repo = createInMemoryRepos().community;
  const post = await repo.createPost({ title: 'Mẫu', body: 'Bài mẫu', typology: 'CHARITY_SCAM', status: 'UNVERIFIED', aiFlags: [], authorDeviceHash: 'author' });
  const add = () => repo.addComment({ postId: post.id, deviceHash: 'device', status: 'VISIBLE', body: 'Cùng trải nghiệm.' });
  const comments = [];
  for (let i = 0; i < count; i++) comments.push(await add());
  return { repo, post, add, comments };
}

describe('bounded public summary service', () => {
  it('applies 4/5/9/10 refresh at runtime and deduplicates unchanged reads', async () => {
    let now = 0;
    const service = createSummaryService({ now: () => now });
    const { repo, post, add } = await fixture(4);
    const model = vi.fn(async () => text);
    expect(await service.get(post.id, repo, model)).toEqual({ status: 'ok' });
    expect(model).not.toHaveBeenCalled();
    await add();
    expect(await service.get(post.id, repo, model)).toEqual({ status: 'ok', summary: text });
    expect(await service.get(post.id, repo, model)).toEqual({ status: 'ok', summary: text });
    for (let i = 0; i < 4; i++) await add();
    expect(await service.get(post.id, repo, model)).toEqual({ status: 'ok', summary: text });
    expect(model).toHaveBeenCalledTimes(1);
    await add();
    expect(await service.get(post.id, repo, model)).toEqual({ status: 'ok', summary: text });
    expect(model).toHaveBeenCalledTimes(2);
  });

  it('does not retry unchanged growth failures through the cooldown', async () => {
    const { repo, post, add } = await fixture();
    const service = createSummaryService({ now: () => 0 });
    const model = vi.fn(async (): Promise<string | null> => text);
    await service.get(post.id, repo, model);
    for (let i = 0; i < 5; i++) await add();
    model.mockResolvedValue(null);
    await service.get(post.id, repo, model);
    await service.get(post.id, repo, model);
    expect(model).toHaveBeenCalledTimes(2);
  });

  it('shares an in-flight call and revalidates each response', async () => {
    const { repo, post } = await fixture();
    const service = createSummaryService();
    let finish!: (value: string) => void;
    const model = vi.fn(() => new Promise<string>((resolve) => { finish = resolve; }));
    const first = service.get(post.id, repo, model);
    await vi.waitFor(() => expect(model).toHaveBeenCalledTimes(1));
    const second = service.get(post.id, repo, model);
    await Promise.resolve();
    finish(text);
    expect(await first).toEqual({ status: 'ok', summary: text });
    expect(await second).toEqual({ status: 'ok', summary: text });
    expect(model).toHaveBeenCalledTimes(1);
    await repo.setPostStatus(post.id, 'HIDDEN');
    expect(await service.get(post.id, repo, model)).toEqual({ status: 'not_found' });
  });

  it.each(['source', 'final'] as const)('does not expose parent hidden during %s snapshot fetch', async (stage) => {
    const { repo, post } = await fixture();
    const read = repo.readPublicSummarySnapshot.bind(repo);
    let calls = 0;
    vi.spyOn(repo, 'readPublicSummarySnapshot').mockImplementation(async (id) => {
      calls++;
      if (calls === (stage === 'source' ? 1 : 2)) await repo.setPostStatus(id, 'HIDDEN');
      return read(id);
    });
    const model = vi.fn(async () => text);
    expect(await createSummaryService().get(post.id, repo, model)).toEqual({ status: 'not_found' });
    expect(model).toHaveBeenCalledTimes(stage === 'source' ? 0 : 1);
  });

  it('omits generation when a source disappears in flight even if the count stays above five', async () => {
    const { repo, post, comments } = await fixture(6);
    const service = createSummaryService();
    const result = await service.get(post.id, repo, async () => {
      await repo.setCommentStatus(comments[0].id, 'HIDDEN');
      return text;
    });
    expect(result).toEqual({ status: 'ok' });
    expect(await service.get(post.id, repo, async () => text)).not.toHaveProperty('summary');
  });

  it('drops cached output on hide-and-replace or changed source body', async () => {
    const { repo, post, add, comments } = await fixture();
    const service = createSummaryService();
    await service.get(post.id, repo, async () => text);
    await repo.setCommentStatus(comments[0].id, 'HIDDEN');
    await add();
    expect(await service.get(post.id, repo, async () => text)).not.toHaveProperty('summary');
    const fresh = await fixture();
    const other = createSummaryService();
    const read = fresh.repo.readPublicSummarySnapshot.bind(fresh.repo);
    let calls = 0;
    vi.spyOn(fresh.repo, 'readPublicSummarySnapshot').mockImplementation(async (id) => {
      const snapshot = await read(id);
      if (++calls === 2) snapshot!.comments[0].body = 'CHANGED';
      return snapshot;
    });
    expect(await other.get(fresh.post.id, fresh.repo, async () => text)).toEqual({ status: 'ok' });
  });

  it('bounds entries and applies cooldown after a failed model', async () => {
    let now = 0;
    const service = createSummaryService({ maxEntries: 2, now: () => now });
    const a = await fixture(); const b = await fixture(); const c = await fixture();
    const model = vi.fn(async (): Promise<string | null> => null);
    expect(await service.get(a.post.id, a.repo, model)).toEqual({ status: 'ok' });
    expect(await service.get(a.post.id, a.repo, model)).toMatchObject({ status: 'throttled' });
    expect(model).toHaveBeenCalledTimes(1);
    await service.get(b.post.id, b.repo, model);
    await service.get(c.post.id, c.repo, model);
    await service.get(a.post.id, a.repo, model); // a was evicted, no unbounded side map retains it.
    expect(model).toHaveBeenCalledTimes(4);
    now += 60_001;
    await service.get(a.post.id, a.repo, model);
    expect(model).toHaveBeenCalledTimes(5);
  });

  it('limits simultaneous distinct posts when all bounded slots are in flight', async () => {
    const service = createSummaryService({ maxEntries: 1 });
    const a = await fixture(); const b = await fixture();
    let finish!: (value: string) => void;
    const model = vi.fn(() => new Promise<string>((resolve) => { finish = resolve; }));
    const pending = service.get(a.post.id, a.repo, model);
    await vi.waitFor(() => expect(model).toHaveBeenCalledTimes(1));
    expect(await service.get(b.post.id, b.repo, model)).toMatchObject({ status: 'throttled' });
    finish(text); await pending;
  });

  it('bounds model sources to fifty and refreshes after TTL', async () => {
    let now = 0;
    const { repo, post } = await fixture(55);
    const model = vi.fn(async (comments) => { expect(comments).toHaveLength(50); return text; });
    const service = createSummaryService({ now: () => now });
    await service.get(post.id, repo, model);
    now += 300_001;
    await service.get(post.id, repo, model);
    expect(model).toHaveBeenCalledTimes(2);
  });
});
