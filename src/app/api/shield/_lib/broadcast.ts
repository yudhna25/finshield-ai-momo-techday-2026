import { emitGuardianBroadcast as emitServerGuardianDecision } from '@/lib/db';
import { GUARDIAN_BROADCAST_EVENT } from '@/lib/db/guardian-repo';
import type { GuardianDecision } from './guardian';

/**
 * Phát Supabase Private Realtime Broadcast trên kênh `guardian:${token}` qua service_role.
 * Khớp chính sách RLS `guardian_private_broadcast_select` trong Migration 002 (`private: true`).
 * Khi chưa cấu hình Supabase (.env.local trống) thì bỏ qua và trả false (polling 2s tự xử lý).
 */
export async function emitGuardianEvent(
  token: string,
  event: 'decision' | 'nudge',
  payload: Record<string, unknown>,
): Promise<boolean> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return false;

  const wireEvent = event === 'decision' ? GUARDIAN_BROADCAST_EVENT : event;
  const usePrivate = process.env.SUPABASE_REALTIME_PRIVATE !== 'false';
  const res = await fetch(`${url.replace(/\/$/, '')}/realtime/v1/api/broadcast`, {
    method: 'POST',
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: [
        {
          topic: `guardian:${token}`,
          event: wireEvent,
          private: usePrivate,
          payload: { ...payload, refetchRequired: true },
        },
      ],
    }),
    signal: AbortSignal.timeout(3000),
  });
  if (!res.ok) throw new Error(`broadcast HTTP ${res.status}`);
  return true;
}

/** Người thân vừa trả lời (Dừng / Đã gọi nói chuyện) — dùng private broadcast có HMAC proof. */
export async function emitGuardianBroadcast(token: string, decision: GuardianDecision): Promise<boolean> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return false;
  }
  await emitServerGuardianDecision(token, decision);
  return true;
}
