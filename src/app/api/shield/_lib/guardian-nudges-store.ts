import type { GuardianNudge, GuardianNudgeCode } from '@/components/shield/guardian-nudges';

/**
 * Nơi lưu lời nhắn nhanh của người thân, theo share token.
 *
 * TẠM THỜI lưu trong bộ nhớ của Lane 2 vì bảng `guardian_requests` (Supabase) chưa có chỗ lưu.
 * Khi Lane 3 / Team Lead thêm bảng hoặc cột (xem src/app/api/shield/TEAM_NOTES.md), chỉ cần
 * viết 1 bản cài đặt Supabase cho interface này và đổi `getGuardianNudgeStore()`.
 */
export interface GuardianNudgeStore {
  list(token: string): Promise<GuardianNudge[]>;
  add(token: string, code: GuardianNudgeCode, sentAt: Date): Promise<GuardianNudge[]>;
}

export function createInMemoryNudgeStore(): GuardianNudgeStore {
  const byToken = new Map<string, GuardianNudge[]>();
  return {
    async list(token) {
      return [...(byToken.get(token) ?? [])];
    },
    async add(token, code, sentAt) {
      const next = [...(byToken.get(token) ?? []), { code, sentAt: sentAt.toISOString() }];
      byToken.set(token, next);
      return [...next];
    },
  };
}

const globalForNudges = globalThis as unknown as { __finshieldGuardianNudges?: GuardianNudgeStore };

export function getGuardianNudgeStore(): GuardianNudgeStore {
  // TODO(lane-3): thay bằng bản lưu Supabase khi có bảng `guardian_nudges`.
  if (!globalForNudges.__finshieldGuardianNudges) {
    globalForNudges.__finshieldGuardianNudges = createInMemoryNudgeStore();
  }
  return globalForNudges.__finshieldGuardianNudges;
}
