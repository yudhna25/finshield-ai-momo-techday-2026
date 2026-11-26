'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import type { PublicPolicySummary } from '@/app/api/shield/_lib/policies';
import { findNewPolicies } from '@/components/shield/policy-names';

const AUTO_HIDE_MS = 12_000;

interface RealtimePolicyBannerProps {
  status: 'loading' | 'ready' | 'error';
  rules: PublicPolicySummary[];
}

/**
 * ZEN Glass Realtime Broadcast Toast khi chuyên viên /ops vừa duyệt luật mới.
 * Không dùng raw emoji — dùng Lucide ShieldCheck SVG sắc nét.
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
      className={`fixed inset-x-0 top-[74px] z-40 flex justify-center px-4 transition duration-300 ease-out motion-reduce:transition-none ${
        visible ? 'translate-y-0 opacity-100' : 'pointer-events-none -translate-y-4 opacity-0'
      }`}
    >
      <div className="zen-glass flex w-full max-w-xl items-start gap-3 rounded-[20px] border border-[var(--fs-safe-border)] px-4 py-3 shadow-[var(--fs-shadow-3)]">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--fs-safe-soft)] text-[var(--fs-safe)]">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
        </span>
        <p className="min-w-0 flex-1 text-[13.5px] leading-snug text-[var(--fs-ink-strong)]">
          <span className="font-semibold">Mạng lưới FinShield vừa cập nhật lá chắn mới:</span>{' '}
          <span>{announced.name}</span>{' '}
          <span className="font-semibold text-[var(--fs-safe-ink)]">— Hiệu lực tức thì</span>
        </p>
        <button
          type="button"
          onClick={() => setVisible(false)}
          aria-label="Đóng thông báo"
          className="pressable zen-focus flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[var(--fs-ink-muted)] hover:bg-[var(--fs-neutral-soft)] hover:text-[var(--fs-ink-strong)]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
