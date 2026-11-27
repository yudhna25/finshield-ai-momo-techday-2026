'use client';

import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Hourglass, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { RiskVerdict } from '@/shared/types';
import {
  COOLING_OFF_SECONDS,
  COOLING_OFF_SKIP_AFTER_SECONDS,
  getCoolingOffQuestions,
  isRedFlagAnswer,
  isVerificationQuestion,
  secondsLeft,
} from './cooling-off';

export type CoolingOffOutcome = 'stopped' | 'continued' | 'skipped';

interface CognitiveCoolingOffModalProps {
  verdict: RiskVerdict;
  open: boolean;
  onClose: (outcome: CoolingOffOutcome) => void;
  /**
   * true khi kết quả đến từ "Thử nhanh dữ liệu mẫu": cho tua nhanh sau 3 giây để giám khảo test nhiều lần.
   * Với nội dung người dùng tự nhập thì KHÔNG có nút tua: kẻ gian đang hướng dẫn từng chạm sẽ bảo bấm ngay.
   */
  fastForward?: boolean;
}

/** Khối trong thẻ kết quả: chỉ bật Phanh 15 giây khi người dùng bấm "Tiếp tục chuyển" (ADR-007 §3), kèm nút Dừng ngay cho Stop Rate (ADR-008 A3). */
export function CoolingOffStatus({
  outcome,
  onOpen,
  onStop,
}: {
  outcome?: CoolingOffOutcome;
  onOpen: () => void;
  onStop?: () => void;
}) {
  if (outcome === 'stopped') {
    return (
      <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--fs-safe-border)] bg-[var(--fs-safe-soft)] p-3.5 text-[13.5px] font-medium text-[var(--fs-safe-ink)]">
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--fs-safe)]" aria-hidden="true" />
        <span>Bạn đã chọn dừng lại. Quyết định sáng suốt: kẻ gian không thể lấy tiền nếu bạn chưa chuyển.</span>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-[var(--fs-info-border)] bg-[var(--fs-info-soft)] p-3.5">
      <div className="min-w-0 flex-1 text-[13.5px] leading-snug text-[var(--fs-info-ink)]">
        {outcome === 'continued'
          ? 'Bạn đã tự kiểm tra qua Phanh 15 giây. Nếu vẫn chuyển, hãy đối chiếu kỹ tên người nhận trong app ngân hàng trước khi xác nhận.'
          : 'Nếu bạn vẫn định chuyển tiền sau khi xem bằng chứng, Phanh nhận thức 15 giây sẽ bật khi bạn bấm Tiếp tục chuyển.'}
      </div>
      {outcome !== 'continued' && (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          {onStop && (
            <button
              type="button"
              onClick={onStop}
              className="pressable zen-focus inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-[var(--fs-radius-control)] bg-[var(--fs-neutral-solid)] px-4 py-2 text-[13.5px] font-semibold text-[var(--fs-on-neutral)] shadow-[var(--fs-shadow-1)] hover:bg-[var(--fs-neutral-hover)]"
            >
              <ShieldCheck className="h-4 w-4 text-[var(--fs-safe)]" aria-hidden="true" />
              Dừng lại, không chuyển
            </button>
          )}
          <button
            type="button"
            onClick={onOpen}
            className="pressable zen-focus inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-[var(--fs-radius-control)] border border-[var(--fs-border-subtle)] bg-[var(--fs-surface)] px-4 py-2 text-[13px] font-semibold text-[var(--fs-ink-strong)] hover:border-[var(--fs-border-strong)] hover:bg-[var(--fs-surface-subtle)]"
          >
            <Hourglass className="h-4 w-4 text-[var(--fs-info)]" aria-hidden="true" />
            Tiếp tục chuyển
          </button>
        </div>
      )}
    </div>
  );
}

const RADIUS = 42;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** Bằng chứng nặng nhất, để màn hình phanh không "trống trơn" khiến người dùng tưởng trang bị treo. */
function pickTopEvidence(verdict: RiskVerdict) {
  const rank = { CRITICAL: 3, HIGH: 2, CAUTION: 1, SAFE: 0 } as const;
  return [...verdict.signals].filter((s) => s.severity !== 'SAFE').sort((a, b) => rank[b.severity] - rank[a.severity])[0];
}

/**
 * Monzo / Revolut Pattern-Break Cognitive Cooling-Off Sanctuary (15s):
 * - Breathing SVG countdown ring (tabular-nums)
 * - Interactive 2-question self-check (tap Có / Không pills dynamically elevates calm guidance!)
 * - Asymmetric Safe Exit hierarchy (Stop prominently prioritized over Proceed).
 */
export function CognitiveCoolingOffModal({ verdict, open, onClose, fastForward = false }: CognitiveCoolingOffModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());
  const [answers, setAnswers] = useState<Record<number, 'yes' | 'no'>>({});
  const [first, second] = getCoolingOffQuestions(verdict);
  const topEvidence = pickTopEvidence(verdict);

  const left = secondsLeft(startedAt, now);
  const elapsed = COOLING_OFF_SECONDS - left;
  const done = left === 0;

  const questions = [first, second];
  const hasRedFlagAnswer = questions.some((q, i) => answers[i] !== undefined && isRedFlagAnswer(q, answers[i]));
  // Chỉ mẫu thử ("Thử nhanh") mới được tua sau 3 giây. Nội dung tự nhập luôn phải chờ đủ 15 giây:
  // không có đường tắt bằng cách bấm câu trả lời, vì kẻ gian đang giữ máy sẽ xúi bấm cho nhanh.
  const canSkip = !done && fastForward && elapsed >= COOLING_OFF_SKIP_AFTER_SECONDS;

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
      className="mx-auto mb-0 mt-auto w-full max-w-lg rounded-t-[28px] border border-[var(--fs-border-subtle)] bg-[var(--fs-surface)] p-0 text-[var(--fs-ink-strong)] shadow-[var(--fs-shadow-4)] backdrop:bg-[var(--fs-overlay)] backdrop:backdrop-blur-md sm:m-auto sm:rounded-[28px]"
    >
      <div className="max-h-[90dvh] overflow-y-auto p-5 sm:p-6">
        {/* Top Tag + Countdown Row */}
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-[var(--fs-info-soft)] px-2.5 py-1 text-[11.5px] font-semibold text-[var(--fs-info-ink)]">
              <Hourglass className="h-3.5 w-3.5 text-[var(--fs-info)]" aria-hidden="true" />
              Phanh nhận thức 15 giây
            </p>
            <h2
              id="cooling-off-title"
              className="mt-2 text-[20px] font-semibold leading-snug tracking-[-0.025em] text-[var(--fs-ink-strong)]"
            >
              Hít thở chậm trước khi chuyển tiền
            </h2>
            <p className="mt-1 text-[13.5px] leading-relaxed text-[var(--fs-ink-muted)]">
              Kẻ gian luôn tạo áp lực gấp gáp để bạn không kịp kiểm chứng. Chạm tự kiểm tra 2 câu hỏi dưới đây:
            </p>
          </div>

          <div className="relative h-20 w-20 shrink-0">
            <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden="true">
              <circle cx="50" cy="50" r={RADIUS} fill="none" stroke="var(--fs-border-pale)" strokeWidth="6" />
              <circle
                cx="50"
                cy="50"
                r={RADIUS}
                fill="none"
                stroke={done ? 'var(--fs-safe)' : 'var(--fs-brand)'}
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={CIRCUMFERENCE}
                strokeDashoffset={CIRCUMFERENCE * (left / COOLING_OFF_SECONDS)}
                className="transition-[stroke-dashoffset] duration-1000 ease-linear motion-reduce:transition-none"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center" role="timer" aria-live="off">
              <span className="font-mono text-2xl font-semibold leading-none tabular-nums text-[var(--fs-ink-strong)]">
                {left}
              </span>
              <span className="mt-0.5 text-[10px] font-medium text-[var(--fs-ink-muted)]">
                {done ? 'xong' : 'giây'}
              </span>
            </div>
          </div>
        </div>

        {topEvidence && (
          <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[var(--fs-danger-border)] bg-[var(--fs-danger-soft)] p-3.5 text-[13.5px] leading-relaxed text-[var(--fs-danger-ink)]">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--fs-danger)]" aria-hidden="true" />
            <span>
              <strong>Vì sao FinShield nhắc bạn dừng lại:</strong> {topEvidence.title}.{' '}
              <span className="opacity-90">{topEvidence.evidence}</span>
            </span>
          </div>
        )}

        {/* Interactive Monzo-Style 2-Question Interrogation */}
        <ol className="mt-4 space-y-2.5">
          {questions.map((question, i) => {
            const val = answers[i];
            // Câu "đã … chưa?": "Rồi" là tốt, "Chưa" là đáng lo. Câu "có ai … không?": ngược lại.
            const verify = isVerificationQuestion(question);
            const red = val !== undefined && isRedFlagAnswer(question, val);
            const yesLabel = verify ? 'Rồi, tôi đã làm' : 'Có, đúng như vậy';
            const noLabel = verify ? 'Chưa' : 'Không';
            const yesIsRed = isRedFlagAnswer(question, 'yes');
            return (
              <li
                key={i}
                className={`rounded-2xl border p-3.5 transition-colors ${
                  val === undefined
                    ? 'border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)]'
                    : red
                      ? 'border-[var(--fs-danger-border)] bg-[var(--fs-danger-soft)]'
                      : 'border-[var(--fs-safe-border)] bg-[var(--fs-safe-soft)]'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--fs-neutral-solid)] font-mono text-xs font-semibold text-[var(--fs-on-neutral)]">
                    {i + 1}
                  </span>
                  <p className="text-[14px] font-medium leading-relaxed text-[var(--fs-ink-strong)]">{question}</p>
                </div>

                <div className="mt-2.5 flex items-center gap-2 pl-8">
                  <button
                    type="button"
                    onClick={() => setAnswers((prev) => ({ ...prev, [i]: 'yes' }))}
                    aria-pressed={val === 'yes'}
                    className={`pressable zen-focus rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                      val === 'yes'
                        ? yesIsRed
                          ? 'bg-[var(--fs-danger)] text-[var(--fs-on-danger)]'
                          : 'bg-[var(--fs-safe)] text-[var(--fs-on-safe)]'
                        : 'border border-[var(--fs-border-subtle)] bg-[var(--fs-surface)] text-[var(--fs-ink-base)] hover:border-[var(--fs-border-strong)]'
                    }`}
                  >
                    {yesLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAnswers((prev) => ({ ...prev, [i]: 'no' }))}
                    aria-pressed={val === 'no'}
                    className={`pressable zen-focus rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                      val === 'no'
                        ? yesIsRed
                          ? 'bg-[var(--fs-safe)] text-[var(--fs-on-safe)]'
                          : 'bg-[var(--fs-danger)] text-[var(--fs-on-danger)]'
                        : 'border border-[var(--fs-border-subtle)] bg-[var(--fs-surface)] text-[var(--fs-ink-base)] hover:border-[var(--fs-border-strong)]'
                    }`}
                  >
                    {noLabel}
                  </button>
                </div>
              </li>
            );
          })}
        </ol>

        {/* Dynamic Reassurance Callout triggered by user interaction */}
        {hasRedFlagAnswer && (
          <div
            role="status"
            className="animate-zen-fade-up mt-3.5 flex items-start gap-2.5 rounded-2xl border border-[var(--fs-danger-border)] bg-[var(--fs-danger-soft)] p-3.5 text-[13px] leading-relaxed text-[var(--fs-danger-ink)]"
          >
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--fs-danger)]" aria-hidden="true" />
            <span>
              <strong>Hãy dừng lại trước đã:</strong> bị giục gấp, hoặc chưa tự kiểm tra trên ứng dụng chính thức, là
              đúng kịch bản lừa đảo phổ biến. Bạn hoàn toàn có quyền cúp máy và tự gọi lại người thân hoặc tổng đài chính
              thức bạn tự tra.
            </span>
          </div>
        )}

        {/* Asymmetric Safe Exit CTA Deck */}
        <div className="mt-5 space-y-2.5">
          {done ? (
            <>
              <button
                type="button"
                autoFocus
                onClick={() => onClose('stopped')}
                className="pressable zen-focus inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[var(--fs-radius-control)] bg-[var(--fs-neutral-solid)] px-5 py-3 text-[15px] font-semibold text-[var(--fs-on-neutral)] shadow-[var(--fs-shadow-2)] hover:bg-[var(--fs-neutral-hover)]"
              >
                <ShieldCheck className="h-5 w-5 text-[var(--fs-safe)]" aria-hidden="true" />
                Tôi sẽ dừng lại, chưa chuyển tiền
              </button>
              <button
                type="button"
                onClick={() => onClose('continued')}
                className="pressable zen-focus min-h-[42px] w-full rounded-[var(--fs-radius-control)] border border-[var(--fs-border-subtle)] bg-[var(--fs-surface)] px-5 py-2.5 text-[13.5px] font-medium text-[var(--fs-ink-muted)] hover:bg-[var(--fs-surface-subtle)] hover:text-[var(--fs-ink-strong)]"
              >
                Tôi đã tự kiểm tra kỹ, vẫn tiếp tục
              </button>
            </>
          ) : (
            <>
              <div className="flex min-h-[48px] items-center justify-center rounded-[var(--fs-radius-control)] border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] px-5 py-3 text-center text-[14px] font-medium text-[var(--fs-ink-muted)]">
                Đọc kỹ 2 câu hỏi tỉnh táo… còn{' '}
                <span className="mx-1 font-mono font-semibold tabular-nums text-[var(--fs-ink-strong)]">{left}</span>{' '}
                giây
              </div>
              <div className="flex h-9 items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={() => onClose('stopped')}
                  className="pressable text-xs font-semibold text-[var(--fs-safe-ink)] hover:underline"
                >
                  Dừng giao dịch ngay
                </button>
                {canSkip && (
                  <button
                    type="button"
                    onClick={() => onClose('skipped')}
                    className="pressable text-xs font-medium text-[var(--fs-ink-muted)] underline-offset-2 hover:text-[var(--fs-ink-strong)] hover:underline"
                  >
                    Tua nhanh (dành cho giám khảo)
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
