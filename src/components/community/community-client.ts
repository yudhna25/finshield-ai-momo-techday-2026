/**
 * Gọi API cộng đồng từ phía trình duyệt (Task 4). Mã máy lấy từ hồ sơ trên máy (Task 7);
 * các route GET nhận mã máy qua header `x-finshield-device`.
 */
import type { CommentReaction, FlagReason, PostSeverity, PostStatus, QuickReplyCode, RejectReason, ScamTypology } from '@/shared/types';
import { getOrCreateDeviceId, readProfile } from './device-profile';
import { validateSummaryCopy } from './community-copy';

export interface CommunityFeedPost {
  id: string;
  title: string;
  body: string;
  typology: ScamTypology;
  maskedAccount?: string;
  domainNormalized?: string;
  status: PostStatus;
  rejectReason?: RejectReason;
  aiFlags: string[];
  reportCount: number;
  commentCount: number;
  isSeed: boolean;
  authorTag?: string;
  severity?: PostSeverity;
  imageCount?: number;
  createdAt: string;
  reviewedAt?: string;
  fromCheck?: boolean;
}

export interface CommunityCommentView {
  id: string;
  postId: string;
  body?: string;
  quickReply?: QuickReplyCode;
  status: 'VISIBLE' | 'PENDING_REVIEW' | 'HIDDEN';
  createdAt: string;
  parentId?: string;
  authorTag?: string;
  reactions?: Partial<Record<CommentReaction, number>>;
  myReactions?: CommentReaction[];
}

export class CommunityApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export class DuplicateReportError extends CommunityApiError {
  constructor() {
    super(409, 'Bạn đã báo cáo bài này.');
  }
}

async function parseError(response: Response): Promise<string> {
  const data: unknown = await response.json().catch(() => undefined);
  if (data && typeof data === 'object' && typeof (data as { error?: unknown }).error === 'string') {
    return (data as { error: string }).error;
  }
  return 'Có lỗi mạng. Vui lòng thử lại.';
}

export async function fetchFeed(): Promise<CommunityFeedPost[]> {
  const profile = readProfile();
  const response = await fetch('/api/community/feed', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      deviceId: getOrCreateDeviceId(),
      ...(profile.group ? { group: profile.group } : {}),
      interests: profile.interests,
      seen: profile.seen,
    }),
  });
  if (!response.ok) throw new CommunityApiError(response.status, await parseError(response));
  const data = (await response.json()) as { posts?: CommunityFeedPost[] };
  return Array.isArray(data.posts) ? data.posts : [];
}

export interface CreatePostInput {
  title: string;
  body: string;
  typology: ScamTypology;
  account?: string;
  url?: string;
  sourceVerdictId?: string;
  severity?: PostSeverity;
  /** JPEG data URL đã nén ở máy. */
  images?: string[];
}

export async function createCommunityPost(input: CreatePostInput): Promise<CommunityFeedPost> {
  const response = await fetch('/api/community/posts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      deviceId: getOrCreateDeviceId(),
      title: input.title,
      body: input.body,
      typology: input.typology,
      ...(input.account ? { account: input.account } : {}),
      ...(input.url ? { url: input.url } : {}),
      ...(input.sourceVerdictId ? { sourceVerdictId: input.sourceVerdictId } : {}),
      ...(input.severity ? { severity: input.severity } : {}),
      ...(input.images?.length ? { images: input.images } : {}),
    }),
  });
  if (!response.ok) throw new CommunityApiError(response.status, await parseError(response));
  const data = (await response.json()) as { post: CommunityFeedPost };
  return data.post;
}

/** Báo cáo vi phạm (khác đồng tình). `held` = bài vừa đủ báo cáo và tạm ẩn chờ chuyên viên. */
export async function flagPost(postId: string, reason: FlagReason): Promise<{ held: boolean }> {
  const response = await fetch(`/api/community/posts/${postId}/flag`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ deviceId: getOrCreateDeviceId(), reason }),
  });
  if (!response.ok) throw new CommunityApiError(response.status, await parseError(response));
  return (await response.json()) as { held: boolean };
}

/** Trả số báo cáo mới; ném DuplicateReportError khi máy này đã đồng tình (409). */
export async function reportPost(postId: string): Promise<number> {
  const response = await fetch(`/api/community/posts/${postId}/report`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ deviceId: getOrCreateDeviceId(), kind: 'AGREE' }),
  });
  if (response.status === 409) throw new DuplicateReportError();
  if (!response.ok) throw new CommunityApiError(response.status, await parseError(response));
  const data = (await response.json()) as { reportCount: number };
  return data.reportCount;
}

/** Huỷ lượt đồng tình (cũng là huỷ đăng lại) của máy này; trả số đồng tình mới. */
export async function unreportPost(postId: string): Promise<number> {
  const response = await fetch(`/api/community/posts/${postId}/report`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ deviceId: getOrCreateDeviceId() }),
  });
  if (!response.ok) throw new CommunityApiError(response.status, await parseError(response));
  const data = (await response.json()) as { reportCount: number };
  return data.reportCount;
}

export async function fetchPost(postId: string): Promise<CommunityFeedPost> {
  const response = await fetch(`/api/community/posts/${postId}`, {
    headers: { 'x-finshield-device': getOrCreateDeviceId() },
  });
  if (!response.ok) throw new CommunityApiError(response.status, await parseError(response));
  const data = (await response.json()) as { post: CommunityFeedPost };
  return data.post;
}

export async function fetchComments(postId: string): Promise<CommunityCommentView[]> {
  const response = await fetch(`/api/community/posts/${postId}/comments`, {
    headers: { 'x-finshield-device': getOrCreateDeviceId() },
  });
  if (!response.ok) throw new CommunityApiError(response.status, await parseError(response));
  const data = (await response.json()) as { comments?: CommunityCommentView[] };
  return Array.isArray(data.comments) ? data.comments : [];
}

export async function fetchPostSummary(postId: string): Promise<string | undefined> {
  const response = await fetch(`/api/community/posts/${postId}/summary`, { cache: 'no-store' });
  if (!response.ok) throw new CommunityApiError(response.status, await parseError(response));
  const data = (await response.json()) as { summary?: unknown };
  return validateSummaryCopy(data.summary);
}

export async function addComment(
  postId: string,
  input: { body: string; parentId?: string } | { quickReply: QuickReplyCode },
): Promise<CommunityCommentView> {
  const response = await fetch(`/api/community/posts/${postId}/comments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ deviceId: getOrCreateDeviceId(), ...input }),
  });
  if (!response.ok) throw new CommunityApiError(response.status, await parseError(response));
  const data = (await response.json()) as { comment: CommunityCommentView };
  return data.comment;
}

/** Bật/tắt một cảm xúc trên bình luận; trả số lượt mới theo từng cảm xúc. */
export async function toggleReaction(commentId: string, emoji: CommentReaction): Promise<Partial<Record<CommentReaction, number>>> {
  const response = await fetch(`/api/community/comments/${encodeURIComponent(commentId)}/reactions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ deviceId: getOrCreateDeviceId(), emoji }),
  });
  if (!response.ok) throw new CommunityApiError(response.status, await parseError(response));
  const data = (await response.json()) as { reactions?: Partial<Record<CommentReaction, number>> };
  return data.reactions ?? {};
}
