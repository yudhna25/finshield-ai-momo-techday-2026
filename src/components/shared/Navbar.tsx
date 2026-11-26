'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ShieldCheck, Radar, Code2 } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { resolveSurfaceTheme } from './surface-theme';

export { resolveSurfaceTheme };

const NAV_ITEMS = [
  { href: '/', label: 'Kiểm tra An toàn', icon: ShieldCheck },
  { href: '/ops', label: 'Cổng Vận hành Ops', icon: Radar },
  { href: '/developers', label: 'API Mở', icon: Code2 },
] as const;

export function Navbar() {
  const pathname = usePathname();
  const isDark = resolveSurfaceTheme(pathname) === 'dark';

  return (
    <header
      className={`sticky top-0 z-40 border-b backdrop-blur-md transition-colors ${
        isDark
          ? 'border-slate-800/80 bg-[#090D16]/90 text-slate-100'
          : 'border-slate-200/80 bg-white/90 text-slate-900'
      }`}
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-3 gap-y-1.5 px-3 py-2 sm:h-15 sm:flex-nowrap sm:gap-4 sm:px-6 sm:py-0">
        <Link href="/" className="shrink-0 focus:outline-none">
          <BrandLogo dark={isDark} />
        </Link>

        <nav
          aria-label="Điều hướng chính"
          className="flex w-full flex-wrap items-center gap-1 sm:w-auto sm:flex-nowrap sm:gap-2"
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
                className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-colors sm:px-3 sm:text-sm ${
                  active
                    ? isDark
                      ? 'bg-slate-800 text-white ring-1 ring-slate-700'
                      : 'bg-slate-900 text-white'
                    : isDark
                      ? 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" aria-hidden="true" />
                <span className="whitespace-nowrap">{label}</span>
              </Link>
            );
          })}
        </nav>

        <div
          className={`hidden items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium md:inline-flex ${
            isDark
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              : 'border-emerald-200 bg-emerald-50 text-emerald-700'
          }`}
        >
          <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
          Lá chắn Trực tuyến
        </div>
      </div>
    </header>
  );
}
