import { z } from 'zod';
import type { FinShieldRepos } from '@/shared/db-interfaces';
import type { CommunityPost, FlagReason } from '@/shared/types';

type ReviewDeps = {
  repos: Pick<FinShieldRepos, 'community'>;
  now?: () => Date;
  analystName?: string;
  sessionId?: string;
};

export interface ReviewList {
  posts: CommunityPost[];
  bursts: { postId: string; reports: number; distinctIps: number }[];
  /** postId → số lượt theo từng lý do báo cáo vi phạm. */
  flagReasons: Record<string, Partial<Record<FlagReason, number>>>;
}

const actionSchema = z.object({
  target: z.enum(['post', 'comment']),
  action: z.enum(['APPROVE', 'VERIFY', 'REJECT', 'HIDE', 'DISMISS', 'RESTORE']),
  reason: z.enum(['NO_EVIDENCE', 'PERSONAL_DATA', 'NOT_SCAM', 'DUPLICATE']).optional(),
}).superRefine((value, ctx) => {
  if ((value.action === 'REJECT' && !value.reason)
    || (value.target === 'comment' && ['VERIFY', 'DISMISS', 'RESTORE'].includes(value.action))) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Thao tác hoặc lý do không hợp lệ.' });
  }
});

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

// The route must requireOpsSession(request) before constructing deps or calling these handlers.
export async function handleReviewList(deps: ReviewDeps) {
  const since = new Date((deps.now?.() ?? new Date()).getTime() - 2 * 3_600_000).toISOString();
  // ponytail: newest 300 posts of every status, filtered into tabs on the client; paginate if the queue outgrows it.
  // Bình luận không còn hàng duyệt tay: AI chặn lúc gửi (xem handleAddComment).
  const [recent, flagged] = await Promise.all([
    deps.repos.community.listForOps(300),
    deps.repos.community.listReportBursts(since, 100),
  ]);
  const posts = [...new Map([...flagged.map((burst) => burst.post), ...recent].map((post) => [post.id, post])).values()];
  const bursts = flagged.map(({ post, reports, distinctIps }) => ({ postId: post.id, reports, distinctIps }));
  const flagReasons: ReviewList['flagReasons'] = {};
  const flaggedIds = posts.filter((post) => (post.flagCount ?? 0) > 0).map((post) => post.id);
  for (const { postId, reason } of await deps.repos.community.listFlagReasons(flaggedIds)) {
    const counts = flagReasons[postId] ??= {};
    counts[reason] = (counts[reason] ?? 0) + 1;
  }
  return json({ posts, bursts, flagReasons } satisfies ReviewList);
}

// Ordinary VERIFIED posts leave the queue; reviewers reopen them by ID so they can still be hidden later.
export async function handleReviewLookup(postId: string, deps: ReviewDeps) {
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(postId)) return json({ message: 'Mã bài không hợp lệ.' }, 400);
  const post = await deps.repos.community.getPost(postId);
  return post ? json({ post }) : json({ message: 'Không tìm thấy bài với mã này.' }, 404);
}

export async function handleReviewAction(id: string, body: unknown, deps: ReviewDeps) {
  const parsed = actionSchema.safeParse(body);
  if (!parsed.success) return json({ message: 'Chọn thao tác hợp lệ và lý do khi từ chối.' }, 400);
  const { target, action, reason } = parsed.data;
  const result = await deps.repos.community.moderateWithAudit({
    id, target, action, reason, analystName: deps.analystName, sessionId: deps.sessionId,
  });
  if (result.outcome === 'not_found') return json({ message: 'Không tìm thấy nội dung.' }, 404);
  if (result.outcome === 'conflict') return json({ message: 'Nội dung đã được xử lý. Hãy tải lại hàng đợi.' }, 409);
  return json(target === 'post' ? { post: result.content } : { comment: result.content });
}

/** Xóa hẳn bài: không khôi phục được, chỉ còn dòng nhật ký kiểm toán. */
export async function handleDeletePost(id: string, deps: ReviewDeps) {
  const deleted = await deps.repos.community.deletePostWithAudit({
    id, analystName: deps.analystName, sessionId: deps.sessionId,
  });
  return deleted ? json({ deleted: true }) : json({ message: 'Không tìm thấy bài. Có thể bài đã bị xóa.' }, 404);
}
