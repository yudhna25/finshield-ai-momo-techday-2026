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

interface BottomNavProps {
  mode: AppMode;
  pathname: string | null;
  onOpenQr: (event?: React.MouseEvent<HTMLButtonElement>) => void;
}

/**
 * Thanh điều hướng dưới đáy kiểu ứng dụng ví (< lg):
 * - 5 vị trí cố định, nút giữa nổi tròn ≥ 56px (Quét QR ở Người dùng, Điều tra ở Chuyên viên).
 * - Nhãn tab luôn hiện rõ, vùng bấm ≥ 48px, chừa khoảng safe-area-inset-bottom.
 */
export function BottomNav({ mode, pathname, onOpenQr }: BottomNavProps) {
  const tabs = tabsForMode(mode);

  return (
    <nav
      aria-label={mode === 'specialist' ? 'Điều hướng chuyên viên' : 'Điều hướng chính'}
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--fs-border-pale)] bg-[var(--fs-surface)] lg:hidden"
    >
      <div className="mx-auto grid max-w-[640px] grid-cols-5 items-end px-1 pb-1.5 pt-1">
        {tabs.map((tab, index) => {
          const Icon = ICON_MAP[tab.icon];
          const active = isTabActive(pathname, tab);

          if (tab.action === 'qr') {
            return (
              <div key={tab.href} className="flex flex-col items-center">
                <button
                  type="button"
                  onClick={onOpenQr}
                  aria-label={tab.label}
                  className="pressable zen-focus group flex min-h-[56px] w-full flex-col items-center justify-end gap-1 pb-0.5 text-center"
                >
                  <span
                    className="-mt-6 flex h-[58px] w-[58px] items-center justify-center rounded-full border-[3px] border-[var(--fs-brand)] bg-[var(--fs-carbon)] text-[var(--fs-brand)] shadow-[var(--fs-shadow-2)] transition-transform group-hover:scale-[1.03]"
                    aria-hidden="true"
                  >
                    <Icon className="h-6 w-6" aria-hidden={true} />
                  </span>
                  <span className="whitespace-nowrap text-[11px] font-bold leading-none text-[var(--fs-ink-strong)]">
                    {tab.label}
                  </span>
                </button>
              </div>
            );
          }

          const isSpecialistCenter = mode === 'specialist' && index === 2;
          const targetHref = tab.fallbackHref ?? tab.href;

          if (isSpecialistCenter) {
            return (
              <div key={tab.href} className="flex flex-col items-center">
                <Link
                  href={targetHref}
                  aria-label={tab.label}
                  aria-current={active ? 'page' : undefined}
                  className="pressable zen-focus group flex min-h-[56px] w-full flex-col items-center justify-end gap-1 pb-0.5 text-center"
                >
                  <span
                    className={`-mt-6 flex h-[56px] w-[56px] items-center justify-center rounded-full border-[2.5px] shadow-[var(--fs-shadow-2)] transition-transform group-hover:scale-[1.03] ${
                      active
                        ? 'border-[var(--fs-brand)] bg-[var(--fs-surface-elevated)] text-[var(--fs-brand)]'
                        : 'border-[var(--fs-uv)] bg-[var(--fs-surface-elevated)] text-[var(--fs-uv-ink)]'
                    }`}
                    aria-hidden="true"
                  >
                    <Icon className="h-6 w-6" aria-hidden={true} />
                  </span>
                  <span
                    className={`whitespace-nowrap text-[11px] leading-none ${
                      active ? 'font-bold text-[var(--fs-ink-strong)]' : 'font-semibold text-[var(--fs-ink-muted)]'
                    }`}
                  >
                    {tab.label}
                  </span>
                </Link>
              </div>
            );
          }

          return (
            <Link
              key={tab.href}
              href={targetHref}
              aria-label={tab.label}
              aria-current={active ? 'page' : undefined}
              className={`pressable zen-focus flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-[var(--fs-radius-control)] px-0.5 py-1 text-center ${
                active ? 'text-[var(--fs-ink-strong)]' : 'text-[var(--fs-ink-muted)] hover:text-[var(--fs-ink-strong)]'
              }`}
            >
              <span
                className={`flex h-7 w-10 items-center justify-center rounded-lg border transition-colors ${
                  active
                    ? 'border-[var(--fs-brand-border)] bg-[var(--fs-brand-soft)] text-[var(--fs-brand-ink)]'
                    : 'border-transparent bg-transparent'
                }`}
                aria-hidden="true"
              >
                <Icon className="h-[19px] w-[19px]" aria-hidden={true} />
              </span>
              <span className={`whitespace-nowrap text-[11px] leading-none ${active ? 'font-bold' : 'font-medium'}`}>
                {tab.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
