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
 */
export function ModeSwitch({ mode }: ModeSwitchProps) {
  const isUser = mode === 'user';
  const isSpecialist = mode === 'specialist';

  return (
    <div
      role="group"
      aria-label="Chuyển chế độ giao diện"
      className="inline-flex shrink-0 items-center rounded-full border border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] p-0.5"
    >
      <Link
        href="/"
        aria-current={isUser ? 'true' : undefined}
        className={`pressable zen-focus inline-flex min-h-[48px] items-center justify-center whitespace-nowrap rounded-full px-3 text-[12.5px] font-semibold transition-colors md:min-h-[38px] md:px-3.5 md:text-[13px] ${
          isUser
            ? 'bg-[var(--fs-neutral-solid)] text-[var(--fs-on-neutral)]'
            : 'text-[var(--fs-ink-muted)] hover:text-[var(--fs-ink-strong)]'
        }`}
      >
        {MODE_LABELS.user}
      </Link>
      <Link
        href="/ops"
        aria-current={isSpecialist ? 'true' : undefined}
        className={`pressable zen-focus inline-flex min-h-[48px] items-center justify-center whitespace-nowrap rounded-full px-3 text-[12.5px] font-semibold transition-colors md:min-h-[38px] md:px-3.5 md:text-[13px] ${
          isSpecialist
            ? 'bg-[var(--fs-neutral-solid)] text-[var(--fs-on-neutral)]'
            : 'text-[var(--fs-ink-muted)] hover:text-[var(--fs-ink-strong)]'
        }`}
      >
        {MODE_LABELS.specialist}
      </Link>
    </div>
  );
}
