'use client';

import React from 'react';
import {
  CheckCircle2,
  LoaderCircle,
  RotateCcw,
  Shield,
  Sparkles,
  TriangleAlert,
} from 'lucide-react';
import type { AnalyzeStreamEvent, RiskVerdict } from '@/shared/types';
import { POLICY_FAST_BLOCK_LABEL, isPolicyFastBlocked } from './verdict-display';

export { parseSseChunk } from './sse';

type StageEvent = Extract<AnalyzeStreamEvent, { type: 'stage' }>;

const STAGE_ORDER: { stage: StageEvent['stage']; label: string; sub: string }[] = [
  {
    stage: 'LAYER1',
    label: 'Bước 1 · Kiểm tra nhanh',
    sub: 'Đọc mã QR, đường link, file đính kèm và những câu dọa dẫm, thúc giục',
  },
  {
    stage: 'THREAT_KB',
    label: 'Bước 2 · So với các vụ lừa đã biết',
    sub: 'So với các mẫu lừa đảo đã được báo cáo ở Việt Nam',
  },
  {
    stage: 'VISION_AI',
    label: 'Bước 3 · AI đọc ảnh và tin nhắn',
    sub: 'Đọc ảnh bill, ảnh đoạn chat và hoàn cảnh cuộc gọi',
  },
  {
    stage: 'POLICY_CHECK',
    label: 'Bước 4 · Quy tắc chặn của chuyên gia',
    sub: 'Áp các quy tắc chặn mới nhất do chuyên gia duyệt',
  },
];

interface AnalysisStreamCardProps {
  status: 'running' | 'done' | 'error';
  stages: StageEvent[];
  verdict?: RiskVerdict | null;
  error?: string | null;
  onRetry?: () => void;
}

function formatMs(ms: number) {
  // Stage durations are fractional since per-layer timing (T-030); never print float noise like 334.45000000000005.
  return ms >= 1000 ? `${(ms / 1000).toFixed(1)}s` : `${Math.round(ms)} ms`;
}

/**
 * ZEN Kaiz `AIThinkingSteps` — connected vertical timeline showing live 4-layer progress & real latency.
 */
export function AnalysisStreamCard({ status, stages, verdict, error, onRetry }: AnalysisStreamCardProps) {
  const received = new Map<StageEvent['stage'], StageEvent>(stages.map((s) => [s.stage, s] as const));
  const rows = status === 'done' ? STAGE_ORDER.filter((row) => received.has(row.stage)) : STAGE_ORDER;
  const firstPending = STAGE_ORDER.findIndex((row) => !received.has(row.stage));
  const totalMs = stages.reduce((acc, s) => acc + (s.ms ?? 0), 0);
  const policyFastBlocked = status === 'done' && isPolicyFastBlocked(verdict);

  return (
    <section aria-live="polite" className="zen-card animate-zen-fade-up p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[var(--fs-brand-soft)] text-[var(--fs-brand)]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <h2 className="text-[13px] font-semibold tracking-[-0.015em] text-[var(--fs-ink-strong)]">
            {status === 'running' ? 'Đang kiểm tra qua 4 bước' : 'Các bước đã kiểm tra'}
          </h2>
        </div>

        {policyFastBlocked ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--fs-safe-border)] bg-[var(--fs-safe-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--fs-safe-ink)]">
            <Shield className="h-3 w-3 shrink-0 text-[var(--fs-safe)]" aria-hidden="true" />
            {POLICY_FAST_BLOCK_LABEL}
          </span>
        ) : (
          stages.length > 0 && (
            <span className="rounded-full bg-[var(--fs-surface-subtle)] px-2.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-[var(--fs-ink-muted)]">
              {rows.length} bước · {formatMs(totalMs)}
            </span>
          )
        )}
      </div>

      <ol className="mt-3.5 space-y-2.5">
        {rows.map((row, index) => {
          const done = received.get(row.stage);
          const active = status === 'running' && !done && index === firstPending;
          const isLast = index === rows.length - 1;

          return (
            <li key={row.stage} className="relative flex items-start gap-3">
              {!isLast && (
                <span
                  aria-hidden="true"
                  className={`absolute left-[9px] top-5 h-[calc(100%+4px)] w-px transition-colors ${
                    done ? 'bg-[var(--fs-safe-border)]' : 'bg-[var(--fs-border-pale)]'
                  }`}
                />
              )}

              <span className="relative z-10 mt-0.5 flex h-[19px] w-[19px] shrink-0 items-center justify-center rounded-full bg-[var(--fs-surface)]">
                {done ? (
                  <CheckCircle2 className="h-[18px] w-[18px] text-[var(--fs-safe)]" aria-hidden="true" />
                ) : active ? (
                  <LoaderCircle className="h-[18px] w-[18px] animate-spin text-[var(--fs-brand)]" aria-hidden="true" />
                ) : (
                  <span className="h-2.5 w-2.5 rounded-full border border-[var(--fs-border-subtle)] bg-[var(--fs-surface-subtle)]" />
                )}
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p
                    className={`text-[13px] font-medium leading-snug ${
                      done || active ? 'text-[var(--fs-ink-strong)]' : 'text-[var(--fs-ink-subtle)]'
                    }`}
                  >
                    {done?.label ?? row.label}
                  </p>
                  {done && (
                    <span className="shrink-0 whitespace-nowrap font-mono text-[11px] font-medium tabular-nums text-[var(--fs-ink-muted)]">
                      {formatMs(done.ms)}
                    </span>
                  )}
                </div>
                {active && (
                  <p className="mt-0.5 text-[11.5px] text-[var(--fs-ink-muted)]">{row.sub}</p>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      {status === 'error' && (
        <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-[var(--fs-warn-border)] bg-[var(--fs-warn-soft)] p-3.5 sm:flex-row sm:items-center">
          <TriangleAlert className="h-5 w-5 shrink-0 text-[var(--fs-warn)]" aria-hidden="true" />
          <p className="text-[13px] text-[var(--fs-warn-ink)]">{error ?? 'Có lỗi xảy ra khi phân tích.'}</p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="pressable zen-focus inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-[var(--fs-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--fs-ink-strong)] ring-1 ring-[var(--fs-border-subtle)] sm:ml-auto"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Thử lại
            </button>
          )}
        </div>
      )}
    </section>
  );
}
