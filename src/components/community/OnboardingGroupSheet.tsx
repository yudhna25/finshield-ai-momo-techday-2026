'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { useDialogA11y } from '@/components/ops/useDialogA11y';
import { haptic } from '@/components/shared/motion';
import type { UserGroup } from '@/shared/types';
import { SKIP_GROUP_LABEL, USER_GROUP_LABELS } from './device-profile';

interface OnboardingGroupSheetProps {
  open: boolean;
  /**
   * Gọi khi xong cả 2 bước. `group` là `undefined` khi bấm "Bỏ qua";
   * `urgent` = true khi người dùng nói đang cần giúp gấp (trang chủ chuyển sang Kiểm tra).
   */
  onPick: (group?: UserGroup, urgent?: boolean) => void;
}

const GROUP_ORDER: UserGroup[] = ['STUDENT', 'WORKER', 'SENIOR', 'ONLINE_SELLER'];

/**
 * Lần đầu vào (review 01/12, Team Lead chốt flow): hỏi nhóm người dùng → hỏi "đang cần giúp gấp?".
 * Có → Kiểm tra ngay; Không → bảng tin. Người đang bị ép chuyển tiền không phải tự tìm lối vào.
 */
export function OnboardingGroupSheet({ open, onPick }: OnboardingGroupSheetProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState<'group' | 'urgent'>('group');
  const [group, setGroupChoice] = useState<UserGroup | undefined>(undefined);

  const toUrgent = (g?: UserGroup) => {
    haptic(8);
    setGroupChoice(g);
    setStep('urgent');
  };
  const finish = (urgent: boolean) => {
    haptic(urgent ? [14, 40, 14] : 8);
    onPick(group, urgent);
  };

  useDialogA11y(open, () => (step === 'group' ? toUrgent(undefined) : finish(false)), ref);
  // Focus vào hộp thoại thay vì nút đầu tiên: nút "Sinh viên" có viền focus trông như đã được chọn sẵn.
  useEffect(() => {
    if (open) ref.current?.focus({ preventScroll: true });
  }, [open, step]);

  if (!open) return null;

  const option = 'pressable zen-focus min-h-[52px] rounded-[var(--fs-radius-control)] border border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] px-4 text-left text-base font-semibold text-[var(--fs-ink-strong)] hover:bg-[var(--fs-brand-soft)]';

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/40 sm:items-center">
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="onboarding-group-title"
        tabIndex={-1}
        className="w-full max-w-[480px] rounded-t-[var(--fs-radius-card,16px)] bg-[var(--fs-surface)] p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-xl outline-none sm:rounded-[var(--fs-radius-card,16px)]"
      >
        {step === 'group' ? (
          <div key="group" className="fs-rise">
            <h2 id="onboarding-group-title" className="fs-heading mt-1 text-[1.25rem] text-[var(--fs-ink-strong)]">
              Bạn thuộc nhóm nào?
            </h2>
            <p className="mt-1 text-base leading-relaxed text-[var(--fs-ink-muted)]">
              Để bảng tin ưu tiên các chiêu lừa hay nhắm tới nhóm của bạn. Chỉ lưu trên máy này, bỏ qua cũng được.
            </p>
            <div className="mt-4 grid gap-2.5">
              {GROUP_ORDER.map((g) => (
                <button key={g} type="button" onClick={() => toUrgent(g)} className={option}>
                  {USER_GROUP_LABELS[g]}
                </button>
              ))}
              <button
                type="button"
                onClick={() => toUrgent(undefined)}
                className="pressable zen-focus min-h-[52px] rounded-[var(--fs-radius-control)] px-4 text-base font-medium text-[var(--fs-ink-muted)] underline underline-offset-4"
              >
                {SKIP_GROUP_LABEL}
              </button>
            </div>
          </div>
        ) : (
          <div key="urgent" className="fs-rise">
            <h2 id="onboarding-group-title" className="fs-heading mt-1 flex items-center gap-2 text-[1.25rem] text-[var(--fs-ink-strong)]">
              <ShieldAlert className="h-6 w-6 shrink-0 text-[var(--fs-danger)]" aria-hidden="true" />
              Bạn đang cần giúp gấp?
            </h2>
            <p className="mt-1 text-base leading-relaxed text-[var(--fs-ink-muted)]">
              Ví dụ: có người gọi điện giục bạn chuyển tiền, hoặc bạn vừa nhận tin nhắn, đường link lạ.
            </p>
            <div className="mt-4 grid gap-2.5">
              <button
                type="button"
                onClick={() => finish(true)}
                className="pressable zen-focus min-h-[56px] rounded-[var(--fs-radius-control)] bg-[var(--fs-brand)] px-4 text-base font-bold text-[var(--fs-on-brand)] hover:bg-[var(--fs-brand-hover)]"
              >
                Có, kiểm tra ngay
              </button>
              <button type="button" onClick={() => finish(false)} className={`${option} text-center`}>
                Không, xem bảng tin
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default OnboardingGroupSheet;
