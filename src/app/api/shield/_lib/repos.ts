import type { FinShieldRepos } from '@/shared/db-interfaces';
import { getServerRepos } from '@/lib/db';

/**
 * Nguồn dữ liệu hợp nhất cho các API `/api/shield/*`.
 * Dùng chung `getServerRepos()` (Supabase khi có env, in-memory khi chạy demo local).
 *
 * Giữ trên `globalThis`: Next.js đóng gói MỖI route thành 1 bundle riêng, nên biến cache cấp module trong
 * `getServerRepos()` bị nhân bản theo route. Ở chế độ in-memory (chưa có Supabase), cảnh báo do
 * `/api/shield/analyze` ghi sẽ "không tìm thấy" ở `/api/shield/guardian` và `/api/shield/report` (404).
 * TODO(lane-3): sửa tận gốc trong `src/lib/db/index.ts` để cả `/api/ops/*` cũng dùng chung (TEAM_NOTES.md).
 */
const globalForShield = globalThis as unknown as { __finshieldShieldRepos?: FinShieldRepos };

export function getShieldRepos(): FinShieldRepos {
  if (!globalForShield.__finshieldShieldRepos) {
    globalForShield.__finshieldShieldRepos = getServerRepos();
  }
  return globalForShield.__finshieldShieldRepos;
}
