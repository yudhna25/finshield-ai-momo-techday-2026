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

/** Small external store so all async entry points share one active-post revision. */
export function createPostThreadController(api: Api = { fetchPost, fetchComments, fetchSummary: fetchPostSummary }) {
  let state = empty();
  let version = 0;
  let active = true;
  let summaryRevision = 0;
  let postId = '';
  const listeners = new Set<() => void>();
  const update = (patch: Partial<State>) => { state = { ...state, ...patch }; listeners.forEach((listener) => listener()); };
  const clearSummary = () => { if (active) { summaryRevision++; update({ summary: undefined }); } };
  const unavailable = (id = version) => {
    if (id !== version) return;
    version++;
    update({ ...empty(), loading: false, notFound: true });
  };
  const is404 = (error: unknown) => error instanceof CommunityApiError && error.status === 404;

  return {
    getSnapshot: () => state,
    subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    getVersion: () => version,
    isCurrent: (id: number) => id === version,
    isActive: () => active,
    invalidate: () => unavailable(),
    clearSummary,
    dispose: () => { active = false; version++; },
    updatePost: (value: CommunityFeedPost | ((current: CommunityFeedPost | null) => CommunityFeedPost | null)) => {
      update({ post: typeof value === 'function' ? value(state.post) : value });
    },
    async run<T>(action: () => Promise<T>): Promise<T | undefined> {
      const id = version;
      try {
        const value = await action();
        return id === version ? value : undefined;
      } catch (error) {
        if (id !== version) return undefined;
        if (is404(error)) { unavailable(id); return undefined; }
        clearSummary();
        throw error;
      }
    },
    async load(nextPostId: string) {
      active = true;
      const changedPost = postId !== nextPostId;
      postId = nextPostId;
      const id = ++version;
      const summaryId = ++summaryRevision;
      update({ ...(changedPost ? empty() : {}), summary: undefined, loadError: null, commentLoadError: null });
      try {
        const post = await api.fetchPost(postId);
        if (id !== version) return;
        update({ post, loading: false, notFound: false });
        api.onPostLoaded?.(post);
        if (post.status !== 'UNVERIFIED' && post.status !== 'VERIFIED' && post.status !== 'PENDING_REVIEW') {
          update({ comments: [] }); return;
        }
        // Neither optional summary latency nor comments latency blocks the loaded post.
        void api.fetchComments(post.id).then((comments) => {
          if (id === version) update({ comments });
        }).catch((error: unknown) => {
          if (id !== version) return;
          if (is404(error)) unavailable(id);
          else { clearSummary(); update({ commentLoadError: 'Chưa tải được bình luận. Bạn thử tải lại nhé.' }); }
        });
        if (post.status === 'UNVERIFIED' || post.status === 'VERIFIED') {
          void api.fetchSummary(post.id).then((summary) => {
            if (id === version && summaryId === summaryRevision) update({ summary: validateSummaryCopy(summary) });
          }).catch((error: unknown) => {
            if (id !== version) return;
            if (is404(error)) unavailable(id);
            else clearSummary();
          });
        }
      } catch (error) {
        if (id !== version) return;
        if (is404(error)) unavailable(id);
        else update({ loading: false, summary: undefined, loadError: 'Chưa tải được bài cảnh báo. Bạn thử tải lại nhé.' });
      }
    },
  };
}
