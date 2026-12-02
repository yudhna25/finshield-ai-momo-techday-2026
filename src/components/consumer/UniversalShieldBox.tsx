'use client';

import { haptic } from '@/components/shared/motion';
import React, { useId, useState } from 'react';
import {
  ChevronDown,
  LoaderCircle,
  Lock,
  PhoneCall,
  RotateCcw,
} from 'lucide-react';
import { hasAnalyzableInput, type ShieldFormValues } from './build-request';
import { ImageDropzone, useImageUpload } from './ImageDropzone';
import type { PreparedImage } from './ImageCompressor';

interface UniversalShieldBoxProps {
  values: ShieldFormValues;
  onChange: (values: ShieldFormValues) => void;
  onImagesChange: (images: PreparedImage[]) => void;
  onSubmit: () => void;
  onClear: () => void;
  isLoading: boolean;
  compact?: boolean;
  charity?: boolean;
}

export function UniversalShieldBox({
  values,
  onChange,
  onImagesChange,
  onSubmit,
  onClear,
  isLoading,
  charity = false,
}: UniversalShieldBoxProps) {
  const ids = useId();
  const images = values.image ? [values.image, ...(values.additionalImages ?? [])] : [];
  const upload = useImageUpload(images, onImagesChange);
  const [showTransfer, setShowTransfer] = useState(
    Boolean(charity || values.amountVnd || values.recipientAccount || values.recipientName),
  );
  const canSubmit = hasAnalyzableInput(values) && !isLoading && !upload.processing;
  const hasAnyValue = Boolean(
    values.content ||
      values.amountVnd ||
      values.recipientName ||
      values.recipientAccount ||
      values.isOnSuspiciousCall ||
      values.image,
  );
  const set = <K extends keyof ShieldFormValues>(key: K, value: ShieldFormValues[K]) =>
    onChange({ ...values, [key]: value });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (canSubmit) onSubmit();
      }}
      className={`grid grid-cols-1 gap-3 ${charity ? '[&_input]:min-h-[48px] [&_input]:text-[1rem] [&_textarea]:text-[1rem] [&_label]:text-[1rem] [&_button]:min-h-[48px] [&_button]:text-[1rem] [&_p]:text-[1rem]' : ''}`}
    >
      {/* A2 (Revolut / BioCatch): hỏi tín hiệu mạnh nhất TRƯỚC ô nhập — một hàng công tắc, viền hổ phách 1px. */}
      <label
        htmlFor={`${ids}-call`}
        className={`flex cursor-pointer items-center justify-between gap-4 rounded-[var(--fs-radius-control)] border bg-[var(--fs-surface)] px-4 py-2.5 sm:py-3 transition-colors ${
          values.isOnSuspiciousCall
            ? 'border-[var(--fs-danger-border)] bg-[var(--fs-danger-soft)]'
            : 'border-[var(--fs-warn-border)] hover:border-[var(--fs-warn)]'
        }`}
      >
        <span className="min-w-0">
          <span className="flex items-center gap-2 text-[0.9375rem] font-semibold leading-snug text-[var(--fs-ink-strong)]">
            <PhoneCall
              className={`h-4 w-4 shrink-0 ${values.isOnSuspiciousCall ? 'text-[var(--fs-danger)]' : 'text-[var(--fs-warn-ink)]'}`}
              aria-hidden="true"
            />
            Bạn đang nghe điện thoại hoặc chia sẻ màn hình với người lạ?
          </span>
          <span
            className={`mt-0.5 block text-[0.875rem] leading-snug ${
              values.isOnSuspiciousCall ? 'font-medium text-[var(--fs-danger-ink)]' : 'text-[var(--fs-ink-muted)]'
            }`}
          >
            {values.isOnSuspiciousCall
              ? 'Hãy cúp máy trước khi chuyển tiền.'
              : 'Kẻ gian hay giữ máy để thúc ép bạn.'}
          </span>
        </span>

        <span className="flex shrink-0 flex-col items-center gap-1">
        <span className="relative inline-flex items-center">
          <input
            id={`${ids}-call`}
            type="checkbox"
            checked={values.isOnSuspiciousCall}
            onChange={(e) => set('isOnSuspiciousCall', e.target.checked)}
            className="peer sr-only"
          />
          <span className="h-7 w-12 rounded-full border border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] transition-colors peer-checked:border-[var(--fs-danger)] peer-checked:bg-[var(--fs-danger)] peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--fs-brand)] peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-[var(--fs-canvas)]" />
          <span className="pointer-events-none absolute left-1 h-5 w-5 rounded-full bg-[var(--fs-ink-subtle)] transition-transform peer-checked:translate-x-5 peer-checked:bg-white" />
        </span>
        <span aria-hidden="true" className={`text-[0.8125rem] font-semibold ${values.isOnSuspiciousCall ? 'text-[var(--fs-danger-ink)]' : 'text-[var(--fs-ink-muted)]'}`}>
          {values.isOnSuspiciousCall ? 'Đang bật' : 'Đang tắt'}
        </span>
        </span>
      </label>

      <div className="relative">
        <label htmlFor={`${ids}-content`} className="sr-only">
          {charity ? 'Dán lời kêu gọi quyên góp, đường link hoặc mã QR' : 'Dán tin nhắn hoặc link'}
        </label>
        {hasAnyValue && !isLoading && (
          <button
            type="button"
            onClick={onClear}
            className="pressable zen-focus absolute right-2 top-2 z-[1] inline-flex items-center gap-1 rounded-full bg-[var(--fs-surface)] px-2.5 py-1 text-[12.5px] font-medium text-[var(--fs-ink-muted)] hover:bg-[var(--fs-neutral-soft)] hover:text-[var(--fs-ink-strong)]"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Xóa hết
          </button>
        )}

      <textarea
        id={`${ids}-content`}
        data-manual-check-input="true"
        value={values.content}
        onChange={(e) => set('content', e.target.value)}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing || e.keyCode === 229) return;
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && canSubmit) {
            e.preventDefault();
            onSubmit();
          }
        }}
        onPaste={(e) => {
          // Hiệu ứng: ô nhập loé viền + rung nhẹ khi dán.
          const box = e.currentTarget;
          box.classList.remove('fs-paste-flash');
          void box.offsetWidth;
          box.classList.add('fs-paste-flash');
          haptic(10);
          const files = Array.from(e.clipboardData.files).filter((file) => file.type.startsWith('image/'));
          if (files.length && !isLoading) {
            e.preventDefault();
            void upload.addFiles(files);
          }
        }}
        rows={3}
        maxLength={8000}
        placeholder={charity ? 'Dán lời kêu gọi quyên góp hoặc mã QR. Bạn cũng có thể chọn ảnh bài đăng hay nhập tài khoản bên dưới.' : 'Dán tin nhắn, đường link hoặc mã QR nghi ngờ. Ví dụ: "Anh vừa đăng ký nhầm gói hội viên 4 triệu/tháng, chuyển 15 triệu vào tài khoản xác minh để hủy..."'}
        className="min-h-[76px] w-full resize-y rounded-[var(--fs-radius-input)] border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] p-2.5 text-base leading-relaxed text-[var(--fs-ink-strong)] shadow-[var(--fs-shadow-input)] outline-none transition placeholder:text-[var(--fs-ink-subtle)] focus:border-[var(--fs-border-active)] focus:bg-[var(--fs-surface)] focus:ring-4 focus:ring-[var(--fs-neutral-soft)] sm:min-h-[112px] sm:p-3.5"
      />
      </div>

      <ImageDropzone images={images} upload={upload} disabled={isLoading} />

      {/* Collapsible Pre-Transfer Metadata */}
      <button
        type="button"
        onClick={() => setShowTransfer((v) => !v)}
        aria-expanded={showTransfer}
        className="pressable zen-focus flex w-full items-center justify-between gap-3 rounded-xl px-2 py-1.5 text-left text-base font-medium text-[var(--fs-ink-muted)] hover:bg-[var(--fs-neutral-soft)] hover:text-[var(--fs-ink-strong)]"
      >
        <span>Thêm số tiền và người nhận (không bắt buộc)</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 transition-transform duration-200 ${showTransfer ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {showTransfer && (
        <div className="animate-zen-fade-up grid gap-3 sm:grid-cols-3">
          <Field id={`${ids}-amount`} label="Số tiền (VNĐ)">
            <input
              id={`${ids}-amount`}
              inputMode="numeric"
              value={values.amountVnd}
              onChange={(e) => set('amountVnd', e.target.value)}
              placeholder="15.000.000"
              className={`${inputClass} font-mono tabular-nums`}
            />
          </Field>
          <Field id={`${ids}-name`} label="Tên người nhận">
            <input
              id={`${ids}-name`}
              value={values.recipientName}
              onChange={(e) => set('recipientName', e.target.value)}
              placeholder="NGUYEN VAN A"
              className={inputClass}
            />
          </Field>
          <Field id={`${ids}-account`} label="Số tài khoản">
            <input
              id={`${ids}-account`}
              inputMode={charity ? 'text' : 'numeric'}
              value={values.recipientAccount}
              onChange={(e) => set('recipientAccount', e.target.value)}
              placeholder="0123 456 789"
              className={`${inputClass} font-mono tabular-nums`}
            />
          </Field>
        </div>
      )}

      {/* Primary Surgical Brand CTA */}
      <button
        type="submit"
        disabled={!canSubmit}
        className="pressable zen-focus inline-flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-[var(--fs-radius-control)] bg-[var(--fs-brand)] px-6 py-3 text-[17px] font-bold text-[var(--fs-on-brand)] hover:bg-[var(--fs-brand-hover)] disabled:opacity-55"
      >
        {isLoading ? (
          <>
            <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" />
            <span>Đang kiểm tra…</span>
          </>
        ) : (
          <>
            <span className="h-2.5 w-2.5 rounded-[2px] bg-[var(--fs-on-brand)]" aria-hidden="true" />
            <span>Kiểm tra ngay</span>
          </>
        )}
      </button>

      <p className="-mt-1 flex items-center justify-center gap-1.5 text-center text-[12px] text-[var(--fs-ink-muted)]">
        <Lock className="h-3.5 w-3.5 shrink-0 text-[var(--fs-safe)]" aria-hidden="true" />
        <span>Tự che số điện thoại, CCCD, số tài khoản. Ảnh gửi cho AI phân tích, không lưu lại.</span>
      </p>
    </form>
  );
}

const inputClass =
  'min-h-[48px] w-full rounded-[11px] border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] px-3 py-2 text-base text-[var(--fs-ink-strong)] shadow-[var(--fs-shadow-input)] outline-none transition placeholder:text-[var(--fs-ink-subtle)] focus:border-[var(--fs-border-active)] focus:bg-[var(--fs-surface)] focus:ring-3 focus:ring-[var(--fs-neutral-soft)]';

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-[var(--fs-ink-muted)]">
        {label}
      </label>
      {children}
    </div>
  );
}
