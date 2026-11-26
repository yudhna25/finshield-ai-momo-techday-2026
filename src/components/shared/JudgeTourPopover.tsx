'use client';

import React, { useEffect, useRef, useState } from 'react';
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
    title: 'Quét lừa đảo thật hoặc 1 trong 4 mẫu VN',
    hint: 'Thả ảnh bill/chat/QR thật hoặc chọn mẫu "Bill 8,5tr" / "Shipper 4tr" tại trang chủ.',
    href: '/',
    ctaLabel: 'Mở /',
  },
  {
    id: 'guardian_or_brake',
    order: '02',
    title: 'Trải nghiệm Phanh 15s & Người thân Đồng duyệt',
    hint: 'Tương tác 2 câu hỏi tỉnh táo, mở Link Người thân ở tab mới và bấm "DỪNG giao dịch" Realtime.',
    href: '/',
    ctaLabel: 'Tại /',
  },
  {
    id: 'ops_investigate_approve',
    order: '03',
    title: 'Chạy 3 AI Agents & Duyệt Luật HITL trên /ops',
    hint: 'Chọn cảnh báo vừa đẩy về -> bấm "Điều tra 3 AI Agents" -> xem Đồ thị Mule -> Duyệt luật phát về /.',
    href: '/ops',
    ctaLabel: 'Mở /ops',
  },
  {
    id: 'api_v1_test',
    order: '04',
    title: 'Gọi thật Public Shield API v1 tại /developers',
    hint: 'Gửi request thật với Sandbox Key để xem JSON phản hồi, độ trễ ms & Xem trước UI Đối tác.',
    href: '/developers',
    ctaLabel: 'Mở /developers',
  },
];

export function JudgeTourPopover() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { completedTourSteps, resetTourProgress } = useFinShieldTheme();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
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

  const doneCount = completedTourSteps.length;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="Hướng dẫn trải nghiệm 3 phút cho Ban Giám khảo"
        className="pressable zen-focus inline-flex h-9 items-center gap-1.5 rounded-[var(--fs-radius-control)] border border-[var(--fs-border-pale)] bg-[var(--fs-surface)] px-3 text-xs font-medium text-[var(--fs-ink-base)] hover:border-[var(--fs-border-subtle)] hover:text-[var(--fs-ink-strong)]"
      >
        <Compass className="h-3.5 w-3.5 text-[var(--fs-brand)]" aria-hidden="true" />
        <span className="hidden whitespace-nowrap lg:inline">Trải nghiệm 3p</span>
        <span className="rounded-full bg-[var(--fs-neutral-soft)] px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-[var(--fs-ink-strong)]">
          {doneCount}/4
        </span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Checklist trải nghiệm 3 phút vòng lặp khép kín"
          className="animate-zen-pop absolute right-0 top-[calc(100%+10px)] z-50 w-[min(92vw,390px)] rounded-[20px] border border-[var(--fs-border-subtle)] bg-[var(--fs-surface)] p-4 shadow-[var(--fs-shadow-4)]"
        >
          <div className="flex items-start justify-between gap-3 border-b border-[var(--fs-border-pale)] pb-3">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--fs-brand-ink)]">
                <Compass className="h-3.5 w-3.5 text-[var(--fs-brand)]" aria-hidden="true" />
                Lộ trình thử nghiệm 3 phút
              </p>
              <h3 className="mt-0.5 text-sm font-semibold tracking-[-0.02em] text-[var(--fs-ink-strong)]">
                Vòng lặp Khép kín Consumer ↔ Ops ↔ API
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Đóng hướng dẫn"
              className="pressable zen-focus flex h-7 w-7 items-center justify-center rounded-lg text-[var(--fs-ink-muted)] hover:bg-[var(--fs-neutral-soft)] hover:text-[var(--fs-ink-strong)]"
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
            <span className="font-mono text-[11px] font-semibold tabular-nums text-[var(--fs-ink-muted)]">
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
                          <span className="mr-1 font-mono text-[10px] text-[var(--fs-ink-muted)]">{step.order}</span>
                          {step.title}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11.5px] leading-relaxed text-[var(--fs-ink-muted)]">
                        {step.hint}
                      </p>
                      <div className="mt-1.5">
                        <Link
                          href={step.href}
                          onClick={() => setOpen(false)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--fs-brand-ink)] hover:underline"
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

          <div className="mt-3 flex items-center justify-between border-t border-[var(--fs-border-pale)] pt-2.5 text-[11px] text-[var(--fs-ink-muted)]">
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
        </div>
      )}
    </div>
  );
}
