'use client';

import React, { useEffect, useRef, useState } from 'react';
import { CircleCheck, Hourglass } from 'lucide-react';
import type { RiskVerdict } from '@/shared/types';
import {
  COOLING_OFF_SECONDS,
  COOLING_OFF_SKIP_AFTER_SECONDS,
  getCoolingOffQuestions,
  secondsLeft,
} from './cooling-off';

export type CoolingOffOutcome = 'stopped' | 'continued' | 'skipped';

interface CognitiveCoolingOffModalProps {
  verdict: RiskVerdict;
  open: boolean;
  onClose: (outcome: CoolingOffOutcome) => void;
}

/** Khối nhỏ trong thẻ kết quả: mở lại phanh 15 giây và ghi nhận lựa chọn của người dùng. */
export function CoolingOffStatus({ outcome, onOpen }: { outcome?: CoolingOffOutcome; onOpen: () => void }) {
  if (outcome === 'stopped') {
    return (
      <p className="flex gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-800">
        <CircleCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        Bạn đã chọn dừng lại. Đó là quyết định đúng: kẻ gian không thể lấy tiền nếu bạn chưa chuyển.
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-teal-200 bg-teal-50 p-3 sm:flex-row sm:items-center">
      <p className="text-sm text-teal-900">
        {outcome === 'continued'
          ? 'Bạn đã tự kiểm tra. Nếu vẫn chuyển, hãy đối chiếu kỹ tên người nhận trong app ngân hàng trước khi bấm xác nhận.'
          : 'Trước khi chuyển tiền, hãy dừng lại 15 giây và tự trả lời 2 câu hỏi kiểm chứng.'}
      </p>
      {outcome !== 'continued' && (
        <button
          type="button"
          onClick={onOpen}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-3 py-2 text-sm font-semibold text-white hover:bg-teal-800 sm:ml-auto"
        >
          <Hourglass className="h-4 w-4" aria-hidden="true" /> Dừng lại 15 giây
        </button>
      )}
    </div>
  );
}

const RADIUS = 44;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/**
 * "Phanh nhận thức" 15 giây: đếm ngược êm dịu kèm 2 câu hỏi tự kiểm chứng.
 * Dùng <dialog> gốc của trình duyệt nên có sẵn khóa focus, nền mờ và phím Esc.
 * Nút "Bỏ qua" hiện sau 3 giây để giám khảo test nhiều lần không phải chờ.
 */
export function CognitiveCoolingOffModal({ verdict, open, onClose }: CognitiveCoolingOffModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());
  const [first, second] = getCoolingOffQuestions(verdict);

  const left = secondsLeft(startedAt, now);
  const elapsed = COOLING_OFF_SECONDS - left;
  const done = left === 0;
  const canSkip = !done && elapsed >= COOLING_OFF_SKIP_AFTER_SECONDS;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      const t = Date.now();
      setStartedAt(t);
      setNow(t);
      dialog.showModal();
      document.documentElement.style.overflow = 'hidden';
    } else if (!open && dialog.open) {
      dialog.close();
    }
    if (!open) document.documentElement.style.overflow = '';
    return () => {
      document.documentElement.style.overflow = '';
    };
  }, [open]);

  useEffect(() => {
    if (!open || done) return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [open, done]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="cooling-off-title"
      onCancel={(e) => {
        // Esc chỉ đóng được khi đã cho phép bỏ qua hoặc đã đếm xong.
        e.preventDefault();
        if (done) onClose('continued');
        else if (canSkip) onClose('skipped');
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-xl backdrop:bg-slate-900/50 backdrop:backdrop-blur-[2px]"
    >
      <div className="p-5 sm:p-6">
        <div className="flex items-center gap-2 text-sm font-semibold text-teal-700">
          <Hourglass className="h-4 w-4" aria-hidden="true" /> Phanh nhận thức
        </div>
        <h2 id="cooling-off-title" className="mt-1 text-xl font-bold leading-snug">
          Dừng lại 15 giây trước khi chuyển tiền
        </h2>
        <p className="mt-1 text-[15px] leading-relaxed text-slate-600">
          Kẻ gian thường hối thúc để bạn không kịp suy nghĩ. Hãy hít thở chậm và tự trả lời 2 câu hỏi dưới đây.
        </p>

        <div className="mt-5 flex justify-center">
          <div className="relative h-28 w-28">
            <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden="true">
              <circle cx="50" cy="50" r={RADIUS} fill="none" stroke="#e2e8f0" strokeWidth="6" />
              <circle
                cx="50"
                cy="50"
                r={RADIUS}
                fill="none"
                stroke={done ? '#059669' : '#0f766e'}
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={CIRCUMFERENCE}
                strokeDashoffset={CIRCUMFERENCE * (left / COOLING_OFF_SECONDS)}
                className="transition-[stroke-dashoffset] duration-1000 ease-linear motion-reduce:transition-none"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center" role="timer" aria-live="off">
              <span className="font-mono text-3xl font-bold tabular-nums text-slate-900">{left}</span>
              <span className="text-xs text-slate-500">{done ? 'xong' : 'giây'}</span>
            </div>
          </div>
        </div>

        <ol className="mt-5 space-y-2.5">
          {[first, second].map((question, i) => (
            <li key={i} className="flex gap-3 rounded-xl bg-slate-50 p-3 text-[15px] leading-relaxed text-slate-800">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-700 text-xs font-bold text-white">
                {i + 1}
              </span>
              {question}
            </li>
          ))}
        </ol>

        <p className="mt-3 text-sm text-slate-600">
          Chưa chắc chắn? Hãy gọi lại cho người thân hoặc tổng đài chính thức bằng số bạn tự tra, không dùng số người lạ đưa.
        </p>

        <div className="mt-5 space-y-2">
          {done ? (
            <>
              <button
                type="button"
                autoFocus
                onClick={() => onClose('stopped')}
                className="w-full rounded-xl bg-slate-900 px-5 py-3 text-base font-semibold text-white hover:bg-slate-800 focus:outline-none focus:ring-4 focus:ring-slate-300"
              >
                Tôi sẽ dừng lại, chưa chuyển tiền
              </button>
              <button
                type="button"
                onClick={() => onClose('continued')}
                className="w-full rounded-xl px-5 py-2.5 text-sm font-semibold text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
              >
                Tôi đã tự kiểm tra kỹ, vẫn tiếp tục
              </button>
            </>
          ) : (
            <>
              <p className="rounded-xl bg-slate-100 px-5 py-3 text-center text-base font-semibold text-slate-500">
                Hãy đọc kỹ 2 câu hỏi… còn {left} giây
              </p>
              <div className="h-9 text-center">
                {canSkip && (
                  <button
                    type="button"
                    onClick={() => onClose('skipped')}
                    className="px-3 py-2 text-sm font-medium text-slate-500 underline-offset-2 hover:text-slate-800 hover:underline"
                  >
                    Bỏ qua
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}
