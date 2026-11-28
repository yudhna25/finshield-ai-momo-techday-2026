'use client';

import React, { useRef } from 'react';
import { useDialogA11y } from '@/components/ops/useDialogA11y';
import type { UserGroup } from '@/shared/types';
import { SKIP_GROUP_LABEL, USER_GROUP_LABELS } from './device-profile';

interface OnboardingGroupSheetProps {
  open: boolean;
  /** `undefined` khi người dùng bấm "Bỏ qua" hoặc đóng bằng Escape. */
  onPick: (group?: UserGroup) => void;
}

const GROUP_ORDER: UserGroup[] = ['STUDENT', 'WORKER', 'SENIOR', 'ONLINE_SELLER'];

export function OnboardingGroupSheet({ open, onPick }: OnboardingGroupSheetProps) {
  const ref = useRef<HTMLDivElement>(null);
  useDialogA11y(open, () => onPick(undefined), ref);
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/40 sm:items-center">
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="onboarding-group-title"
        tabIndex={-1}
        className="w-full max-w-[480px] rounded-t-[var(--fs-radius-card,16px)] bg-[var(--fs-surface)] p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-xl sm:rounded-[var(--fs-radius-card,16px)]"
      >
        <h2 id="onboarding-group-title" className="fs-heading text-[1.25rem] text-[var(--fs-ink-strong)]">
          Bạn thuộc nhóm nào?
        </h2>
        <p className="mt-1 text-base leading-relaxed text-[var(--fs-ink-muted)]">
          Để bảng tin ưu tiên các chiêu lừa hay nhắm tới nhóm của bạn. Chỉ lưu trên máy này, bỏ qua cũng được.
        </p>
        <div className="mt-4 grid gap-2.5">
          {GROUP_ORDER.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => onPick(g)}
              className="pressable zen-focus min-h-[52px] rounded-[var(--fs-radius-control)] border border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] px-4 text-left text-base font-semibold text-[var(--fs-ink-strong)] hover:bg-[var(--fs-brand-soft)]"
            >
              {USER_GROUP_LABELS[g]}
            </button>
          ))}
          <button
            type="button"
            onClick={() => onPick(undefined)}
            className="pressable zen-focus min-h-[52px] rounded-[var(--fs-radius-control)] px-4 text-base font-medium text-[var(--fs-ink-muted)] underline underline-offset-4"
          >
            {SKIP_GROUP_LABEL}
          </button>
        </div>
      </div>
    </div>
  );
}

export default OnboardingGroupSheet;
