'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ActivePoliciesResponse, PublicPolicySummary } from '@/app/api/shield/_lib/policies';

export interface ActivePoliciesState {
  status: 'loading' | 'ready' | 'error';
  count: number;
  rules: PublicPolicySummary[];
}

/** Hỏi lại danh sách luật định kỳ khi chưa có Supabase Realtime (chỉ khi tab đang mở). */
const POLL_MS = 15_000;

/**
 * Nghe thay đổi bảng `policy_rules` qua Supabase Realtime nếu đã cấu hình.
 * Không đọc dữ liệu từ sự kiện (bảng có cột điều kiện nội bộ): chỉ coi đó là tín hiệu để tải lại API công khai.
 */
async function subscribePolicyChanges(onChange: () => void): Promise<() => void> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return () => {};
  const { createClient } = await import('@supabase/supabase-js');
  const client = createClient(url, anonKey, { auth: { persistSession: false } });
  const channel = client
    .channel('consumer-policy-rules')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'policy_rules' }, () => onChange())
    .subscribe();
  return () => {
    void client.removeChannel(channel);
  };
}

/**
 * Danh sách luật phòng vệ đang hiệu lực từ GET /api/shield/policies/active, tự cập nhật
 * (Supabase Realtime nếu có, nếu không thì hỏi lại mỗi 15 giây khi tab đang hiển thị).
 * `refresh()` dùng khi kết quả có mã luật chưa biết tên.
 */
export function useActivePolicies() {
  const [state, setState] = useState<ActivePoliciesState>({ status: 'loading', count: 0, rules: [] });
  const controllerRef = useRef<AbortController | null>(null);

  const refresh = useCallback(async () => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    try {
      const res = await fetch('/api/shield/policies/active', { signal: controller.signal, cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as ActivePoliciesResponse;
      setState({ status: 'ready', count: data.count, rules: data.rules });
    } catch (err) {
      if (controller.signal.aborted) return;
      // Không chặn người dùng: giữ danh sách cũ nếu đã có, chỉ ẩn chip khi chưa từng tải được.
      setState((s) => (s.status === 'ready' ? s : { ...s, status: 'error' }));
      console.warn('[policies] load failed', err);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void refresh();
    }, POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    document.addEventListener('visibilitychange', onVisible);

    let unsubscribe: () => void = () => {};
    let cancelled = false;
    subscribePolicyChanges(() => void refresh())
      .then((off) => {
        if (cancelled) off();
        else unsubscribe = off;
      })
      .catch((err) => console.warn('[policies] realtime unavailable, polling only', err));

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      unsubscribe();
      controllerRef.current?.abort();
    };
  }, [refresh]);

  return { ...state, refresh };
}
