'use client';

import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { PublicPolicySummary } from '@/app/api/shield/_lib/policies';
import { findNewPolicies } from '@/components/shield/policy-names';

/** Thông báo tự ẩn sau ngần này, đủ để đọc 1 câu. */
const AUTO_HIDE_MS = 12_000;

interface RealtimePolicyBannerProps {
  status: 'loading' | 'ready' | 'error';
  rules: PublicPolicySummary[];
}

/**
 * Thanh trượt xuống khi đội Ops vừa xuất bản luật phòng vệ mới:
 * "🛡️ Mạng lưới FinShield vừa cập nhật lá chắn mới: [Tên luật] — Hiệu lực tức thì".
 * Không hiện cho các luật đã có sẵn lúc mở trang.
 */
export function RealtimePolicyBanner({ status, rules }: RealtimePolicyBannerProps) {
  const seenIds = useRef<Set<string> | null>(null);
  const [announced, setAnnounced] = useState<PublicPolicySummary | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (status !== 'ready') return;
    const fresh = findNewPolicies(seenIds.current, rules);
    seenIds.current = new Set(rules.map((r) => r.id));
    if (fresh.length === 0) return;
    const newest = [...fresh].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
    setAnnounced(newest);
    setVisible(true);
  }, [status, rules]);

  useEffect(() => {
    if (!visible) return;
    const timer = window.setTimeout(() => setVisible(false), AUTO_HIDE_MS);
    return () => window.clearTimeout(timer);
  }, [visible, announced]);

  if (!announced) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed inset-x-0 top-20 z-40 flex justify-center px-4 transition duration-300 ease-out motion-reduce:transition-none ${
        visible ? 'translate-y-0 opacity-100' : 'pointer-events-none -translate-y-4 opacity-0'
      }`}
    >
      <div className="flex w-full max-w-xl items-start gap-3 rounded-2xl border border-emerald-200 bg-white px-4 py-3 shadow-lg">
        <p className="min-w-0 flex-1 text-sm text-slate-800">
          <span className="font-semibold">🛡️ Mạng lưới FinShield vừa cập nhật lá chắn mới:</span> {announced.name}{' '}
          <span className="font-semibold text-emerald-700">— Hiệu lực tức thì</span>
        </p>
        <button
          type="button"
          onClick={() => setVisible(false)}
          aria-label="Đóng thông báo"
          className="h-7 w-7 shrink-0 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="mx-auto h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
