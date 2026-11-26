'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ActivePoliciesResponse, PublicPolicySummary } from '@/app/api/shield/_lib/policies';

export interface ActivePoliciesState {
  status: 'loading' | 'ready' | 'error';
  count: number;
  rules: PublicPolicySummary[];
}

/**
 * Tải danh sách luật phòng vệ đang hiệu lực từ GET /api/shield/policies/active.
 * `refresh()` dùng khi kết quả có mã luật chưa biết tên (Ops vừa duyệt luật mới).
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
      // Không chặn người dùng: chỉ ẩn chip "Lá chắn trực tuyến", tên luật dùng chữ dự phòng.
      setState((s) => ({ ...s, status: 'error' }));
      console.warn('[policies] load failed', err);
    }
  }, []);

  useEffect(() => {
    void refresh();
    return () => controllerRef.current?.abort();
  }, [refresh]);

  return { ...state, refresh };
}
