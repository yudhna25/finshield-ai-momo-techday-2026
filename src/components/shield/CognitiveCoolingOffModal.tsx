'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Phone, ShieldAlert } from 'lucide-react';
import { getContacts } from '@/lib/official-data';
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
   * true khi kết quả đến từ tình huống mẫu: cho tua nhanh sau 3 giây để giám khảo thử nhiều lần.
   * Với nội dung người dùng tự nhập thì KHÔNG có nút tua: kẻ gian đang hướng dẫn từng chạm sẽ bảo bấm ngay.
   */
  fastForward?: boolean;
}

/** Số 113 lấy từ danh bạ chính thức có nguồn (data/official-contacts.json), không gõ tay. */
const POLICE = getContacts('POLICE')[0];

/**
 * Thanh hành động dính đáy màn kết quả (ADR-009): chỉ 2 lựa chọn, Dừng chuyển là nút chính; Phanh 15 giây CHỈ bật khi
 * người dùng bấm "Tiếp tục chuyển" (ADR-007 §3) và không che bằng chứng; nút Dừng ghi Stop Rate (ADR-008 A3).
 * Nhờ người thân và báo chuyên viên nằm ngay trong phần kết quả, không lặp lại ở đây (review 01/12).
 * Đã dừng: hiện việc nên làm tiếp (gọi 113, tổng đài ngân hàng, lỡ chuyển rồi thì sang Tự vệ).
 */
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
    const step = 'pressable zen-focus inline-flex min-h-[52px] items-center justify-center gap-2 rounded-[var(--fs-radius-control)] border border-[var(--fs-border-strong)] px-4 text-base font-semibold text-[var(--fs-ink-strong)] hover:bg-[var(--fs-surface-subtle)]';
    return (
      <div role="status" className="fs-rise mt-8 rounded-[var(--fs-radius-card)] border border-[var(--fs-safe-border)] bg-[var(--fs-surface)] p-5">
        <p className="flex items-start gap-2.5 text-base font-semibold text-[var(--fs-ink-strong)]">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--fs-safe)]" aria-hidden="true" />
          <span>Bạn đã dừng lại. Chưa chuyển thì kẻ gian không lấy được tiền.</span>
        </p>
        <p className="mt-4 text-base font-semibold text-[var(--fs-ink-strong)]">Làm tiếp:</p>
        <ol className="mt-1 list-decimal space-y-1 pl-5 text-base leading-relaxed text-[var(--fs-ink-base)]">
          <li>Cúp máy. Không đọc mã OTP cho ai.</li>
          <li>Tự gọi tổng đài in sau thẻ ngân hàng của bạn để hỏi lại.</li>
        </ol>
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {POLICE?.phone && (
            <a href={`tel:${POLICE.phone.replace(/\s/g, '')}`} className={step}>
              <Phone className="h-4 w-4" aria-hidden="true" />
              Gọi công an {POLICE.phone}
            </a>
          )}
          <Link href="/tu-ve" className={step}>Tôi lỡ chuyển rồi</Link>
        </div>
      </div>
    );
  }

  return (
    <div
      role="region"
      aria-label="Hành động sau khi xem bằng chứng"
      className="sticky bottom-[calc(76px+env(safe-area-inset-bottom))] z-20 [.fs-easy-read_&]:bottom-[calc(88px+env(safe-area-inset-bottom))] -mx-4 mt-8 bg-[linear-gradient(0deg,var(--fs-canvas)_72%,transparent)] px-4 pb-4 pt-7 sm:-mx-6 sm:px-6 lg:bottom-0 lg:-mx-10 lg:px-10"
    >
      {outcome === 'continued' && (
        <p className="mb-3 text-base leading-snug text-[var(--fs-ink-base)]">
          Nếu vẫn chuyển, hãy xem kỹ tên người nhận trong app ngân hàng trước khi bấm xác nhận.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2.5">
        {onStop && (
          <button
            type="button"
            onClick={onStop}
            className="pressable zen-focus inline-flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-[var(--fs-radius-control)] bg-[var(--fs-brand)] px-6 text-base font-bold text-[var(--fs-on-brand)] hover:bg-[var(--fs-brand-hover)] sm:w-auto"
          >
            <span className="h-2.5 w-2.5 rounded-[2px] bg-[var(--fs-on-brand)]" aria-hidden="true" />
            Dừng chuyển · cúp máy
          </button>
        )}
        {outcome !== 'continued' && (
          <button
            type="button"
            onClick={onOpen}
            className="pressable zen-focus mx-auto min-h-[48px] px-3 text-base font-medium text-[var(--fs-ink-muted)] underline decoration-[var(--fs-border-strong)] underline-offset-4 hover:text-[var(--fs-ink-strong)] sm:mx-0 sm:ml-auto"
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
export function CognitiveCoolingOffModal({ verdict, open, onClose, fastForward = false }: CognitiveCoolingOffModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());
  const [answers, setAnswers] = useState<Record<number, 'yes' | 'no'>>({});
  const [first, second] = getCoolingOffQuestions(verdict);

  const left = secondsLeft(startedAt, now);
  const elapsed = COOLING_OFF_SECONDS - left;
  const done = left === 0;
  // Chỉ tình huống mẫu mới được tua sau 3 giây. Nội dung tự nhập luôn phải chờ đủ 15 giây:
  // kẻ gian đang giữ máy sẽ xúi bấm cho nhanh.
  const canSkip = !done && fastForward && elapsed >= COOLING_OFF_SKIP_AFTER_SECONDS;

  const questions = [first, second];
  // Câu "đã … chưa?": "Rồi" là tốt, "Chưa" là đáng lo. Câu "có ai … không?": ngược lại.
  const hasRedFlagAnswer = questions.some((q, i) => answers[i] !== undefined && isRedFlagAnswer(q, answers[i]));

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
          <p className="mt-2 text-base leading-relaxed text-[var(--fs-ink-muted)]">
            Kẻ gian hay giục để bạn không kịp nghĩ. Trả lời thật 2 câu dưới đây.
          </p>
        </div>

        <p role="timer" aria-live="off" className="fs-num font-bold leading-[0.9] text-[var(--fs-uv-ink)]">
          <span className="text-[4.5rem] lg:text-[7rem]">{left}</span>
          <span className="ml-2 text-[1.125rem] font-medium text-[var(--fs-ink-muted)]">{done ? 'xong' : 'giây'}</span>
        </p>

        <ol className="space-y-2.5">
          {questions.map((question, i) => {
            const val = answers[i];
            const verify = isVerificationQuestion(question);
            const red = val !== undefined && isRedFlagAnswer(question, val);
            const yesIsRed = isRedFlagAnswer(question, 'yes');
            const pressedClass = (isRed: boolean) =>
              isRed ? 'bg-[var(--fs-danger)] text-[var(--fs-on-danger)]' : 'bg-[var(--fs-safe)] text-[var(--fs-on-safe)]';
            const idleClass = 'border border-[var(--fs-border-strong)] text-[var(--fs-ink-base)] hover:bg-[var(--fs-surface)]';
            return (
              <li
                key={i}
                className={`rounded-[var(--fs-radius-control)] border p-4 transition-colors ${
                  val === undefined
                    ? 'border-[var(--fs-border-pale)]'
                    : red
                      ? 'border-[var(--fs-danger-border)]'
                      : 'border-[var(--fs-safe-border)]'
                } bg-[var(--fs-surface-subtle)]`}
              >
                <p className="text-base font-medium leading-relaxed text-[var(--fs-ink-strong)]">
                  <span className="fs-num mr-2 text-[var(--fs-ink-muted)]">{i + 1}.</span>
                  {question}
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAnswers((prev) => ({ ...prev, [i]: 'yes' }))}
                    aria-pressed={val === 'yes'}
                    className={`pressable zen-focus min-h-[48px] rounded-full px-5 text-base font-semibold ${
                      val === 'yes' ? pressedClass(yesIsRed) : idleClass
                    }`}
                  >
                    {verify ? 'Rồi, tôi đã làm' : 'Có, đúng như vậy'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAnswers((prev) => ({ ...prev, [i]: 'no' }))}
                    aria-pressed={val === 'no'}
                    className={`pressable zen-focus min-h-[48px] rounded-full px-5 text-base font-semibold ${
                      val === 'no' ? pressedClass(!yesIsRed) : idleClass
                    }`}
                  >
                    {verify ? 'Chưa' : 'Không'}
                  </button>
                </div>
              </li>
            );
          })}
        </ol>

        {hasRedFlagAnswer && (
          <div
            role="status"
            className="animate-zen-fade-up flex items-start gap-2.5 rounded-[var(--fs-radius-control)] border border-[var(--fs-danger-border)] p-4 text-base leading-relaxed text-[var(--fs-ink-strong)]"
          >
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[var(--fs-danger)]" aria-hidden="true" />
            <span>
              <strong className="text-[var(--fs-danger-ink)]">Hãy dừng lại trước đã.</strong> Bị giục gấp, hoặc chưa tự kiểm
              tra trên ứng dụng chính thức, là chiêu lừa quen thuộc. Cúp máy, rồi tự gọi người thân hoặc tổng đài ngân hàng.
            </span>
          </div>
        )}

        <div className="mt-auto grid gap-2.5">
          <button
            type="button"
            autoFocus
            onClick={() => onClose('stopped')}
            className="pressable zen-focus inline-flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-[var(--fs-radius-control)] bg-[var(--fs-brand)] px-5 text-base font-bold text-[var(--fs-on-brand)] hover:bg-[var(--fs-brand-hover)]"
          >
            <span className="h-2.5 w-2.5 rounded-[2px] bg-[var(--fs-on-brand)]" aria-hidden="true" />
            Dừng chuyển
          </button>
          <button
            type="button"
            disabled={!done}
            onClick={() => onClose('continued')}
            className="pressable zen-focus min-h-[48px] w-full rounded-[var(--fs-radius-control)] border border-[var(--fs-border-strong)] px-5 text-base font-medium text-[var(--fs-ink-base)] hover:bg-[var(--fs-surface-subtle)] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {done ? 'Tôi đã tự kiểm tra kỹ, vẫn muốn chuyển' : `Tôi vẫn muốn chuyển · mở sau ${left} giây`}
          </button>
          {canSkip && (
            <button
              type="button"
              onClick={() => onClose('skipped')}
              className="pressable zen-focus mx-auto min-h-[48px] px-3 text-[0.875rem] font-medium text-[var(--fs-ink-muted)] underline-offset-4 hover:text-[var(--fs-ink-strong)] hover:underline"
            >
              Tua nhanh (dành cho giám khảo)
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
}
