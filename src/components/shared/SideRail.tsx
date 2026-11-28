'use client';

import React from 'react';
import Link from 'next/link';
import {
  BarChart3,
  BellRing,
  ClipboardCheck,
  Home,
  QrCode,
  Radar,
  Scale,
  ScanSearch,
  ShieldAlert,
  User,
} from 'lucide-react';
import {
  MODE_LABELS,
  isTabActive,
  tabsForMode,
  type AppMode,
  type NavIconName,
} from './nav-config';

const ICON_MAP: Record<NavIconName, React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>> = {
  home: Home,
  'scan-search': ScanSearch,
  'qr-code': QrCode,
  'shield-alert': ShieldAlert,
  user: User,
  'clipboard-check': ClipboardCheck,
  'bell-ring': BellRing,
  radar: Radar,
  scale: Scale,
  'bar-chart-3': BarChart3,
};

interface SideRailProps {
  mode: AppMode;
  pathname: string | null;
  onOpenQr: (event?: React.MouseEvent<HTMLButtonElement>) => void;
  livePolicyCount: number | null;
}

/**
 * Cột điều hướng trái trên máy tính (≥ lg), giữ cùng 5 mục với thanh đáy di động.
 */
export function SideRail({ mode, pathname, onOpenQr, livePolicyCount }: SideRailProps) {
  const tabs = tabsForMode(mode);
  const rulesLabel = livePolicyCount !== null ? `${livePolicyCount} quy tắc đang bật` : 'Đang bảo vệ';

  return (
    <aside
      aria-label={mode === 'specialist' ? 'Điều hướng chuyên viên' : 'Điều hướng chính'}
      className="sticky top-[64px] hidden h-[calc(100dvh-64px)] w-[232px] shrink-0 flex-col justify-between overflow-y-auto border-r border-[var(--fs-border-pale)] bg-[var(--fs-surface)] px-3 py-4 lg:flex"
    >
      <nav aria-label={mode === 'specialist' ? 'Danh mục chuyên viên' : 'Danh mục người dùng'} className="grid gap-1.5">
        {tabs.map((tab) => {
          const Icon = ICON_MAP[tab.icon];
          const active = isTabActive(pathname, tab);

          if (tab.action === 'qr') {
            return (
              <button
                key={tab.href}
                type="button"
                onClick={onOpenQr}
                aria-label={tab.label}
                className="pressable zen-focus my-1 flex min-h-[48px] w-full items-center gap-3 rounded-[var(--fs-radius-control)] border border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] px-3.5 text-left text-[15px] font-semibold text-[var(--fs-ink-strong)] hover:border-[var(--fs-brand-border)] hover:bg-[var(--fs-brand-soft)]"
              >
                <span
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--fs-brand)] bg-[var(--fs-carbon)] text-[var(--fs-brand)]"
                  aria-hidden="true"
                >
                  <Icon className="h-4 w-4" aria-hidden={true} />
                </span>
                <span>{tab.label}</span>
              </button>
            );
          }

          const targetHref = tab.fallbackHref ?? tab.href;

          return (
            <Link
              key={tab.href}
              href={targetHref}
              aria-label={tab.label}
              aria-current={active ? 'page' : undefined}
              className={`pressable zen-focus flex min-h-[48px] items-center gap-3 rounded-[var(--fs-radius-control)] px-3.5 text-[15px] transition-colors ${
                active
                  ? 'border border-[var(--fs-brand-border)] bg-[var(--fs-brand-soft)] font-semibold text-[var(--fs-ink-strong)]'
                  : 'border border-transparent font-medium text-[var(--fs-ink-muted)] hover:bg-[var(--fs-neutral-soft)] hover:text-[var(--fs-ink-strong)]'
              }`}
            >
              <Icon
                className={`h-[19px] w-[19px] shrink-0 ${active ? 'text-[var(--fs-brand-ink)]' : ''}`}
                aria-hidden={true}
              />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-6 grid gap-2 border-t border-[var(--fs-border-pale)] pt-4">
        <p className="px-1 text-[12px] font-semibold text-[var(--fs-ink-muted)]">
          Chế độ: <span className="text-[var(--fs-ink-strong)]">{MODE_LABELS[mode]}</span>
        </p>
        <span
          className="inline-flex min-h-[36px] items-center gap-2 rounded-[var(--fs-radius-control)] border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] px-3 text-[12.5px] font-medium text-[var(--fs-ink-base)]"
          aria-live="polite"
        >
          <span className="h-[7px] w-[7px] shrink-0 rounded-full bg-[var(--fs-brand)]" aria-hidden="true" />
          <span className="fs-num truncate">{rulesLabel}</span>
        </span>
      </div>
    </aside>
  );
}
