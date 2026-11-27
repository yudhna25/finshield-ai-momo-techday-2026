import type { FinShieldRepos } from '@/shared/db-interfaces';
import { getServerRepos } from '@/lib/db';

/**
 * Nguồn dữ liệu hợp nhất cho các API `/api/shield/*`.
 * Dùng chung `getServerRepos()` (Supabase khi có env, in-memory khi chạy demo local).
 * `getServerRepos()` tự giữ kho trên `globalThis`, nên mọi route (kể cả `/api/ops/*`) dùng chung 1 kho
 * dù Next.js đóng gói mỗi route thành bundle riêng.
 */
export function getShieldRepos(): FinShieldRepos {
  return getServerRepos();
}
