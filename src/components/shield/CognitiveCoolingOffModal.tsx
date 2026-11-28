'use client';

import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, ShieldAlert } from 'lucide-react';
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

/**
 * Thanh hành động dính đáy màn kết quả (ADR-009): Dừng chuyển là nút chính; Phanh 15 giây CHỈ bật khi người dùng bấm
 * "Tiếp tục chuyển" (ADR-007 §3) và không che bằng chứng; nút Dừng ghi Stop Rate (ADR-008 A3).
 */
export function CoolingOffStatus({
  outcome,
  onOpen,
  onStop,
  onAskGuardian,
  onReportOps,
}: {
  outcome?: CoolingOffOutcome;
  onOpen: () => void;
  onStop?: () => void;
  onAskGuardian?: () => void;
  onReportOps?: () => void;
}) {
  if (outcome === 'stopped') {
    return (
      <div className="mt-8 flex items-start gap-2.5 rounded-[var(--fs-radius-card)] border border-[var(--fs-safe-border)] bg-[var(--fs-surface)] p-4 text-[15px] font-medium text-[var(--fs-ink-strong)]">
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--fs-safe)]" aria-hidden="true" />
        <span>Bạn đã chọn dừng lại. Quyết định sáng suốt: kẻ gian không thể lấy tiền nếu bạn chưa chuyển.</span>
      </div>
    );
  }

  const ghost =
    'pressable zen-focus inline-flex min-h-[52px] items-center justify-center rounded-[var(--fs-radius-control)] border border-[var(--fs-border-strong)] bg-[var(--fs-canvas)] px-4 text-center text-[15px] font-semibold leading-tight text-[var(--fs-ink-strong)] hover:bg-[var(--fs-surface)]';

  return (
    <div
      role="region"
      aria-label="Hành động sau khi xem bằng chứng"
      className="sticky bottom-[calc(76px+env(safe-area-inset-bottom))] z-20 -mx-4 mt-8 bg-[linear-gradient(0deg,var(--fs-canvas)_72%,transparent)] px-4 pb-4 pt-7 sm:-mx-6 sm:px-6 lg:bottom-0 lg:-mx-10 lg:px-10"
    >
      {outcome === 'continued' && (
        <p className="mb-3 text-[14px] leading-snug text-[var(--fs-ink-base)]">
          Bạn đã tự kiểm tra qua Phanh 15 giây. Nếu vẫn chuyển, hãy đối chiếu kỹ tên người nhận trong app ngân hàng trước khi
          xác nhận.
        </p>
      )}
      <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-center">
        {onStop && (
          <button
            type="button"
            onClick={onStop}
            className="pressable zen-focus col-span-2 inline-flex min-h-[56px] items-center justify-center gap-2.5 rounded-[var(--fs-radius-control)] bg-[var(--fs-brand)] px-6 text-[16px] font-bold text-[var(--fs-on-brand)] hover:bg-[var(--fs-brand-hover)] sm:col-span-1"
          >
            <span className="h-2.5 w-2.5 rounded-[2px] bg-[var(--fs-on-brand)]" aria-hidden="true" />
            Dừng chuyển · cúp máy
          </button>
        )}
        {onAskGuardian && (
          <button type="button" onClick={onAskGuardian} className={ghost}>
            Nhờ người thân xem giúp
          </button>
        )}
        {onReportOps && (
          <button type="button" onClick={onReportOps} className={ghost}>
            Báo cáo lừa đảo
          </button>
        )}
        {outcome !== 'continued' && (
          <button
            type="button"
            onClick={onOpen}
            className="pressable zen-focus col-span-2 min-h-[44px] px-3 text-[14.5px] font-medium text-[var(--fs-ink-muted)] underline decoration-[var(--fs-border-strong)] underline-offset-4 hover:text-[var(--fs-ink-strong)] sm:ml-auto"
          >
            Tiếp tục chuyển
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * Phanh nhận thức 15 giây (Monzo / Revolut pattern-break), dạng ngăn kéo phải để bằng chứng vẫn hiện:
 * - Số đếm lớn kiểu đồng hồ đo (JetBrains Mono, tím UV)
 * - 2 câu tự kiểm (Có / Không) — trả lời "Có" hiện cảnh báo thao túng
 * - Dừng chuyển luôn là nút chính; "vẫn muốn chuyển" chỉ mở khi hết giờ.
 */
export function CognitiveCoolingOffModal({ verdict, open, onClose }: CognitiveCoolingOffModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());
  const [answers, setAnswers] = useState<Record<number, 'yes' | 'no'>>({});
  const [first, second] = getCoolingOffQuestions(verdict);

  const left = secondsLeft(startedAt, now);
  const elapsed = COOLING_OFF_SECONDS - left;
  const done = left === 0;
  const canSkip = !done && elapsed >= COOLING_OFF_SKIP_AFTER_SECONDS;

  const hasRedFlagAnswer = answers[0] === 'yes' || answers[1] === 'yes';

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      const t = Date.now();
      setStartedAt(t);
      setNow(t);
      setAnswers({});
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
        e.preventDefault();
        if (done) onClose('continued');
        else if (canSkip) onClose('skipped');
      }}
      className="mx-auto mb-0 mt-auto w-full max-w-lg rounded-t-[20px] border border-[var(--fs-border-strong)] bg-[var(--fs-surface)] p-0 text-[var(--fs-ink-strong)] shadow-[var(--fs-shadow-4)] backdrop:bg-[rgba(5,5,7,0.35)] lg:my-0 lg:ml-auto lg:mr-0 lg:h-dvh lg:max-h-dvh lg:w-[460px] lg:max-w-[460px] lg:rounded-none lg:rounded-l-[20px] lg:border-y-0 lg:border-r-0"
    >
      <div className="flex max-h-[88dvh] flex-col gap-5 overflow-y-auto p-6 sm:p-7 lg:h-full lg:max-h-none">
        <div>
          <h2 id="cooling-off-title" className="fs-heading text-[clamp(22px,2.4vw,26px)] text-[var(--fs-ink-strong)]">
            Hít thở chậm trước khi chuyển tiền
          </h2>
          <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--fs-ink-muted)]">
            Kẻ gian luôn tạo áp lực gấp gáp để bạn không kịp kiểm chứng. Trả lời thật 2 câu dưới đây.
          </p>
        </div>

        <p role="timer" aria-live="off" className="fs-num font-bold leading-[0.9] text-[var(--fs-uv-ink)]">
          <span className="text-[72px] lg:text-[112px]">{left}</span>
          <span className="ml-2 text-[18px] font-medium text-[var(--fs-ink-muted)]">{done ? 'xong' : 'giây'}</span>
        </p>

        <ol className="space-y-2.5">
          {[first, second].map((question, i) => {
            const val = answers[i];
            return (
              <li
                key={i}
                className={`rounded-[var(--fs-radius-control)] border p-4 transition-colors ${
                  val === 'yes'
                    ? 'border-[var(--fs-danger-border)]'
                    : val === 'no'
                      ? 'border-[var(--fs-safe-border)]'
                      : 'border-[var(--fs-border-pale)]'
                } bg-[var(--fs-surface-subtle)]`}
              >
                <p className="text-[15px] font-medium leading-relaxed text-[var(--fs-ink-strong)]">
                  <span className="fs-num mr-2 text-[var(--fs-ink-muted)]">{i + 1}.</span>
                  {question}
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAnswers((prev) => ({ ...prev, [i]: 'yes' }))}
                    aria-pressed={val === 'yes'}
                    className={`pressable zen-focus min-h-[40px] rounded-full px-4 text-[14px] font-semibold ${
                      val === 'yes'
                        ? 'bg-[var(--fs-danger)] text-[var(--fs-on-danger)]'
                        : 'border border-[var(--fs-border-strong)] text-[var(--fs-ink-base)] hover:border-[var(--fs-danger-border)]'
                    }`}
                  >
                    Có, đúng như vậy
                  </button>
                  <button
                    type="button"
                    onClick={() => setAnswers((prev) => ({ ...prev, [i]: 'no' }))}
                    aria-pressed={val === 'no'}
                    className={`pressable zen-focus min-h-[40px] rounded-full px-4 text-[14px] font-semibold ${
                      val === 'no'
                        ? 'bg-[var(--fs-safe)] text-[var(--fs-on-safe)]'
                        : 'border border-[var(--fs-border-strong)] text-[var(--fs-ink-base)] hover:border-[var(--fs-safe-border)]'
                    }`}
                  >
                    Không
                  </button>
                </div>
              </li>
            );
          })}
        </ol>

        {hasRedFlagAnswer && (
          <div
            role="status"
            className="animate-zen-fade-up flex items-start gap-2.5 rounded-[var(--fs-radius-control)] border border-[var(--fs-danger-border)] p-4 text-[14px] leading-relaxed text-[var(--fs-ink-strong)]"
          >
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[var(--fs-danger)]" aria-hidden="true" />
            <span>
              <strong className="text-[var(--fs-danger-ink)]">Dấu hiệu thao túng tâm lý rõ rệt.</strong> Đây là kịch bản lừa
              đảo rất phổ biến. Bạn hoàn toàn có quyền cúp máy ngay và gọi lại cho người thân hoặc tổng đài chính thức bạn tự
              tra.
            </span>
          </div>
        )}

        <div className="mt-auto grid gap-2.5">
          <button
            type="button"
            autoFocus
            onClick={() => onClose('stopped')}
            className="pressable zen-focus inline-flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-[var(--fs-radius-control)] bg-[var(--fs-brand)] px-5 text-[16px] font-bold text-[var(--fs-on-brand)] hover:bg-[var(--fs-brand-hover)]"
          >
            <span className="h-2.5 w-2.5 rounded-[2px] bg-[var(--fs-on-brand)]" aria-hidden="true" />
            Dừng chuyển
          </button>
          <button
            type="button"
            disabled={!done}
            onClick={() => onClose('continued')}
            className="pressable zen-focus min-h-[48px] w-full rounded-[var(--fs-radius-control)] border border-[var(--fs-border-strong)] px-5 text-[14.5px] font-medium text-[var(--fs-ink-base)] hover:bg-[var(--fs-surface-subtle)] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {done ? 'Tôi đã tự kiểm tra kỹ, vẫn muốn chuyển' : `Tôi vẫn muốn chuyển · mở sau ${left} giây`}
          </button>
          {canSkip && (
            <button
              type="button"
              onClick={() => onClose('skipped')}
              className="pressable zen-focus mx-auto min-h-[40px] px-3 text-[13px] font-medium text-[var(--fs-ink-muted)] underline-offset-4 hover:text-[var(--fs-ink-strong)] hover:underline"
            >
              Bỏ qua đếm ngược
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
}
