import type { FinShieldRepos } from '@/shared/db-interfaces';
import { createInMemoryRepos } from '@/shared/in-memory-repos';

/**
 * Nguồn dữ liệu cho các API `/api/shield/*`.
 *
 * TẠM THỜI dùng repo trong bộ nhớ (mất dữ liệu khi server khởi động lại, mỗi
 * instance Vercel có bản riêng). Khi Lane 3 merge Supabase repos trong
 * `src/lib/db/`, chỉ cần đổi hàm này sang repo thật.
 */
const globalForRepos = globalThis as unknown as { __finshieldShieldRepos?: FinShieldRepos };

export function getShieldRepos(): FinShieldRepos {
  // TODO(lane-3): thay bằng Supabase repos từ `src/lib/db/` khi sẵn sàng.
  if (!globalForRepos.__finshieldShieldRepos) {
    globalForRepos.__finshieldShieldRepos = createInMemoryRepos();
  }
  return globalForRepos.__finshieldShieldRepos;
}
