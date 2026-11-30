'use client';

import React from 'react';
import Link from 'next/link';
import { haptic } from './motion';
import { ICON_MAP } from './NavPanel';
import { isTabActive, tabsForMode, type AppMode } from './nav-config';

interface BottomNavProps {
  mode: AppMode;
  pathname: string | null;
  onOpenQr: (event?: React.MouseEvent<HTMLButtonElement>) => void;
}

/**
 * Thanh đáy (< lg), redesign 30/11: thanh liền mép theo giao diện (tối: nền đen icon trắng; sáng: ngược lại),
 * icon không chữ (chữ hiện khi bật Dễ đọc), icon đang chọn đậm + nảy, nút giữa tròn đảo màu.
 * Vùng bấm ≥ 48px, chừa safe-area-inset-bottom.
 */
export function BottomNav({ mode, pathname, onOpenQr }: BottomNavProps) {
  const tabs = tabsForMode(mode);
  const label = 'hidden whitespace-nowrap text-[11px] font-semibold leading-none [.fs-easy-read_&]:block';

  return (
    <nav
      aria-label={mode === 'specialist' ? 'Điều hướng chuyên viên' : 'Điều hướng chính'}
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--fs-border-pale)] bg-[var(--fs-canvas)] lg:hidden"
    >
      <div className="mx-auto grid h-[60px] max-w-[640px] grid-cols-5 items-center px-2 [.fs-easy-read_&]:h-[68px]">
        {tabs.map((tab, index) => {
          const Icon = ICON_MAP[tab.icon];
          const active = isTabActive(pathname, tab);
          const center = index === 2;

          if (center) {
            const inner = (
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--fs-ink-strong)] text-[var(--fs-canvas)] shadow-[var(--fs-shadow-2)] transition-transform duration-300 group-hover:scale-105 group-active:scale-90" aria-hidden="true">
                <Icon className="h-[22px] w-[22px]" strokeWidth={2.4} aria-hidden={true} />
              </span>
            );
            const cls = 'pressable zen-focus group flex min-h-[48px] flex-col items-center justify-center gap-1 text-[var(--fs-ink-strong)]';
            return tab.action === 'qr' ? (
              <button key={tab.href} type="button" onClick={(e) => { haptic(12); onOpenQr(e); }} aria-label={tab.label} className={cls}>
                {inner}
                <span className={label}>{tab.label}</span>
              </button>
            ) : (
              <Link key={tab.href} href={tab.href} onClick={() => haptic(8)} aria-label={tab.label} aria-current={active ? 'page' : undefined} className={cls}>
                {inner}
                <span className={label}>{tab.label}</span>
              </Link>
            );
          }

          return (
            <Link
              key={tab.href}
              href={tab.href}
              onClick={() => haptic(8)}
              aria-label={tab.label}
              aria-current={active ? 'page' : undefined}
              className={`pressable zen-focus flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-[var(--fs-radius-control)] transition-opacity ${
                active ? 'text-[var(--fs-ink-strong)] opacity-100' : 'text-[var(--fs-ink-strong)] opacity-[0.55] hover:opacity-90'
              }`}
            >
              <Icon
                key={active ? 'on' : 'off'}
                className={`h-[25px] w-[25px] ${active ? 'fs-pop' : ''}`}
                strokeWidth={active ? 2.6 : 2}
                fill={active && (tab.icon === 'home' || tab.icon === 'user') ? 'currentColor' : 'none'}
                aria-hidden={true}
              />
              <span className={label}>{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
