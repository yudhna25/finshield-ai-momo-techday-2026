import type { SupabaseClient } from '@supabase/supabase-js';
import type { GuardianNudge, GuardianNudgeCode } from '@/components/shield/guardian-nudges';
import { getServerSupabaseClient } from '@/lib/db';

/**
 * Kho lưu lời nhắn nhanh của người thân theo share token.
 * Tự động dùng bảng `guardian_nudges` (Migration 003) trên Supabase khi cấu hình env,
 * và rơi về bộ nhớ cục bộ khi chạy chế độ demo không có Supabase.
 */
export interface GuardianNudgeStore {
  list(token: string): Promise<GuardianNudge[]>;
  add(token: string, code: GuardianNudgeCode, sentAt: Date): Promise<GuardianNudge[]>;
}

interface GuardianNudgeRow {
  code: GuardianNudgeCode;
  created_at: string;
}

export function createSupabaseNudgeStore(client: SupabaseClient): GuardianNudgeStore {
  return {
    async list(token) {
      const { data, error } = await client
        .from('guardian_nudges')
        .select('code, created_at')
        .eq('share_token', token)
        .order('created_at', { ascending: true });
      if (error) throw new Error(`Failed to list guardian nudges: ${error.message}`);
      return ((data as GuardianNudgeRow[] | null) ?? []).map((row) => ({
        code: row.code,
        sentAt: row.created_at,
      }));
    },
    async add(token, code, sentAt) {
      const { error } = await client.from('guardian_nudges').insert({
        share_token: token,
        code,
        created_at: sentAt.toISOString(),
      });
      if (error) throw new Error(`Failed to persist guardian nudge: ${error.message}`);
      return this.list(token);
    },
  };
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
  const supabase = getServerSupabaseClient();
  if (supabase) {
    return createSupabaseNudgeStore(supabase);
  }
  if (!globalForNudges.__finshieldGuardianNudges) {
    globalForNudges.__finshieldGuardianNudges = createInMemoryNudgeStore();
  }
  return globalForNudges.__finshieldGuardianNudges;
}
