import { z } from 'zod';
import type { FinShieldRepos } from '@/shared/db-interfaces';
import type { CommunityPost, PostComment } from '@/shared/types';

type ReviewDeps = {
  repos: Pick<FinShieldRepos, 'community' | 'audit'>;
  now?: () => Date;
  analystName?: string;
  sessionId?: string;
};

export interface ReviewList {
  posts: CommunityPost[];
  comments: PostComment[];
  bursts: { postId: string; reports: number; distinctIps: number }[];
}

const actionSchema = z.object({
  target: z.enum(['post', 'comment']),
  action: z.enum(['APPROVE', 'VERIFY', 'REJECT', 'HIDE']),
  reason: z.enum(['NO_EVIDENCE', 'PERSONAL_DATA', 'NOT_SCAM', 'DUPLICATE']).optional(),
}).superRefine((value, ctx) => {
  if ((value.action === 'REJECT' && !value.reason) || (value.target === 'comment' && value.action === 'VERIFY')) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Thao tác hoặc lý do không hợp lệ.' });
  }
});

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

// The route must requireOpsSession(request) before constructing deps or calling these handlers.
export async function handleReviewList(deps: ReviewDeps) {
  const [posts, comments] = await Promise.all([
    deps.repos.community.listForReview(100),
    deps.repos.community.listCommentsForReview(100),
  ]);
  const since = new Date((deps.now?.() ?? new Date()).getTime() - 2 * 3_600_000).toISOString();
  const bursts = (await Promise.all(posts.map(async (post) => {
    const hashes = await deps.repos.community.recentReportIpHashes(post.id, since);
    const distinctIps = new Set(hashes).size;
    return hashes.length >= 20 && distinctIps <= 3
      ? { postId: post.id, reports: hashes.length, distinctIps } : null;
  }))).filter((burst) => burst !== null);
  return json({ posts, comments, bursts } satisfies ReviewList);
}

export async function handleReviewAction(id: string, body: unknown, deps: ReviewDeps) {
  const parsed = actionSchema.safeParse(body);
  if (!parsed.success) return json({ message: 'Chọn thao tác hợp lệ và lý do khi từ chối.' }, 400);
  const { target, action, reason } = parsed.data;
  let updated: CommunityPost | PostComment | null;
  if (target === 'post') {
    const post = await deps.repos.community.getPost(id);
    if (!post) return json({ message: 'Không tìm thấy bài đăng.' }, 404);
    if (action === 'APPROVE' && post.status !== 'PENDING_REVIEW') {
      return json({ message: 'Bài này không còn chờ duyệt. Hãy tải lại hàng đợi.' }, 409);
    }
    const status = { APPROVE: 'UNVERIFIED', VERIFY: 'VERIFIED', REJECT: 'REJECTED', HIDE: 'HIDDEN' } as const;
    updated = await deps.repos.community.setPostStatus(id, status[action], reason);
  } else {
    updated = await deps.repos.community.setCommentStatus(id, action === 'APPROVE' ? 'VISIBLE' : 'HIDDEN');
  }
  if (!updated) return json({ message: 'Không tìm thấy nội dung.' }, 404);
  await deps.repos.audit.append({
    actor: 'HUMAN_ANALYST', action: `COMMUNITY_${action}`, targetId: id,
    metadata: { target, ...(reason ? { reason } : {}), analystName: deps.analystName, sessionId: deps.sessionId },
  });
  return json(target === 'post' ? { post: updated } : { comment: updated });
}
