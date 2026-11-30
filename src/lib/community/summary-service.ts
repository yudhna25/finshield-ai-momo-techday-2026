import type { CommunityRepo, PublicSummarySnapshot } from '@/shared/db-interfaces';
import type { PostComment, PostSummary } from '@/shared/types';
import { SUMMARY_REFRESH_STEP } from '@/shared/constants';
import { sanitizeCommentSummary, shouldRefreshSummary } from './summary';

type Candidate = PostSummary & { sources: PostComment[]; expiresAt: number };
type Entry = { cached?: Candidate; inflight?: Promise<Candidate | null>; lastAttempt?: number; lastAttemptCount?: number };
type Result = { status: 'ok'; summary?: string } | { status: 'not_found' } | { status: 'throttled'; retryAfter: number };
type Summarizer = (comments: PostComment[]) => Promise<string | null>;

function validSources(candidate: Candidate, snapshot: PublicSummarySnapshot): boolean {
  const fresh = new Map(snapshot.comments.map((comment) => [comment.id, comment]));
  return shouldRefreshSummary(snapshot.visibleCount) && candidate.sources.every((source) => {
    const row = fresh.get(source.id);
    return row?.status === 'VISIBLE' && row.body === source.body && row.quickReply === source.quickReply;
  });
}

/** Per-instance optimization only; the shared provider client still enforces the cross-worker daily cap. */
export function createSummaryService(options: { maxEntries?: number; now?: () => number } = {}) {
  const maxEntries = Math.max(1, Math.min(100, options.maxEntries ?? 100));
  const now = options.now ?? Date.now;
  const entries = new Map<string, Entry>();
  const cooldownMs = 60_000;
  const ttlMs = 300_000;
  const ok = (cached?: Candidate): Result => ({ status: 'ok', ...(cached ? { summary: cached.summary } : {}) });

  return {
    async get(postId: string, repo: CommunityRepo, summarize?: Summarizer): Promise<Result> {
      const source = await repo.readPublicSummarySnapshot(postId);
      if (!source) { entries.delete(postId); return { status: 'not_found' }; }
      let entry = entries.get(postId);
      if (entry?.cached && !validSources(entry.cached, source)) entry.cached = undefined;
      if (!shouldRefreshSummary(source.visibleCount)) return ok();
      if (entry?.cached && entry.cached.expiresAt > now() && !shouldRefreshSummary(source.visibleCount, entry.cached)) {
        return ok(entry.cached); // This response validated its sources in the fresh atomic source snapshot.
      }
      if (!summarize) return ok(entry?.cached);
      if (!entry) {
        if (entries.size >= maxEntries) {
          const evictable = [...entries].find(([, value]) => !value.inflight);
          if (!evictable) return { status: 'throttled', retryAfter: 60 };
          entries.delete(evictable[0]);
        }
        entry = {};
        entries.set(postId, entry);
      }
      if (!entry.inflight) {
        const elapsed = entry.lastAttempt === undefined ? cooldownMs : now() - entry.lastAttempt;
        const gainedStep = entry.lastAttemptCount !== undefined && source.visibleCount - entry.lastAttemptCount >= SUMMARY_REFRESH_STEP;
        if (elapsed < cooldownMs && !gainedStep) {
          return entry.cached ? ok(entry.cached) : { status: 'throttled', retryAfter: Math.max(1, Math.ceil((cooldownMs - elapsed) / 1000)) };
        }
        entry.lastAttempt = now();
        entry.lastAttemptCount = source.visibleCount;
        const sources = source.comments.map((comment) => ({ ...comment }));
        entry.inflight = Promise.resolve().then(() => summarize(sources)).then((raw): Candidate | null => {
          const summary = sanitizeCommentSummary(raw);
          return summary ? { postId, summary, sources, commentCountAt: source.visibleCount,
            createdAt: new Date(now()).toISOString(), expiresAt: now() + ttlMs } : null;
        }).catch(() => null);
      }
      const pending = entry.inflight;
      const candidate = await pending;
      if (entry.inflight === pending) entry.inflight = undefined;
      // Every waiter performs its own final atomic read, including on model failure.
      const final = await repo.readPublicSummarySnapshot(postId);
      if (!final) { entries.delete(postId); return { status: 'not_found' }; }
      if (entry.cached && !validSources(entry.cached, final)) entry.cached = undefined;
      if (candidate && validSources(candidate, final)) {
        entry.cached = candidate;
        return ok(candidate);
      }
      return ok(entry.cached);
    },
  };
}
