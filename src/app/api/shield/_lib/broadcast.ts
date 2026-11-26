import type { GuardianDecision } from './guardian';

/**
 * Phát Supabase Realtime Broadcast trên kênh riêng `guardian:${token}` qua REST API
 * (dùng service role key ở máy chủ; bảng guardian_requests không mở cho anon).
 *
 * Chưa cấu hình Supabase (.env.local trống) thì bỏ qua và trả false: trang người gửi vẫn
 * nhận được kết quả nhờ hỏi lại máy chủ mỗi 2 giây.
 */
export async function emitGuardianEvent(
  token: string,
  event: 'decision' | 'nudge',
  payload: Record<string, unknown>,
): Promise<boolean> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return false;

  const res = await fetch(`${url.replace(/\/$/, '')}/realtime/v1/api/broadcast`, {
    method: 'POST',
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages: [{ topic: `guardian:${token}`, event, payload }] }),
    signal: AbortSignal.timeout(3000),
  });
  if (!res.ok) throw new Error(`broadcast HTTP ${res.status}`);
  return true;
}

/** Người thân vừa trả lời (Dừng / Đã gọi nói chuyện). */
export function emitGuardianBroadcast(token: string, decision: GuardianDecision): Promise<boolean> {
  return emitGuardianEvent(token, 'decision', { decision });
}
