import type { CommunityPost } from '@/shared/types';

/** "Chiêu mới tuần này" chỉ xét các bài đăng trong 7 ngày gần nhất. */
export const TRENDING_WINDOW_DAYS = 7;

/** Trường công khai của bài nổi bật — không lộ clusterKey, sourceVerdictId, authorDeviceHash. */
export interface TrendingPost {
  id: string;
  title: string;
  body: string;
  typology: CommunityPost['typology'];
  maskedAccount?: string;
  domainNormalized?: string;
  reportCount: number;
  commentCount: number;
  isSeed: boolean;
  createdAt: string;
}

/**
 * Chọn bài `VERIFIED` có nhiều lượt đồng tình/báo cáo nhất trong nhóm ứng viên
 * (đã được `listCandidates` giới hạn theo cửa sổ thời gian). Hoà điểm thì lấy bài mới hơn.
 */
export function pickTrendingPost(candidates: CommunityPost[]): TrendingPost | null {
  let best: CommunityPost | null = null;
  for (const post of candidates) {
    if (post.status !== 'VERIFIED') continue;
    if (
      !best ||
      post.reportCount > best.reportCount ||
      (post.reportCount === best.reportCount && post.createdAt > best.createdAt)
    ) {
      best = post;
    }
  }
  if (!best) return null;
  return {
    id: best.id,
    title: best.title,
    body: best.body,
    typology: best.typology,
    ...(best.maskedAccount !== undefined ? { maskedAccount: best.maskedAccount } : {}),
    ...(best.domainNormalized !== undefined ? { domainNormalized: best.domainNormalized } : {}),
    reportCount: best.reportCount,
    commentCount: best.commentCount,
    isSeed: best.isSeed,
    createdAt: best.createdAt,
  };
}
