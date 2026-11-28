import type { CommunityPost, ScamTypology, UserGroup } from '@/shared/types';
import { GROUP_TYPOLOGIES } from './group-typologies';

export function rankFeed(
  posts: CommunityPost[],
  viewer: { group?: UserGroup; interests: ScamTypology[]; seen: Set<string>; deviceHash: string },
  now: Date,
): CommunityPost[] {
  const interests = new Set(viewer.interests);
  const groupTypologies = viewer.group ? GROUP_TYPOLOGIES[viewer.group] : [];
  const nowMs = now.getTime();
  return posts
    .filter((post) => post.status === 'VERIFIED' || post.status === 'UNVERIFIED'
      || (post.status === 'PENDING_REVIEW' && post.authorDeviceHash === viewer.deviceHash))
    .map((post) => {
      const createdAt = Date.parse(post.createdAt);
      const ageDays = (nowMs - createdAt) / 86_400_000;
      const match = Number(interests.has(post.typology)) * 2 + Number(groupTypologies.includes(post.typology));
      const score = Math.log2(1 + post.reportCount) * 3 + (post.status === 'VERIFIED' ? 4 : 0)
        + match - ageDays * 0.5 - (viewer.seen.has(post.id) ? 2 : 0);
      return { post, score, createdAt };
    })
    .sort((a, b) => b.score - a.score || b.createdAt - a.createdAt || a.post.id.localeCompare(b.post.id))
    .map(({ post }) => post);
}
