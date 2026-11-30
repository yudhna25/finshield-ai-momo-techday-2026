'use client';

import React, { useEffect } from 'react';
import { useAppShell } from './AppShell';

/**
 * Màn chờ chuyển trang (bước 2): thanh tiến trình trắng mảnh mép trên + mảng lật logo gập–mở lặp
 * (qua logo thanh trên) + khung xương lấp lánh theo bố cục trang đích.
 */
export function RouteLoading({ variant }: { variant: 'feed' | 'ops' }) {
  const { setLogoState } = useAppShell();
  useEffect(() => {
    setLogoState({ pull: 0, loading: true });
    return () => setLogoState({ pull: 0, loading: false });
  }, [setLogoState]);

  return (
    <div role="status" aria-label="Đang tải trang">
      <div className="fixed inset-x-0 top-0 z-[120] h-[2px] overflow-hidden" aria-hidden="true">
        <span className="fs-progress-fill block h-full w-full bg-[var(--fs-ink-strong)] shadow-[0_0_10px_var(--fs-ink-strong)]" />
      </div>
      {variant === 'feed' ? (
        <div className="mx-auto w-full max-w-[640px]" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex gap-3 border-b border-[var(--fs-border-pale)] px-4 py-4">
              <span className="fs-skeleton h-10 w-10 shrink-0 rounded-full" />
              <div className="grid flex-1 gap-2">
                <span className="fs-skeleton h-3.5 w-1/3 rounded-full" />
                <span className="fs-skeleton h-3.5 w-11/12 rounded-full" />
                <span className="fs-skeleton h-3.5 w-2/3 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="mx-auto grid w-full max-w-[1200px] gap-4 px-4 py-6" aria-hidden="true">
          <span className="fs-skeleton h-8 w-64 rounded-md" />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {[0, 1, 2, 3].map((i) => <span key={i} className="fs-skeleton h-24 rounded-[var(--fs-radius-card)]" />)}
          </div>
          {[0, 1, 2, 3, 4].map((i) => <span key={i} className="fs-skeleton h-12 rounded-[var(--fs-radius-control)]" />)}
        </div>
      )}
      <span className="sr-only">Đang tải trang…</span>
    </div>
  );
}
