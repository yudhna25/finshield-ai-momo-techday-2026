'use client';

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import {
  ArrowUpRight,
  CheckCircle2,
  Circle,
  Compass,
  RotateCcw,
  X,
} from 'lucide-react';
import { useFinShieldTheme, type JudgeTourStepId } from './ThemeProvider';

interface TourStep {
  id: JudgeTourStepId;
  order: string;
  title: string;
  hint: string;
  href: string;
  ctaLabel: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    id: 'scan_consumer',
    order: '01',
    title: 'Kiểm tra một tin nhắn, ảnh bill hoặc mã QR',
    hint: 'Vào tab Kiểm tra, thả ảnh bill / mã QR, hoặc chọn tình huống mẫu (ví dụ “Bill 8,5 triệu”), thử Phanh 15 giây và nhờ người thân.',
    href: '/kiem-tra',
    ctaLabel: 'Mở tab Kiểm tra',
  },
  {
    id: 'community_feed',
    order: '02',
    title: 'Xem bảng tin cộng đồng chống lừa đảo',
    hint: 'Theo dõi các cảnh báo mới nhất tại Trang chủ, bấm Đồng tình khi gặp tình huống tương tự hoặc mở đường dẫn gửi người thân.',
    href: '/',
    ctaLabel: 'Mở Trang chủ',
  },
  {
    id: 'ops_investigate_approve',
    order: '03',
    title: 'Chuyển sang Chuyên viên để điều tra và duyệt quy tắc',
    hint: 'Chuyển chế độ Chuyên viên → chọn cảnh báo → để 3 trợ lý AI điều tra các tài khoản liên quan → duyệt quy tắc chặn mới.',
    href: '/ops',
    ctaLabel: 'Mở chế độ Chuyên viên',
  },
  {
    id: 'api_v1_test',
    order: '04',
    title: 'Thử kết nối cho doanh nghiệp',
    hint: 'Gửi một yêu cầu thật bằng khoá dùng thử để xem kết quả trả về và giao diện mẫu cho ví / ngân hàng.',
    href: '/developers',
    ctaLabel: 'Mở trang doanh nghiệp',
  },
];

export function JudgeTourPopover() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<React.CSSProperties | null>(null);
  const { completedTourSteps, resetTourProgress } = useFinShieldTheme();

  // Nút nằm trong thanh bên / ngăn kéo (bị cắt, có transform): vẽ hộp ra body, neo theo nút, kẹp trong màn hình.
  useLayoutEffect(() => {
    if (!open) { setPos(null); return; }
    const place = () => {
      const btn = containerRef.current?.getBoundingClientRect();
      if (!btn) return;
      const vw = window.innerWidth, vh = window.innerHeight, m = 12;
      const width = Math.min(390, vw - m * 2);
      const left = Math.min(Math.max(btn.left, m), vw - width - m);
      const below = vh - btn.bottom - m - 10;
      const above = btn.top - m - 10;
      setPos(below >= 360 || below >= above
        ? { left, width, top: btn.bottom + 10, maxHeight: below }
        : { left, width, bottom: vh - btn.top + 10, maxHeight: above });
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => { window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true); };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onClickOutside = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!containerRef.current?.contains(t) && !popRef.current?.contains(t)) {
        setOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, [open]);

  // Nút nằm trong Suspense nên hydrate sau khi ThemeProvider đã đọc tiến độ: hiện 0 như máy chủ tới khi gắn xong, tránh lệch hydration.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const doneCount = mounted ? TOUR_STEPS.filter((step) => completedTourSteps.includes(step.id)).length : 0;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="Hướng dẫn trải nghiệm 3 phút cho Ban Giám khảo"
        className="pressable zen-focus inline-flex min-h-[48px] items-center gap-2 rounded-[var(--fs-radius-control)] border border-[var(--fs-border-subtle)] bg-[var(--fs-surface)] px-3 text-[13.5px] font-medium text-[var(--fs-ink-base)] hover:border-[var(--fs-border-strong)] hover:text-[var(--fs-ink-strong)] lg:min-h-[40px]"
      >
        <Compass className="h-4 w-4 text-[var(--fs-brand-ink)]" aria-hidden="true" />
        <span className="whitespace-nowrap">Hướng dẫn</span>
        <span className="font-mono text-[0.8125rem] font-semibold tabular-nums text-[var(--fs-ink-strong)]">
          {doneCount}/4
        </span>
      </button>

      {open && pos && createPortal(
        <div
          ref={popRef}
          role="dialog"
          aria-label="Checklist trải nghiệm 3 phút vòng lặp khép kín"
          style={pos}
          className="animate-zen-pop fixed z-[80] overflow-y-auto overscroll-contain rounded-[20px] border border-[var(--fs-border-subtle)] bg-[var(--fs-surface)] p-4 shadow-[var(--fs-shadow-4)]"
        >
          <div className="flex items-start justify-between gap-3 border-b border-[var(--fs-border-pale)] pb-3">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[0.8125rem] font-semibold uppercase tracking-[0.06em] text-[var(--fs-brand-ink)]">
                <Compass className="h-3.5 w-3.5 text-[var(--fs-brand)]" aria-hidden="true" />
                Lộ trình thử nghiệm 3 phút
              </p>
              <h3 className="mt-0.5 text-sm font-semibold tracking-[-0.02em] text-[var(--fs-ink-strong)]">
                Người dùng ↔ Chuyên viên ↔ Doanh nghiệp
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Đóng hướng dẫn"
              className="pressable zen-focus flex h-12 w-12 shrink-0 items-center justify-center rounded-lg text-[var(--fs-ink-muted)] hover:bg-[var(--fs-neutral-soft)] hover:text-[var(--fs-ink-strong)] lg:h-8 lg:w-8"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Progress Bar */}
          <div className="mt-3 flex items-center gap-2.5">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--fs-neutral-soft)]">
              <div
                className="h-full rounded-full bg-[var(--fs-safe)] transition-[width] duration-300"
                style={{ width: `${(doneCount / TOUR_STEPS.length) * 100}%` }}
              />
            </div>
            <span className="font-mono text-[0.8125rem] font-semibold tabular-nums text-[var(--fs-ink-muted)]">
              {doneCount}/{TOUR_STEPS.length} bước
            </span>
          </div>

          <ol className="mt-3 space-y-2">
            {TOUR_STEPS.map((step) => {
              const done = completedTourSteps.includes(step.id);
              return (
                <li
                  key={step.id}
                  className={`rounded-xl border p-2.5 transition-colors ${
                    done
                      ? 'border-[var(--fs-safe-border)] bg-[var(--fs-safe-soft)]'
                      : 'border-[var(--fs-border-pale)] bg-[var(--fs-surface)]'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    {done ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--fs-safe)]" aria-hidden="true" />
                    ) : (
                      <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--fs-ink-subtle)]" aria-hidden="true" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[var(--fs-ink-strong)]">
                          <span className="mr-1 font-mono text-[0.8125rem] text-[var(--fs-ink-muted)]">{step.order}</span>
                          {step.title}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[0.8125rem] leading-relaxed text-[var(--fs-ink-muted)]">
                        {step.hint}
                      </p>
                      <div className="mt-1.5">
                        <Link
                          href={step.href}
                          onClick={() => setOpen(false)}
                          className="inline-flex items-center gap-1 text-[0.8125rem] font-semibold text-[var(--fs-brand-ink)] hover:underline"
                        >
                          {step.ctaLabel}
                          <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>

          <div className="mt-3 flex items-center justify-between border-t border-[var(--fs-border-pale)] pt-2.5 text-[0.8125rem] text-[var(--fs-ink-muted)]">
            <span>Tự động đánh dấu khi bạn thao tác</span>
            {doneCount > 0 && (
              <button
                type="button"
                onClick={resetTourProgress}
                className="pressable inline-flex items-center gap-1 font-medium text-[var(--fs-ink-base)] hover:text-[var(--fs-ink-strong)]"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Đặt lại
              </button>
            )}
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
