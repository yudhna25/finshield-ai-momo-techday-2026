'use client';

import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Moon, QrCode, Sun, X } from 'lucide-react';
import { BottomNav } from './BottomNav';
import { JudgeTourPopover } from './JudgeTourPopover';
import { ModeSwitch } from './ModeSwitch';
import { SideRail } from './SideRail';
import { modeForPath, shellHiddenFor } from './nav-config';
import { useFinShieldTheme } from './ThemeProvider';

interface AppShellContextValue {
  openQrScanner: () => void;
  closeQrScanner: () => void;
  qrScannerOpen: boolean;
}

const AppShellContext = createContext<AppShellContextValue | null>(null);

export function useAppShell(): AppShellContextValue {
  const ctx = useContext(AppShellContext);
  if (!ctx) {
    return {
      openQrScanner: () => {},
      closeQrScanner: () => {},
      qrScannerOpen: false,
    };
  }
  return ctx;
}

/** Ô voxel 3×3: dấu hiệu nhận diện FinShield (DESIGN.md). */
const VOXEL_LIT = new Set([1, 3, 4, 7]);

function ShellBrandMark() {
  return (
    <span className="inline-flex select-none items-center gap-2">
      <span className="grid h-[22px] w-[22px] shrink-0 grid-cols-3 grid-rows-3 gap-[2px]" aria-hidden="true">
        {Array.from({ length: 9 }, (_, i) => (
          <span
            key={i}
            className={`rounded-[1px] ${
              VOXEL_LIT.has(i) ? 'bg-[var(--fs-brand)]' : 'bg-[var(--fs-border-strong)]'
            }`}
          />
        ))}
      </span>
      <span className="font-display text-[17px] font-bold tracking-[-0.015em] text-[var(--fs-ink-strong)]">
        FinShield
      </span>
    </span>
  );
}

/**
 * Khung ứng dụng 2 chế độ (ADR-010):
 * - Thanh trên: dấu FinShield + chuyển chế độ Người dùng ↔ Chuyên viên + Dễ đọc + Hướng dẫn + Sáng/Tối.
 * - Di động (< lg): thanh đáy 5 tab cố định với nút Quét QR nổi giữa.
 * - Máy tính (≥ lg): cột điều hướng trái 5 mục; nội dung chính nằm bên phải.
 * - `/guardian/*`: ẩn hoàn toàn khung app, giữ nền sáng tương phản cao cho người thân.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { theme, config, toggleTheme, easyRead, toggleEasyRead, livePolicyCount } = useFinShieldTheme();
  const [qrScannerOpen, setQrScannerOpen] = useState(false);

  const openQrScanner = useCallback(() => setQrScannerOpen(true), []);
  const closeQrScanner = useCallback(() => setQrScannerOpen(false), []);

  const shellValue = useMemo<AppShellContextValue>(
    () => ({ openQrScanner, closeQrScanner, qrScannerOpen }),
    [openQrScanner, closeQrScanner, qrScannerOpen],
  );

  if (shellHiddenFor(pathname)) {
    return <AppShellContext.Provider value={shellValue}>{children}</AppShellContext.Provider>;
  }

  const mode = modeForPath(pathname);

  return (
    <AppShellContext.Provider value={shellValue}>
      <header className="sticky top-0 z-40 border-b border-[var(--fs-border-pale)] bg-[var(--fs-surface)]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-3 py-1.5 sm:px-5 md:min-h-[64px] md:flex-nowrap md:gap-4 md:py-0 lg:px-6">
          <div className="flex w-full items-center justify-between gap-2 md:w-auto md:justify-start md:gap-4">
            <Link
              href={mode === 'specialist' ? '/ops' : '/'}
              className="zen-focus inline-flex min-h-[48px] shrink-0 items-center rounded-lg"
              aria-label="FinShield AI — về trang chủ"
            >
              <ShellBrandMark />
            </Link>
            <ModeSwitch mode={mode} />
          </div>

          <div className="flex w-full items-center justify-between gap-2 border-t border-[var(--fs-border-pale)] pt-1.5 md:ml-auto md:w-auto md:justify-end md:border-t-0 md:pt-0">
            <button
              type="button"
              onClick={toggleEasyRead}
              aria-pressed={easyRead}
              aria-label={easyRead ? 'Tắt chế độ Dễ đọc' : 'Bật chế độ Dễ đọc (chữ lớn, tương phản cao)'}
              className={`pressable zen-focus inline-flex min-h-[48px] items-center gap-1.5 rounded-[var(--fs-radius-control)] border px-3 text-[13.5px] font-semibold md:min-h-[40px] ${
                easyRead
                  ? 'border-[var(--fs-brand)] bg-[var(--fs-brand)] text-[var(--fs-on-brand)]'
                  : 'border-[var(--fs-border-subtle)] bg-[var(--fs-surface)] text-[var(--fs-ink-base)] hover:border-[var(--fs-border-strong)] hover:text-[var(--fs-ink-strong)]'
              }`}
            >
              <span className="font-mono text-[12px]" aria-hidden="true">Aa</span>
              <span className="whitespace-nowrap">Dễ đọc</span>
            </button>

            <JudgeTourPopover />

            {config.allowThemeToggle && (
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'Chuyển sang nền sáng' : 'Chuyển sang nền tối'}
                className="pressable zen-focus inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-[var(--fs-radius-control)] border border-[var(--fs-border-subtle)] bg-[var(--fs-surface)] text-[var(--fs-ink-base)] hover:border-[var(--fs-border-strong)] hover:text-[var(--fs-ink-strong)] md:min-h-[40px] md:min-w-[40px]"
              >
                {theme === 'dark' ? (
                  <Sun className="h-[18px] w-[18px]" aria-hidden="true" />
                ) : (
                  <Moon className="h-[18px] w-[18px]" aria-hidden="true" />
                )}
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="flex min-h-[calc(100dvh-64px)]">
        <SideRail
          mode={mode}
          pathname={pathname}
          onOpenQr={openQrScanner}
          livePolicyCount={livePolicyCount}
        />
        <div className="min-w-0 flex-1 pb-[calc(88px+env(safe-area-inset-bottom))] lg:pb-0">
          {children}
        </div>
      </div>

      <BottomNav mode={mode} pathname={pathname} onOpenQr={openQrScanner} />

      {qrScannerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Quét mã QR"
          className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--fs-overlay)] p-4 sm:items-center"
        >
          <div className="w-full max-w-md rounded-[var(--fs-radius-modal)] border border-[var(--fs-border-strong)] bg-[var(--fs-surface)] p-5 shadow-[var(--fs-shadow-4)]">
            <div className="flex items-center justify-between gap-3">
              <h2 className="fs-heading inline-flex items-center gap-2 text-[20px] text-[var(--fs-ink-strong)]">
                <QrCode className="h-5 w-5 text-[var(--fs-brand-ink)]" aria-hidden="true" />
                Quét mã QR
              </h2>
              <button
                type="button"
                onClick={closeQrScanner}
                aria-label="Đóng quét QR"
                className="pressable zen-focus flex h-12 w-12 items-center justify-center rounded-[var(--fs-radius-control)] border border-[var(--fs-border-subtle)] text-[var(--fs-ink-base)] hover:text-[var(--fs-ink-strong)]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-3 text-[16px] leading-relaxed text-[var(--fs-ink-muted)]">
              Chế độ quét mã QR bằng camera đang được gắn kết. Bạn có thể tải ảnh mã QR trực tiếp tại mục Kiểm tra.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                href="/kiem-tra"
                onClick={closeQrScanner}
                className="pressable zen-focus inline-flex min-h-[48px] flex-1 items-center justify-center rounded-[var(--fs-radius-control)] bg-[var(--fs-brand)] px-4 text-[15px] font-bold text-[var(--fs-on-brand)] hover:bg-[var(--fs-brand-hover)]"
              >
                Mở tab Kiểm tra
              </Link>
              <button
                type="button"
                onClick={closeQrScanner}
                className="pressable zen-focus inline-flex min-h-[48px] items-center justify-center rounded-[var(--fs-radius-control)] border border-[var(--fs-border-strong)] px-4 text-[15px] font-semibold text-[var(--fs-ink-strong)]"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShellContext.Provider>
  );
}
