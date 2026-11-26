import type { FinShieldRepos } from '@/shared/db-interfaces';
import { getServerRepos } from '@/lib/db';

/**
 * Nguồn dữ liệu hợp nhất cho các API `/api/shield/*` và `/api/ops/*`.
 * Dùng chung `getServerRepos()` (Supabase khi có env, in-memory khi chạy demo local).
 */
export function getShieldRepos(): FinShieldRepos {
  return getServerRepos();
}
