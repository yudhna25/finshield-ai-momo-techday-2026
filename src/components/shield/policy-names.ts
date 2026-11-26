import type { PublicPolicySummary } from '@/app/api/shield/_lib/policies';

export interface MatchedPolicyLabel {
  id: string;
  name: string;
  /** false khi chưa có tên (vd luật Ops vừa duyệt mà trang chưa tải lại danh sách). */
  known: boolean;
}

export const UNKNOWN_POLICY_NAME = 'Luật phòng vệ mới cập nhật';

/** Đổi mã luật (vd "base-pol-shipper") thành tên dễ hiểu; không bao giờ hiện mã thô cho người dùng. */
export function describeMatchedPolicies(
  ids: string[],
  rules: Pick<PublicPolicySummary, 'id' | 'name'>[],
): MatchedPolicyLabel[] {
  const byId = new Map(rules.map((r) => [r.id, r.name]));
  return [...new Set(ids)].map((id) => {
    const name = byId.get(id);
    return name ? { id, name, known: true } : { id, name: UNKNOWN_POLICY_NAME, known: false };
  });
}
