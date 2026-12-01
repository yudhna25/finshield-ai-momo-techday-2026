import type { SupabaseClient } from '@supabase/supabase-js';
import { getServerSupabaseClient } from '@/lib/db';

/**
 * Nâng "Tôi đã gọi nói chuyện" (APPROVED) → "Khuyên DỪNG" (REJECTED_STOP_TRANSFER) cho 1 link người thân.
 * Trả `true` nếu đã nâng, `false` nếu không còn ở trạng thái APPROVED (đã DỪNG rồi) hoặc đã hết hạn.
 */
export type GuardianEscalator = (token: string, now: Date) => Promise<boolean>;

/**
 * Bản Supabase: 1 lệnh UPDATE nguyên tử có điều kiện (`status = 'APPROVED'` và còn hạn), nên 2 người bấm cùng lúc
 * cũng chỉ 1 lần thành công và không bao giờ hạ từ DỪNG xuống. Bảng `guardian_requests` chỉ có CHECK
 * trên `status` (không có trigger chặn chuyển trạng thái), nên không cần migration mới.
 * Lane 3: repo chung `respondByToken` chỉ cho đổi từ PENDING — hàm này bổ sung đúng 1 chiều APPROVED → DỪNG.
 */
export function createSupabaseEscalator(client: SupabaseClient): GuardianEscalator {
  return async (token, now) => {
    const { data, error } = await client
      .from('guardian_requests')
      .update({ status: 'REJECTED_STOP_TRANSFER', responded_at: now.toISOString() })
      .eq('share_token', token)
      .eq('status', 'APPROVED')
      .gt('expires_at', now.toISOString())
      .select('share_token')
      .maybeSingle();
    if (error) throw new Error(`Failed to escalate guardian decision: ${error.message}`);
    return Boolean(data);
  };
}

/** Có Supabase thì nâng thẳng trong DB; không có (demo in-memory) thì trả undefined để dùng sự kiện ESCALATED_STOP. */
export function getGuardianEscalator(): GuardianEscalator | undefined {
  const client = getServerSupabaseClient();
  return client ? createSupabaseEscalator(client) : undefined;
}
