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

type Move = { n: number; from: number; to: number; dir: 1 | -1 };

/**
 * Thanh đáy "Nếp lật" (< lg, 30/11 vòng 3), chỉ cho 4 tab thường:
 * - Ô trắng góc cắt chéo như logo nằm dưới tab đang chọn.
 * - Đổi tab: ô tách thành một tờ giấy 2 mặt (mặt sau xám), bay vòng cung sang tab mới và lật trọn 360°,
 *   bóng đổ chạy theo dưới; các icon nằm trên đường bay lật lần lượt như domino; tới nơi ô nảy và góc gập xuống.
 * - Chạm lại tab đang mở: góc gập rung lên và cuộn về đầu trang.
 * Nút Quét QR có hiệu ứng riêng (NavCameraButton). Chuyên viên: thêm tia quét trên mép thanh + vệt sáng lướt ô.
 * Vùng bấm ≥ 48px, chừa safe-area-inset-bottom; chữ chỉ hiện khi bật Dễ đọc.
 */
export function BottomNav({ mode, pathname, onOpenQr }: BottomNavProps) {
  const tabs = tabsForMode(mode);
  const routeIndex = tabs.findIndex((tab) => isTabActive(pathname, tab));
  // Ô chạy ngay khi chạm, không chờ trang mới tải xong.
  const [pending, setPending] = useState<number | null>(null);
  useEffect(() => { setPending(null); }, [routeIndex]);
  const activeIndex = pending ?? routeIndex;
  const [move, setMove] = useState<Move>({ n: 0, from: activeIndex, to: activeIndex, dir: 1 });
  const [flutter, setFlutter] = useState(0);
  const lastRef = useRef(activeIndex);

  useEffect(() => {
    const from = lastRef.current;
    if (from === activeIndex) return;
    lastRef.current = activeIndex;
    if (from < 0 || activeIndex < 0) return;
    setMove((m) => ({ n: m.n + 1, from, to: activeIndex, dir: activeIndex > from ? 1 : -1 }));
  }, [activeIndex]);

  const label = 'hidden whitespace-nowrap text-[11px] font-semibold leading-none [.fs-easy-read_&]:block';
  const specialist = mode === 'specialist';
  const slot = (i: number) => ({ transform: `translateX(${i * 100}%)` });
  const moved = move.n > 0;
  const dist = Math.abs(move.to - move.from);
  const vars = (extra: Record<string, string | number> = {}) =>
    ({ '--dir': move.dir, '--dist': move.to - move.from, ...extra }) as React.CSSProperties;

  return (
    <nav
      aria-label={specialist ? 'Điều hướng chuyên viên' : 'Điều hướng chính'}
      data-mode={mode}
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      className="fs-navbar fixed inset-x-0 bottom-0 z-40 border-t border-[var(--fs-border-pale)] bg-[var(--fs-canvas)] lg:hidden"
    >
      <div className="relative mx-auto grid h-[60px] max-w-[640px] grid-cols-5 items-center px-2 [.fs-easy-read_&]:h-[68px]">
        {/* Lớp giấy: nằm dưới icon, không nhận chạm. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-2 right-2">
          {moved && (
            <span key={`leaf${move.n}`} className="fs-nav-slot fs-nav-leaf-track" style={vars({ '--from': move.from, '--to': move.to })}>
              <span className="fs-nav-leaf-shadow" />
              <span className="fs-nav-leaf">
                <span className="fs-nav-face fs-nav-face--front"><span className="fs-nav-flap" /></span>
                <span className="fs-nav-face fs-nav-face--back" />
              </span>
            </span>
          )}
          {activeIndex >= 0 && (
            <span className="fs-nav-slot" style={slot(activeIndex)}>
              <span
                key={`t${move.n}-${flutter}`}
                className="fs-nav-tile"
                data-moved={moved || undefined}
                data-flutter={flutter > 0 || undefined}
                style={vars()}
              >
                <span className="fs-nav-flap" />
                {specialist && <span className="fs-nav-sheen" />}
              </span>
            </span>
          )}
          {specialist && activeIndex >= 0 && (
            <span className="fs-nav-slot fs-nav-slot--glide" style={slot(activeIndex)}>
              <span className="fs-nav-laser" />
            </span>
          )}
        </div>

        {tabs.map((tab, index) => {
          if (tab.action === 'qr') {
            return <NavCameraButton key={tab.href} label={tab.label} labelClass={label} onOpenQr={onOpenQr} />;
          }
          const Icon = ICON_MAP[tab.icon];
          const active = index === activeIndex;
          const between = moved && index !== move.to && (index - move.from) * move.dir > 0 && (move.to - index) * move.dir > 0;
          const leaving = moved && index === move.from;
          const iconClass = active ? 'fs-nav-icon-in' : between ? 'fs-nav-domino' : leaving ? 'fs-nav-icon-out' : '';
          const delay = between ? (Math.abs(index - move.from) / Math.max(1, dist)) * 380 : 0;

          return (
            <Link
              key={tab.href}
              href={tab.href}
              onClick={() => {
                if (active) {
                  haptic([6, 30, 6]);
                  setFlutter((f) => f + 1);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                  return;
                }
                haptic([8, 20, 8]);
                setPending(index);
              }}
              aria-label={tab.label}
              aria-current={active ? 'page' : undefined}
              className={`pressable zen-focus relative flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-[var(--fs-radius-control)] transition-[color,opacity] duration-300 ${
                active ? 'text-[var(--fs-canvas)] opacity-100 delay-300' : 'text-[var(--fs-ink-strong)] opacity-[0.55] hover:opacity-90'
              }`}
            >
              <span
                key={`${move.n}-${active}`}
                className={`inline-flex ${iconClass}`}
                style={{ animationDelay: delay ? `${delay}ms` : undefined, ...vars() }}
              >
                <Icon className="h-[24px] w-[24px]" strokeWidth={active ? 2.5 : 2} aria-hidden={true} />
              </span>
              <span className={label}>{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
