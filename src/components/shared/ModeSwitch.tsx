'use client';

import React from 'react';
import Link from 'next/link';
import { MODE_LABELS, type AppMode } from './nav-config';

interface ModeSwitchProps {
  mode: AppMode;
}

/**
 * Nút chuyển chế độ Người dùng ↔ Chuyên viên (ADR-010, spec §2.10).
 * Sang Chuyên viên mở `/ops` (nếu chưa có cookie phiên, cổng passcode hiện ngay);
 * về Người dùng mở `/` không cần passcode.
 * Vùng chạm giữ 48px dưới lg (I8) nhưng phần nhìn thấy chỉ là rãnh 34px để thanh trên gọn.
 */
export function ModeSwitch({ mode }: ModeSwitchProps) {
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
    </div>
  );
}
