'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { BrandLogo } from './BrandLogo';
import { haptic, prefersReducedMotion } from './motion';
import { MODE_LABELS, type AppMode } from './nav-config';

interface ModeSwitchProps {
  mode: AppMode;
}

/**
 * Nút chuyển chế độ Người dùng ↔ Chuyên viên (ADR-010, spec §2.10).
 * Sang Chuyên viên mở `/ops` (nếu chưa có cookie phiên, cổng passcode hiện ngay);
 * về Người dùng mở `/` không cần passcode.
 * Vùng chạm giữ 48px dưới lg (I8) nhưng phần nhìn thấy chỉ là rãnh 34px để thanh trên gọn.
 * (f) Chuyển chế độ: lớp phủ toàn màn hình, logo "Nếp lật" gập như lật trang rồi mới chuyển trang.
 */
export function ModeSwitch({ mode }: ModeSwitchProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [switching, setSwitching] = useState<AppMode | null>(null);

  useEffect(() => {
    if (!switching) return;
    const t = window.setTimeout(() => setSwitching(null), 2500); // an toàn nếu điều hướng bị chặn
    return () => window.clearTimeout(t);
  }, [switching]);
  useEffect(() => {
    const t = window.setTimeout(() => setSwitching(null), 260);
    return () => window.clearTimeout(t);
  }, [pathname]);

  const go = (e: React.MouseEvent, key: AppMode, href: string) => {
    if (key === mode || prefersReducedMotion()) return;
    e.preventDefault();
    haptic([10, 50, 18]);
    setSwitching(key);
    window.setTimeout(() => router.push(href), 480);
  };
  const items: Array<{ href: string; key: AppMode }> = [
    { href: '/', key: 'user' },
    { href: '/ops', key: 'specialist' },
  ];

  return (
    <div role="group" aria-label="Chuyển chế độ giao diện" className="relative inline-flex shrink-0 items-center">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 h-[34px] -translate-y-1/2 rounded-full border border-[var(--fs-border-subtle)] bg-[var(--fs-surface-subtle)]"
      />
      {items.map(({ href, key }) => {
        const active = mode === key;
        return (
          <Link
            key={key}
            href={href}
            aria-current={active ? 'true' : undefined}
            onClick={(e) => go(e, key, href)}
            className="pressable zen-focus group relative inline-flex min-h-[48px] items-center justify-center rounded-full px-[3px] lg:min-h-[38px]"
          >
            <span
              className={`inline-flex h-[28px] items-center whitespace-nowrap rounded-full px-2.5 text-[12px] font-semibold transition-colors lg:px-3 lg:text-[13px] ${
                active
                  ? 'bg-[var(--fs-neutral-solid)] text-[var(--fs-on-neutral)]'
                  : 'text-[var(--fs-ink-muted)] group-hover:text-[var(--fs-ink-strong)]'
              }`}
            >
              {MODE_LABELS[key]}
            </span>
          </Link>
        );
      })}
      {switching && typeof document !== 'undefined' && createPortal(
        <div role="status" className="fs-mode-overlay fixed inset-0 z-[200] flex flex-col items-center justify-center gap-5 bg-[var(--fs-canvas)] text-[var(--fs-ink-strong)]">
          <BrandLogo symbolOnly loading className="h-16 w-16" />
          <p className="fs-rise text-base font-semibold">Đang chuyển sang chế độ {MODE_LABELS[switching]}…</p>
        </div>,
        document.body,
      )}
    </div>
  );
}
