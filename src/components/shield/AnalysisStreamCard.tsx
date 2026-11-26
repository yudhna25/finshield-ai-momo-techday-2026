'use client';

import React from 'react';
import { CircleCheck, LoaderCircle, RotateCcw, TriangleAlert } from 'lucide-react';
import type { AnalyzeStreamEvent } from '@/shared/types';

export { parseSseChunk } from './sse';

type StageEvent = Extract<AnalyzeStreamEvent, { type: 'stage' }>;

const STAGE_ORDER: { stage: StageEvent['stage']; label: string }[] = [
  { stage: 'LAYER1', label: 'Bộ lọc nhanh (VietQR, link, dấu hiệu tâm lý)' },
  { stage: 'THREAT_KB', label: 'Đối chiếu kho thủ đoạn lừa đảo VN' },
  { stage: 'VISION_AI', label: 'AI phân tích ngữ cảnh & hình ảnh' },
  { stage: 'POLICY_CHECK', label: 'Đối chiếu luật phòng vệ đang hiệu lực' },
];

interface AnalysisStreamCardProps {
  status: 'running' | 'done' | 'error';
  stages: StageEvent[];
  error?: string | null;
  onRetry?: () => void;
}

function formatMs(ms: number) {
  return ms >= 1000 ? `${(ms / 1000).toFixed(1)} giây` : `${ms} ms`;
}

export function AnalysisStreamCard({ status, stages, error, onRetry }: AnalysisStreamCardProps) {
  const received = new Map<StageEvent['stage'], StageEvent>(stages.map((s) => [s.stage, s] as const));
  // Khi đã xong mà chỉ có LAYER1 -> đường nhanh, không cần hiện các tầng AI chưa chạy.
  const rows =
    status === 'done' ? STAGE_ORDER.filter((row) => received.has(row.stage)) : STAGE_ORDER;
  const firstPending = STAGE_ORDER.findIndex((row) => !received.has(row.stage));

  return (
    <section
      aria-live="polite"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
    >
      <h2 className="text-sm font-semibold text-slate-800">Tiến trình kiểm tra</h2>
      <ol className="mt-3 space-y-2">
        {rows.map((row, index) => {
          const done = received.get(row.stage);
          const active = status === 'running' && !done && index === firstPending;
          return (
            <li key={row.stage} className="flex items-center gap-3 text-sm">
              {done ? (
                <CircleCheck className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              ) : active ? (
                <LoaderCircle className="h-4 w-4 shrink-0 animate-spin text-slate-500" aria-hidden="true" />
              ) : (
                <span className="h-4 w-4 shrink-0 rounded-full border border-slate-300" aria-hidden="true" />
              )}
              <span className={done || active ? 'text-slate-800' : 'text-slate-400'}>
                {done?.label ?? row.label}
              </span>
              {done && (
                <span className="ml-auto shrink-0 whitespace-nowrap font-mono text-xs text-slate-500">{formatMs(done.ms)}</span>
              )}
            </li>
          );
        })}
      </ol>

      {status === 'error' && (
        <div className="mt-4 flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 sm:flex-row sm:items-center">
          <TriangleAlert className="h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
          <p className="text-sm text-amber-900">{error ?? 'Có lỗi xảy ra.'}</p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-slate-800 ring-1 ring-slate-200 hover:bg-slate-50 sm:ml-auto"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" /> Thử lại
            </button>
          )}
        </div>
      )}
    </section>
  );
}
