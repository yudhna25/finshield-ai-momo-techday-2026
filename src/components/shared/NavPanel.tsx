'use client';

import React from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { flushSync } from 'react-dom';
import {
  BarChart3,
  BellRing,
  Check,
  ClipboardCheck,
  Home,
  Moon,
  Plus,
  QrCode,
  Radar,
  Scale,
  ScanSearch,
  ShieldAlert,
  Sun,
  User,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { JudgeTourPopover } from './JudgeTourPopover';
import { ModeSwitch } from './ModeSwitch';
import { SpecialistStatus } from './SpecialistStatus';
import { haptic, prefersReducedMotion } from './motion';
import { isTabActive, tabsForMode, type AppMode, type NavIconName } from './nav-config';
import { useFinShieldTheme } from './ThemeProvider';

export const ICON_MAP: Record<NavIconName, React.ComponentType<{ className?: string; 'aria-hidden'?: boolean; strokeWidth?: number; fill?: string }>> = {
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

/** Bộ lọc bảng tin trang chủ, giữ trên URL (`?bang-tin=`) để ngăn kéo/thanh bên và trang chủ dùng chung. */
export const FEED_FILTERS = [
  { key: 'danh-cho-ban', label: 'Dành cho bạn' },
  { key: 'da-xac-minh', label: 'Đã xác minh' },
  { key: 'moi-nhat', label: 'Mới nhất' },
] as const;
export type FeedFilterKey = (typeof FEED_FILTERS)[number]['key'];

export function readFeedFilter(value: string | null | undefined): FeedFilterKey {
  return FEED_FILTERS.some((f) => f.key === value) ? (value as FeedFilterKey) : 'danh-cho-ban';
}

/** Đổi Sáng/Tối bằng vòng tròn lan ra từ nút bấm (View Transitions); không hỗ trợ thì đổi ngay. */
export function useThemeReveal() {
  const { toggleTheme } = useFinShieldTheme();
  return (event: React.MouseEvent<HTMLElement>) => {
    haptic(8);
    const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };
    if (!doc.startViewTransition || prefersReducedMotion()) {
      toggleTheme();
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const transition = doc.startViewTransition(() => flushSync(() => toggleTheme()));
    void transition.ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 560, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', pseudoElement: '::view-transition-new(root)' },
      );
    });
  };
}

interface NavPanelProps {
  variant: 'drawer' | 'rail';
  mode: AppMode;
  pathname: string | null;
  onNavigate?: () => void;
  onOpenQr: (event?: React.MouseEvent<HTMLButtonElement>) => void;
}

/**
 * Nội dung ngăn kéo (điện thoại) và thanh bên (máy tính) — kiểu "Bảng feed" của Threads:
 * tiêu đề + nút Đăng · 2 nút vuông Dễ đọc / Sáng-Tối · thẻ danh sách · công tắc chế độ.
 */
export function NavPanel({ variant, mode, pathname, onNavigate, onOpenQr }: NavPanelProps) {
  const feedFilter = readFeedFilter(useSearchParams()?.get('bang-tin'));
  const { theme, config, easyRead, toggleEasyRead } = useFinShieldTheme();
  const revealTheme = useThemeReveal();
  const isUser = mode === 'user';
  const rail = variant === 'rail';
  const tabs = tabsForMode(mode);
  const squareBase =
    'pressable zen-focus flex h-14 flex-col items-center justify-center gap-0.5 rounded-[var(--fs-radius-card)] border text-[0.8125rem] font-semibold';
  const squareIdle =
    'border-[var(--fs-border-subtle)] text-[var(--fs-ink-base)] hover:border-[var(--fs-border-strong)] hover:text-[var(--fs-ink-strong)]';
  const row =
    'pressable zen-focus flex min-h-[52px] items-center justify-between gap-3 px-4 text-[0.9375rem] font-semibold text-[var(--fs-ink-strong)] hover:bg-[var(--fs-neutral-soft)]';

  return (
    <div className="flex h-full flex-col gap-4">
      {rail ? (
        <Link href={isUser ? '/' : '/ops'} onClick={onNavigate} aria-label="FinShield AI, về trang chủ" className="zen-focus inline-flex min-h-[48px] items-center rounded-lg px-2">
          <BrandLogo className="h-[24px] w-auto" />
        </Link>
      ) : (
        <div className="flex items-center justify-between gap-2 px-1">
          <h2 className="fs-heading text-[1.625rem] text-[var(--fs-ink-strong)]">{isUser ? 'Bảng tin' : 'Chuyên viên'}</h2>
          {isUser && (
            <Link href="/?soan-canh-bao=1" onClick={onNavigate} aria-label="Đăng cảnh báo mới" className="pressable zen-focus flex h-11 w-11 items-center justify-center rounded-full border border-[var(--fs-border-strong)] text-[var(--fs-ink-strong)]">
              <Plus className="h-5 w-5" aria-hidden="true" />
            </Link>
          )}
        </div>
      )}

      {rail && (
        <nav aria-label={isUser ? 'Danh mục người dùng' : 'Danh mục chuyên viên'} className="grid gap-1">
          {tabs.map((tab) => {
            const Icon = ICON_MAP[tab.icon];
            const active = isTabActive(pathname, tab);
            const cls = `pressable zen-focus group flex min-h-[48px] items-center gap-3.5 rounded-[var(--fs-radius-control)] px-3 text-[0.9375rem] ${
              active ? 'font-bold text-[var(--fs-ink-strong)]' : 'font-medium text-[var(--fs-ink-muted)] hover:bg-[var(--fs-neutral-soft)] hover:text-[var(--fs-ink-strong)]'
            }`;
            const icon = <Icon className={`h-[22px] w-[22px] shrink-0 transition-transform group-hover:scale-110 ${active ? 'fs-pop' : ''}`} strokeWidth={active ? 2.5 : 2} aria-hidden={true} />;
            return tab.action === 'qr' ? (
              <button key={tab.href} type="button" onClick={onOpenQr} className={cls}>
                {icon}
                <span>{tab.label}</span>
              </button>
            ) : (
              <Link key={tab.href} href={tab.href} aria-current={active ? 'page' : undefined} className={cls}>
                {icon}
                <span>{tab.label}</span>
              </Link>
            );
          })}
          {isUser && (
            <Link href="/?soan-canh-bao=1" className="pressable zen-focus mt-2 flex min-h-[48px] items-center justify-center gap-2 rounded-[var(--fs-radius-control)] bg-[var(--fs-brand)] px-4 text-[0.9375rem] font-bold text-[var(--fs-on-brand)] hover:bg-[var(--fs-brand-hover)]">
              <Plus className="h-5 w-5" aria-hidden="true" />
              Đăng cảnh báo
            </Link>
          )}
        </nav>
      )}

      <div className="grid grid-cols-2 gap-3">
        <button type="button" onClick={() => { haptic(8); toggleEasyRead(); }} aria-pressed={easyRead} className={`${squareBase} ${easyRead ? 'border-transparent bg-[var(--fs-ink-strong)] text-[var(--fs-canvas)] hover:text-[var(--fs-canvas)]' : squareIdle}`}>
          <span className="text-[1.0625rem] font-bold leading-none" aria-hidden="true">Aa</span>
          <span>{easyRead ? 'Đang dễ đọc' : 'Dễ đọc'}</span>
        </button>
        <button type="button" onClick={revealTheme} disabled={!config.allowThemeToggle} aria-label={theme === 'dark' ? 'Chuyển sang nền sáng' : 'Chuyển sang nền tối'} className={`${squareBase} ${squareIdle}`}>
          {theme === 'dark' ? <Sun className="h-5 w-5" aria-hidden="true" /> : <Moon className="h-5 w-5" aria-hidden="true" />}
          <span>{theme === 'dark' ? 'Nền sáng' : 'Nền tối'}</span>
        </button>
      </div>

      {((isUser && (!rail || pathname === '/')) || (!isUser && !rail)) && (
        <div className="overflow-hidden rounded-[var(--fs-radius-card)] border border-[var(--fs-border-subtle)] divide-y divide-[var(--fs-border-pale)]">
          {isUser
            ? FEED_FILTERS.map((f) => {
                const active = pathname === '/' && feedFilter === f.key;
                return (
                  <Link key={f.key} href={f.key === 'danh-cho-ban' ? '/' : `/?bang-tin=${f.key}`} onClick={onNavigate} aria-current={active ? 'true' : undefined} className={row}>
                    <span>{f.label}</span>
                    {active && <Check className="h-[18px] w-[18px] fs-pop" aria-hidden="true" />}
                  </Link>
                );
              })
            : tabs.map((tab) => {
                const Icon = ICON_MAP[tab.icon];
                const active = isTabActive(pathname, tab);
                return (
                  <Link key={tab.href} href={tab.href} onClick={onNavigate} aria-current={active ? 'page' : undefined} className={row}>
                    <span className="flex items-center gap-3"><Icon className="h-[19px] w-[19px]" aria-hidden={true} />{tab.label}</span>
                    {active && <Check className="h-[18px] w-[18px] fs-pop" aria-hidden="true" />}
                  </Link>
                );
              })}
        </div>
      )}

      {!isUser && <SpecialistStatus />}

      <div className="flex items-center"><JudgeTourPopover /></div>

      <div className="mt-auto flex justify-center pb-1">
        <ModeSwitch mode={mode} />
      </div>
    </div>
  );
}
