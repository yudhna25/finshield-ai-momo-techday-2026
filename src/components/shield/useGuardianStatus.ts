'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { GuardianPublicView } from '@/app/api/shield/_lib/guardian';

export type GuardianWaitState =
  | { phase: 'pending'; request: GuardianPublicView | null }
  | { phase: 'answered'; request: GuardianPublicView }
  | { phase: 'expired' }
  | { phase: 'missing' };

/** Hỏi lại máy chủ mỗi 2 giây: đủ nhanh cho yêu cầu "< 2 giây" và chạy cả khi chưa có Supabase. */
const POLL_MS = 2000;

/**
 * Nghe Supabase Realtime Broadcast trên kênh `guardian:${token}` nếu đã cấu hình Supabase.
 * Thư viện chỉ tải khi cần. Trả về hàm hủy đăng ký.
 */
async function subscribeRealtime(token: string, onMessage: () => void): Promise<() => void> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return () => {};
  const { createClient } = await import('@supabase/supabase-js');
  const client = createClient(url, anonKey, { auth: { persistSession: false } });
  const channel = client.channel(`guardian:${token}`).on('broadcast', { event: 'decision' }, onMessage).subscribe();
  return () => {
    void client.removeChannel(channel);
  };
}

/** Theo dõi câu trả lời của người thân cho 1 link. Dừng hỏi khi đã có kết quả hoặc hết hạn. */
export function useGuardianStatus(token: string | null) {
  const [state, setState] = useState<GuardianWaitState>({ phase: 'pending', request: null });
  const finished = useRef(false);

  const check = useCallback(async () => {
    if (!token || finished.current) return;
    try {
      const res = await fetch(`/api/shield/guardian/${token}`, { cache: 'no-store' });
      if (res.status === 410) {
        finished.current = true;
        setState({ phase: 'expired' });
        return;
      }
      if (res.status === 404) {
        finished.current = true;
        setState({ phase: 'missing' });
        return;
      }
      if (!res.ok) return; // lỗi tạm thời: lần hỏi sau thử lại
      const { request } = (await res.json()) as { request: GuardianPublicView };
      if (request.status === 'PENDING') {
        setState({ phase: 'pending', request });
      } else {
        finished.current = true;
        setState({ phase: 'answered', request });
      }
    } catch {
      // mất mạng tạm thời: lần hỏi sau thử lại
    }
  }, [token]);

  useEffect(() => {
    finished.current = false;
    setState({ phase: 'pending', request: null });
    if (!token) return;
    void check();
    const timer = window.setInterval(() => void check(), POLL_MS);
    let unsubscribe: () => void = () => {};
    let cancelled = false;
    subscribeRealtime(token, () => void check())
      .then((off) => {
        if (cancelled) off();
        else unsubscribe = off;
      })
      .catch((err) => console.warn('[guardian] realtime unavailable, polling only', err));
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      unsubscribe();
    };
  }, [token, check]);

  return state;
}
