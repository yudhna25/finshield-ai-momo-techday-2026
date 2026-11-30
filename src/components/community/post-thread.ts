import {
  CommunityApiError, fetchPost, fetchComments, fetchPostSummary,
  type CommunityFeedPost, type CommunityCommentView,
} from './community-client';
import { validateSummaryCopy } from './community-copy';

type State = {
  post: CommunityFeedPost | null; comments: CommunityCommentView[]; summary?: string;
  loading: boolean; notFound: boolean; loadError: string | null; commentLoadError: string | null;
};
type Api = { fetchPost: typeof fetchPost; fetchComments: typeof fetchComments; fetchSummary: typeof fetchPostSummary; onPostLoaded?: (post: CommunityFeedPost) => void };
const empty = (): State => ({ post: null, comments: [], summary: undefined, loading: true, notFound: false, loadError: null, commentLoadError: null });

/** Active-post lifetime fences actions/404s; load sequence orders successful GET updates. */
export function createPostThreadController(api: Api = { fetchPost, fetchComments, fetchSummary: fetchPostSummary }) {
  let state = empty();
  let loadSequence = 0;
  let postLifetime = 0;
  let active = true;
  let summaryRevision = 0;
  let postId = '';
  const listeners = new Set<() => void>();
  const update = (patch: Partial<State>) => { state = { ...state, ...patch }; listeners.forEach((listener) => listener()); };
  const clearSummary = () => { if (active) { summaryRevision++; update({ summary: undefined }); } };
  const isCurrent = (id: number) => active && id === postLifetime;
  const unavailable = (identity = postLifetime) => {
    if (!isCurrent(identity)) return;
    postLifetime++; loadSequence++; summaryRevision++;
    update({ ...empty(), loading: false, notFound: true });
  };
  const is404 = (error: unknown) => error instanceof CommunityApiError && error.status === 404;

  return {
    getSnapshot: () => state,
    subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    getVersion: () => postLifetime,
    isCurrent,
    isActive: () => active,
    invalidate: () => unavailable(),
    clearSummary,
    dispose: () => { active = false; postLifetime++; loadSequence++; summaryRevision++; },
    updatePost: (value: CommunityFeedPost | ((current: CommunityFeedPost | null) => CommunityFeedPost | null)) => {
      update({ post: typeof value === 'function' ? value(state.post) : value });
    },
    async run<T>(action: () => Promise<T>): Promise<T | undefined> {
      const identity = postLifetime;
      try {
        const value = await action();
        return isCurrent(identity) ? value : undefined;
      } catch (error) {
        if (!isCurrent(identity)) return undefined;
        if (is404(error)) { unavailable(identity); return undefined; }
        clearSummary();
        throw error;
      }
    },
    async load(nextPostId: string) {
      active = true;
      const changedPost = postId !== nextPostId;
      if (changedPost) postLifetime++;
      postId = nextPostId;
      const identity = postLifetime;
      const id = ++loadSequence;
      const summaryId = ++summaryRevision;
      update({ ...(changedPost ? empty() : {}), summary: undefined, loadError: null, commentLoadError: null });
      try {
        const post = await api.fetchPost(postId);
        if (id !== loadSequence) return;
        update({ post, loading: false, notFound: false });
        api.onPostLoaded?.(post);
        if (post.status !== 'UNVERIFIED' && post.status !== 'VERIFIED' && post.status !== 'PENDING_REVIEW') {
          update({ comments: [] }); return;
        }
        // Neither optional summary latency nor comments latency blocks the loaded post.
        void api.fetchComments(post.id).then((comments) => {
          if (id === loadSequence) update({ comments });
        }).catch((error: unknown) => {
          if (is404(error)) { unavailable(identity); return; }
          if (id !== loadSequence) return;
          clearSummary(); update({ commentLoadError: 'Chưa tải được bình luận. Bạn thử tải lại nhé.' });
        });
        if (post.status === 'UNVERIFIED' || post.status === 'VERIFIED') {
          void api.fetchSummary(post.id).then((summary) => {
            if (id === loadSequence && summaryId === summaryRevision) update({ summary: validateSummaryCopy(summary) });
          }).catch((error: unknown) => {
            if (is404(error)) { unavailable(identity); return; }
            if (id !== loadSequence) return;
            clearSummary();
          });
        }
      } catch (error) {
        if (is404(error)) { unavailable(identity); return; }
        if (id !== loadSequence) return;
        update({ loading: false, summary: undefined, loadError: 'Chưa tải được bài cảnh báo. Bạn thử tải lại nhé.' });
      }
    },
  };
}
