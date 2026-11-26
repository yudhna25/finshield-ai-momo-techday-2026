import type { PoliciesRepo } from '@/shared/db-interfaces';
import type { PolicyEffect, PolicyRuleAST } from '@/shared/types';

/**
 * Thông tin luật được phép công khai cho trang người dùng.
 * KHÔNG trả `conditions` (từ khóa, tên miền, hash tài khoản): đó là "bài" phát hiện của đội
 * An ninh — lộ ra thì kẻ gian biết cách né, và hash tài khoản là dữ liệu nhạy cảm.
 */
export interface PublicPolicySummary {
  id: string;
  code: string;
  name: string;
  effect: PolicyEffect;
  isProtected: boolean;
  createdAt: string;
  expiresAt: string | null;
}

export interface ActivePoliciesResponse {
  count: number;
  rules: PublicPolicySummary[];
}

export function toPublicPolicy(rule: PolicyRuleAST): PublicPolicySummary {
  return {
    id: rule.id,
    code: rule.code,
    name: rule.name,
    effect: rule.effect,
    isProtected: Boolean(rule.isProtected),
    createdAt: rule.createdAt,
    expiresAt: rule.expiresAt ?? null,
  };
}

/** Danh sách luật đang hiệu lực (chưa hết hạn), luật mới nhất lên đầu. */
export async function listActivePolicySummaries(
  repo: Pick<PoliciesRepo, 'listActivePolicies'>,
  now: Date = new Date(),
): Promise<ActivePoliciesResponse> {
  const rules = (await repo.listActivePolicies(now))
    .map(toPublicPolicy)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return { count: rules.length, rules };
}
