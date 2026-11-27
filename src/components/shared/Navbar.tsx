'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Code2, Moon, Radar, ShieldCheck, Sun } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { JudgeTourPopover } from './JudgeTourPopover';
import { resolveSurfaceTheme } from './surface-theme';
import { useFinShieldTheme } from './ThemeProvider';

export { resolveSurfaceTheme };

const NAV_ITEMS = [
  { href: '/', label: 'Kiểm tra An toàn', icon: ShieldCheck },
  { href: '/ops', label: 'Vận hành Ops', icon: Radar },
  { href: '/developers', label: 'API Mở', icon: Code2 },
] as const;

export function Navbar() {
  const pathname = usePathname();
  const { theme, config, toggleTheme, easyRead, toggleEasyRead, livePolicyCount } = useFinShieldTheme();
  const isGuardian = config.role === 'guardian';

  return (
    <header className="zen-glass sticky top-0 z-40 border-b border-[var(--fs-border-pale)]">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-3 gap-y-2 px-3 py-2.5 sm:px-6 lg:h-[62px] lg:flex-nowrap lg:gap-4 lg:py-0">
        {/* Left: Architectural Shield-Pulse Brand Mark */}
        <Link href="/" className="zen-focus shrink-0 rounded-xl">
          <BrandLogo compact={isGuardian} />
        </Link>

        {/* Center: ZEN Segmented Navigation Pill (hidden on /guardian/* to keep elderly UX distraction-free) */}
        {!isGuardian && (
          <nav
            aria-label="Điều hướng chính"
            className="order-3 flex w-full flex-wrap items-center gap-1 rounded-2xl border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] p-1 lg:order-2 lg:w-auto lg:flex-nowrap lg:rounded-[var(--fs-radius-control)]"
          >
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const active =
                href === '/'
                  ? pathname === '/' || pathname?.startsWith('/guardian')
                  : pathname === href || pathname?.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-label={label}
                  aria-current={active ? 'page' : undefined}
                  className={`pressable zen-focus inline-flex flex-1 items-center justify-center gap-1.5 rounded-[var(--fs-radius-control)] px-2.5 py-1.5 text-[11.5px] font-medium tracking-[-0.01em] sm:text-[13px] lg:flex-initial lg:px-3 xl:px-3.5 ${
                    active
                      ? 'bg-[var(--fs-neutral-solid)] text-[var(--fs-on-neutral)] shadow-[var(--fs-shadow-1)]'
                      : 'text-[var(--fs-ink-muted)] hover:bg-[var(--fs-neutral-soft)] hover:text-[var(--fs-ink-strong)]'
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-[var(--fs-brand)]' : ''}`}
                    aria-hidden="true"
                  />
                  <span className="whitespace-nowrap">{label}</span>
                </Link>
              );
            })}
          </nav>
        )}

        {/* Right: Live Shield Telemetry + Easy-Read Mode + 3-Min Judge Popover + ZEN Light/Dark Toggle */}
        <div className="order-2 flex shrink-0 items-center gap-1.5 sm:gap-2 lg:order-3">
          <div
            className="hidden items-center gap-2 rounded-full border border-[var(--fs-safe-border)] bg-[var(--fs-safe-soft)] px-3 py-1 text-[11.5px] font-medium text-[var(--fs-safe-ink)] md:inline-flex lg:hidden xl:inline-flex"
            aria-live="polite"
          >
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--fs-safe)] opacity-55 motion-reduce:hidden" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--fs-safe)]" />
            </span>
            <span className="whitespace-nowrap tabular-nums">
              {livePolicyCount !== null ? `${livePolicyCount} luật đang bảo vệ` : 'Lá chắn trực tuyến'}
            </span>
          </div>

          <button
            type="button"
            onClick={toggleEasyRead}
            aria-pressed={easyRead}
            aria-label={easyRead ? 'Tắt chế độ Dễ đọc' : 'Bật chế độ Dễ đọc (chữ lớn, tương phản cao)'}
            title="Chế độ Dễ đọc — Chữ lớn & tương phản cao cho người lớn tuổi"
            className={`pressable zen-focus inline-flex h-9 items-center gap-1 rounded-[var(--fs-radius-control)] border px-2.5 text-[12px] font-semibold transition-colors ${
              easyRead
                ? 'border-[var(--fs-brand-border)] bg-[var(--fs-brand)] text-[var(--fs-on-brand)] shadow-[var(--fs-shadow-1)]'
                : 'border-[var(--fs-border-pale)] bg-[var(--fs-surface)] text-[var(--fs-ink-base)] hover:border-[var(--fs-border-subtle)] hover:text-[var(--fs-ink-strong)]'
            }`}
          >
            <span className="font-mono text-[11px] font-semibold tracking-tight" aria-hidden="true">
              Aa
            </span>
            <span className="whitespace-nowrap">Dễ đọc</span>
          </button>

          {!isGuardian && <JudgeTourPopover />}

          {config.allowThemeToggle && (
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
              title={theme === 'dark' ? 'Giao diện sáng (ZEN Light)' : 'Giao diện tối (ZEN Carbon Dark)'}
              className="pressable zen-focus flex h-9 w-9 items-center justify-center rounded-[var(--fs-radius-control)] border border-[var(--fs-border-pale)] bg-[var(--fs-surface)] text-[var(--fs-ink-base)] hover:border-[var(--fs-border-subtle)] hover:text-[var(--fs-ink-strong)]"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
