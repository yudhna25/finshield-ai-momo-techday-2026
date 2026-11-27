'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, Code2, Menu, Moon, Radar, ScanLine, Sun, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { JudgeTourPopover } from './JudgeTourPopover';
import { resolveSurfaceTheme } from './surface-theme';
import { useFinShieldTheme } from './ThemeProvider';

export { resolveSurfaceTheme };

const NAV_ITEMS = [
  { href: '/', label: 'Kiểm tra', icon: ScanLine },
  { href: '/story', label: 'Câu chuyện', icon: BookOpen },
  { href: '/ops', label: 'Vận hành Ops', icon: Radar },
  { href: '/developers', label: 'API đối tác', icon: Code2 },
] as const;

function isActive(pathname: string | null, href: string): boolean {
  if (href === '/') return pathname === '/' || Boolean(pathname?.startsWith('/guardian'));
  return pathname === href || Boolean(pathname?.startsWith(`${href}/`));
}

/**
 * Thanh điều hướng một hàng (60px) ở mọi kích thước:
 * - ≥ lg: link + số luật + Dễ đọc + Tour + đổi theme.
 * - < lg: logo + Tour + nút menu; link và công tắc nằm trong bảng menu (không tràn ngang ở 390px).
 * - /guardian: chỉ logo + Dễ đọc, không điều hướng, không đổi theme.
 */
export function Navbar() {
  const pathname = usePathname();
  const { theme, config, toggleTheme, easyRead, toggleEasyRead, livePolicyCount } = useFinShieldTheme();
  const isGuardian = config.role === 'guardian';
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => setMenuOpen(false), [pathname]);
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const rulesLabel = livePolicyCount !== null ? `${livePolicyCount} luật đang bảo vệ` : 'Lá chắn trực tuyến';

  const easyReadButton = (
    <button
      type="button"
      onClick={toggleEasyRead}
      aria-pressed={easyRead}
      aria-label={easyRead ? 'Tắt chế độ Dễ đọc' : 'Bật chế độ Dễ đọc (chữ lớn, tương phản cao)'}
      className={`pressable zen-focus inline-flex h-9 items-center gap-1.5 rounded-[var(--fs-radius-control)] border px-3 text-[13.5px] font-semibold ${
        easyRead
          ? 'border-[var(--fs-brand)] bg-[var(--fs-brand)] text-[var(--fs-on-brand)]'
          : 'border-[var(--fs-border-subtle)] text-[var(--fs-ink-base)] hover:border-[var(--fs-border-strong)] hover:text-[var(--fs-ink-strong)]'
      }`}
    >
      <span className="font-mono text-[12px]" aria-hidden="true">Aa</span>
      <span className="whitespace-nowrap">Dễ đọc</span>
    </button>
  );

  const themeButton = config.allowThemeToggle ? (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={theme === 'dark' ? 'Chuyển sang bàn soi sáng' : 'Chuyển sang bàn soi tối'}
      className="pressable zen-focus flex h-9 w-9 items-center justify-center rounded-[var(--fs-radius-control)] border border-[var(--fs-border-subtle)] text-[var(--fs-ink-base)] hover:border-[var(--fs-border-strong)] hover:text-[var(--fs-ink-strong)]"
    >
      {theme === 'dark' ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
    </button>
  ) : null;

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--fs-border-pale)] bg-[var(--fs-canvas)]">
      <div className="mx-auto flex h-[60px] max-w-[1440px] items-center gap-3 px-4 sm:px-6 lg:gap-6">
        <Link href="/" className="zen-focus shrink-0 rounded-lg" aria-label="FinShield AI — về trang kiểm tra">
          <BrandLogo compact={isGuardian} />
        </Link>

        {!isGuardian && (
          <nav aria-label="Điều hướng chính" className="hidden items-center gap-1 lg:flex">
            {NAV_ITEMS.map(({ href, label }) => {
              const active = isActive(pathname, href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-label={label}
                  aria-current={active ? 'page' : undefined}
                  className={`zen-focus rounded-[var(--fs-radius-control)] px-3 py-2 text-[15px] font-medium ${
                    active
                      ? 'bg-[var(--fs-surface-elevated)] text-[var(--fs-ink-strong)]'
                      : 'text-[var(--fs-ink-muted)] hover:text-[var(--fs-ink-strong)]'
                  }`}
                >
                  {label}
                </Link>
              );
            })}
          </nav>
        )}

        <div className="ml-auto flex items-center gap-2">
          {isGuardian ? (
            <>
              <span className="hidden text-[14px] font-medium text-[var(--fs-ink-muted)] sm:inline">Trang dành cho người thân</span>
              {easyReadButton}
            </>
          ) : (
            <>
              <span
                className="hidden h-9 items-center gap-2 rounded-full border border-[var(--fs-border-subtle)] px-3 text-[13.5px] font-medium text-[var(--fs-ink-base)] xl:inline-flex"
                aria-live="polite"
              >
                <span className="h-[7px] w-[7px] rounded-full bg-[var(--fs-brand)]" aria-hidden="true" />
                <span className="fs-num whitespace-nowrap">{rulesLabel}</span>
              </span>
              <span className="hidden lg:inline-flex">{easyReadButton}</span>
              <JudgeTourPopover />
              <span className="hidden lg:inline-flex">{themeButton}</span>
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-expanded={menuOpen}
                aria-controls="fs-mobile-menu"
                aria-label={menuOpen ? 'Đóng menu' : 'Mở menu'}
                className="pressable zen-focus flex h-9 w-9 items-center justify-center rounded-[var(--fs-radius-control)] border border-[var(--fs-border-subtle)] text-[var(--fs-ink-base)] lg:hidden"
              >
                {menuOpen ? <X className="h-[18px] w-[18px]" aria-hidden="true" /> : <Menu className="h-[18px] w-[18px]" aria-hidden="true" />}
              </button>
            </>
          )}
        </div>
      </div>

      {!isGuardian && menuOpen && (
        <div id="fs-mobile-menu" className="border-t border-[var(--fs-border-pale)] bg-[var(--fs-canvas)] lg:hidden">
          <nav aria-label="Điều hướng (menu)" className="mx-auto grid max-w-[1440px] gap-1 px-4 py-3 sm:px-6">
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const active = isActive(pathname, href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-label={label}
                  aria-current={active ? 'page' : undefined}
                  className={`zen-focus flex min-h-12 items-center gap-3 rounded-[var(--fs-radius-control)] px-3 text-[17px] font-medium ${
                    active ? 'bg-[var(--fs-surface-elevated)] text-[var(--fs-ink-strong)]' : 'text-[var(--fs-ink-base)]'
                  }`}
                >
                  <Icon className={`h-[18px] w-[18px] ${active ? 'text-[var(--fs-brand)]' : ''}`} aria-hidden="true" />
                  {label}
                </Link>
              );
            })}
            <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-[var(--fs-border-pale)] pt-3">
              <span className="fs-num mr-auto inline-flex items-center gap-2 text-[14px] text-[var(--fs-ink-muted)]">
                <span className="h-[7px] w-[7px] rounded-full bg-[var(--fs-brand)]" aria-hidden="true" />
                {rulesLabel}
              </span>
              {easyReadButton}
              {themeButton}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
