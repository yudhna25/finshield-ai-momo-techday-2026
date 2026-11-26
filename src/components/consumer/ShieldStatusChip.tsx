'use client';

import React, { useEffect } from 'react';
import { useFinShieldTheme } from '@/components/shared/ThemeProvider';

interface ShieldStatusChipProps {
  status: 'loading' | 'ready' | 'error';
  count: number;
}

/** Chip trạng thái trực tiếp dưới tiêu đề Hero + đồng bộ số luật lên Top Bar. */
export function ShieldStatusChip({ status, count }: ShieldStatusChipProps) {
  const { setLivePolicyCount } = useFinShieldTheme();

  useEffect(() => {
    if (status === 'ready') {
      setLivePolicyCount(count);
    }
  }, [status, count, setLivePolicyCount]);

  if (status === 'error') return null;
  return (
    <div
      className="inline-flex items-center gap-2 rounded-full border border-[var(--fs-safe-border)] bg-[var(--fs-safe-soft)] px-3.5 py-1.5 text-xs font-medium text-[var(--fs-safe-ink)]"
      aria-live="polite"
    >
      <span className="relative flex h-2 w-2" aria-hidden="true">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--fs-safe)] opacity-60 motion-reduce:hidden" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--fs-safe)]" />
      </span>
      <span className="tabular-nums">
        {status === 'loading'
          ? 'Lá chắn trực tuyến · Đang đồng bộ luật phòng vệ'
          : `Lá chắn trực tuyến · Đang áp dụng ${count} luật phòng vệ Realtime`}
      </span>
    </div>
  );
}
