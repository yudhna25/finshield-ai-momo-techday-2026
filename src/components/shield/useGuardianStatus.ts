'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { GuardianPublicView } from '@/app/api/shield/_lib/guardian';

export type GuardianWaitState =
  | { phase: 'pending'; request: GuardianPublicView | null }
  | { phase: 'answered'; request: GuardianPublicView }
  | { phase: 'expired'; request?: GuardianPublicView }
  | { phase: 'missing' };

/** Hỏi lại máy chủ mỗi 2 giây: đủ nhanh cho yêu cầu "< 2 giây" và chạy cả khi chưa có Supabase. */
const POLL_MS = 2000;

/**
 * Nghe Supabase Private Realtime Broadcast trên kênh `guardian:${token}` bằng JWT gắn claim
 * `guardian_token` do server cấp (`mintGuardianRealtimeJwt`). Nếu chưa có Supabase/JWT, bỏ qua
 * và dựa vào cơ chế hỏi lại máy chủ mỗi 2 giây.
 */
async function subscribeRealtime(
  token: string,
  realtimeAccessToken: string,
  onMessage: () => void,
): Promise<() => void> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey || !realtimeAccessToken) return () => {};
  const { createClient } = await import('@supabase/supabase-js');
  const client = createClient(url, anonKey, { auth: { persistSession: false } });
  await client.realtime.setAuth(realtimeAccessToken);
  const channel = client
    .channel(`guardian:${token}`, { config: { private: true } })
    .on('broadcast', { event: 'decision_updated' }, onMessage)
    .on('broadcast', { event: 'decision' }, onMessage)
    .on('broadcast', { event: 'nudge' }, onMessage)
    .subscribe();
  return () => {
    void client.removeChannel(channel);
  };
}

/**
 * Theo dõi 1 link người thân: câu trả lời (Dừng / Đã gọi) và các lời nhắn nhanh.
 * Vẫn nghe tiếp SAU khi người thân đã trả lời, vì họ có thể gửi thêm lời nhắn; chỉ dừng khi link hết hạn.
 */
export function useGuardianStatus(token: string | null) {
  const [state, setState] = useState<GuardianWaitState>({ phase: 'pending', request: null });
  const [realtimeJwt, setRealtimeJwt] = useState<string | null>(null);
  const finished = useRef(false);

  const check = useCallback(async () => {
    if (!token || finished.current) return;
    try {
      const res = await fetch(`/api/shield/guardian/${token}`, { cache: 'no-store' });
      if (res.status === 410) {
        finished.current = true;
        setRealtimeJwt(null);
        setState({ phase: 'expired' });
        return;
      }
      if (res.status === 404) {
        finished.current = true;
        setRealtimeJwt(null);
        setState({ phase: 'missing' });
        return;
      }
      if (!res.ok) return; // lỗi tạm thời: lần hỏi sau thử lại
      const { request, realtimeAccessToken } = (await res.json()) as {
        request: GuardianPublicView;
        realtimeAccessToken?: string;
      };
      const isExpired = new Date(request.expiresAt).getTime() <= Date.now();
      if (isExpired) {
        finished.current = true;
        setRealtimeJwt(null);
      } else if (realtimeAccessToken) {
        setRealtimeJwt((prev) => prev ?? realtimeAccessToken);
      }
      if (request.status === 'PENDING') {
        setState(isExpired ? { phase: 'expired', request } : { phase: 'pending', request });
      } else {
        setState({ phase: 'answered', request });
      }
    } catch {
      // mất mạng tạm thời: lần hỏi sau thử lại
    }
  }, [token]);

  useEffect(() => {
    finished.current = false;
    setRealtimeJwt(null);
    setState({ phase: 'pending', request: null });
    if (!token) return;
    void check();
    const timer = window.setInterval(() => {
      if (finished.current) window.clearInterval(timer);
      else void check();
    }, POLL_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, [token, check]);

  useEffect(() => {
    if (!token || !realtimeJwt) return;
    let unsubscribe: () => void = () => {};
    let cancelled = false;
    subscribeRealtime(token, realtimeJwt, () => void check())
      .then((off) => {
        if (cancelled) off();
        else unsubscribe = off;
      })
      .catch((err) => console.warn('[guardian] realtime unavailable, polling only', err));
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [token, realtimeJwt, check]);

  return state;
}
