'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { haptic } from './motion';
import { ICON_MAP } from './NavPanel';
import { NavCameraButton } from './NavCameraButton';
import { isTabActive, tabsForMode, type AppMode } from './nav-config';

interface BottomNavProps {
  mode: AppMode;
  pathname: string | null;
  onOpenQr: (event?: React.MouseEvent<HTMLButtonElement>) => void;
}

/**
 * Thanh đáy (< lg, làm lại 01/12 theo dáng thanh đáy ví điện tử quen thuộc):
 * - Thanh phẳng tràn hai mép (bo góc để lộ nền tối thành viền đen ở hai bên).
 * - Người dùng: mép trên có gờ cong ở giữa ôm nút Quét QR tròn nổi lên, nhãn nằm trong viên thuốc.
 * - Tab đang chọn: vạch đậm ở mép trên trượt tới (giãn ra khi chạy), icon lật một vòng khi tới nơi.
 * - Chạm lại tab đang mở: icon nảy và cuộn về đầu trang.
 * - Chuyên viên: 5 tab phẳng, vạch chỉ báo có quầng sáng.
 * Vùng bấm ≥ 48px, chừa safe-area-inset-bottom; luôn có nhãn chữ dưới icon.
 */
export function BottomNav({ mode, pathname, onOpenQr }: BottomNavProps) {
  const tabs = tabsForMode(mode);
  const routeIndex = tabs.findIndex((tab) => isTabActive(pathname, tab));
  // Vạch chạy ngay khi chạm, không chờ trang mới tải xong.
  const [pending, setPending] = useState<number | null>(null);
  useEffect(() => { setPending(null); }, [routeIndex]);
  const activeIndex = pending ?? routeIndex;
  const [moves, setMoves] = useState(0);
  const [bump, setBump] = useState(0);
  const lastRef = useRef(activeIndex);

  useEffect(() => {
    if (lastRef.current === activeIndex) return;
    lastRef.current = activeIndex;
    setMoves((n) => n + 1);
  }, [activeIndex]);

  const specialist = mode === 'specialist';
  const hasQr = tabs.some((tab) => tab.action === 'qr');

  return (
    <nav
      aria-label={specialist ? 'Điều hướng chuyên viên' : 'Điều hướng chính'}
      data-mode={mode}
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      className="fs-navbar fixed inset-x-0 bottom-0 z-40 border-t border-[var(--fs-border-subtle)] bg-[var(--fs-surface)] lg:hidden"
    >
      {hasQr && (
        <svg className="fs-nav-dome" viewBox="0 0 150 28" aria-hidden="true">
          <path className="fs-nav-dome-fill" d="M0 27 C38 27 42 1 75 1 C108 1 112 27 150 27 L150 28 L0 28 Z" />
          <path className="fs-nav-dome-line" d="M0 27.5 C38 27.5 42 0.5 75 0.5 C108 0.5 112 27.5 150 27.5" />
        </svg>
      )}
      <div className="relative mx-auto grid h-[64px] max-w-[640px] grid-cols-5 items-center px-2 [.fs-easy-read_&]:h-[76px]">
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-2 right-2">
          {activeIndex >= 0 && (
            <span className="fs-nav-slot" style={{ transform: `translateX(${activeIndex * 100}%)` }}>
              <span key={moves} className="fs-nav-ind" data-moved={moves > 0 || undefined} />
            </span>
          )}
        </div>

        {tabs.map((tab, index) => {
          if (tab.action === 'qr') {
            return <NavCameraButton key={tab.href} label={tab.label} onOpenQr={onOpenQr} />;
          }
          const Icon = ICON_MAP[tab.icon];
          const active = index === activeIndex;
          const iconClass = active ? (bump ? 'fs-nav-bump' : moves > 0 ? 'fs-nav-flip' : '') : '';

          return (
            <Link
              key={tab.href}
              href={tab.href}
              onClick={() => {
                if (active) {
                  haptic([6, 30, 6]);
                  setBump((b) => b + 1);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                  return;
                }
                haptic([8, 20, 8]);
                setBump(0);
                setPending(index);
              }}
              aria-label={tab.label}
              aria-current={active ? 'page' : undefined}
              className={`pressable zen-focus relative flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-[var(--fs-radius-control)] transition-colors duration-300 ${
                active ? 'text-[var(--fs-ink-strong)]' : 'text-[var(--fs-nav-dim)] hover:text-[var(--fs-ink-strong)]'
              }`}
            >
              <span key={`${moves}-${bump}-${active}`} className={`inline-flex ${iconClass}`}>
                <Icon className="h-[24px] w-[24px]" strokeWidth={active ? 2.5 : 2} aria-hidden={true} />
              </span>
              <span className="whitespace-nowrap text-[0.8125rem] font-semibold leading-none">{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
