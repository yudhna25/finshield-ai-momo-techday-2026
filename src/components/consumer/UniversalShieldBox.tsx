'use client';

import React, { useId, useState } from 'react';
import {
  ChevronDown,
  LoaderCircle,
  Lock,
  PhoneCall,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { hasAnalyzableInput, type ShieldFormValues } from './build-request';
import { ImageDropzone, useImageUpload } from './ImageDropzone';
import type { PreparedImage } from './ImageCompressor';

interface UniversalShieldBoxProps {
  values: ShieldFormValues;
  onChange: (values: ShieldFormValues) => void;
  onImageChange: (image: PreparedImage | null) => void;
  onSubmit: () => void;
  onClear: () => void;
  isLoading: boolean;
  compact?: boolean;
}

export function UniversalShieldBox({
  values,
  onChange,
  onImageChange,
  onSubmit,
  onClear,
  isLoading,
  compact = false,
}: UniversalShieldBoxProps) {
  const ids = useId();
  const upload = useImageUpload(onImageChange);
  const [showTransfer, setShowTransfer] = useState(
    Boolean(values.amountVnd || values.recipientAccount || values.recipientName),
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
      className={`zen-card ${compact ? 'p-4' : 'p-5 sm:p-6'}`}
    >
      {/* A2 (Revolut / BioCatch Benchmark): Ask the strongest signal FIRST at top of form */}
      <label
        htmlFor={`${ids}-call`}
        className={`flex cursor-pointer items-start gap-3 rounded-[var(--fs-radius-input)] border transition-colors sm:items-center ${
          compact ? 'mb-3.5 p-2.5' : 'mb-4 p-3.5'
        } ${
          values.isOnSuspiciousCall
            ? 'border-[var(--fs-danger-border)] bg-[var(--fs-danger-soft)] shadow-[var(--fs-shadow-1)]'
            : 'border-[var(--fs-warn-border)] bg-[var(--fs-warn-soft)]/55 hover:border-[var(--fs-border-subtle)]'
        }`}
      >
        <span
          className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors sm:mt-0 ${
            values.isOnSuspiciousCall
              ? 'bg-[var(--fs-danger)] text-[var(--fs-on-danger)]'
              : 'bg-[var(--fs-surface)] text-[var(--fs-warn-ink)] shadow-[var(--fs-shadow-1)]'
          }`}
          aria-hidden="true"
        >
          <PhoneCall className="h-4 w-4" />
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-1.5">
            <span className="text-[13.5px] font-semibold leading-snug text-[var(--fs-ink-strong)]">
              Bạn đang nghe điện thoại hoặc chia sẻ màn hình với người lạ?
            </span>
            {values.isOnSuspiciousCall && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--fs-danger)] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-[var(--fs-on-danger)]">
                Đang bật
              </span>
            )}
          </span>
          <span
            className={`mt-0.5 block text-xs leading-relaxed ${
              values.isOnSuspiciousCall ? 'font-medium text-[var(--fs-danger-ink)]' : 'text-[var(--fs-ink-muted)]'
            }`}
          >
            {values.isOnSuspiciousCall
              ? 'Tín hiệu rủi ro rất cao: kẻ gian thường giữ máy liên tục để thúc ép và cô lập bạn. Hãy cúp máy trước khi chuyển tiền.'
              : 'Bật nếu đang gọi điện / chia sẻ màn hình — tín hiệu quan trọng nhất giúp nhận diện thao túng tâm lý.'}
          </span>
        </span>

        {/* Accessible ZEN Toggle Switch */}
        <span className="relative mt-1 inline-flex shrink-0 items-center sm:mt-0">
          <input
            id={`${ids}-call`}
            type="checkbox"
            checked={values.isOnSuspiciousCall}
            onChange={(e) => set('isOnSuspiciousCall', e.target.checked)}
            className="peer sr-only"
          />
          <span className="h-6 w-11 rounded-full bg-[var(--fs-border-subtle)] transition-colors peer-checked:bg-[var(--fs-danger)] peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--fs-brand)] peer-focus-visible:ring-offset-2" />
          <span className="pointer-events-none absolute left-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform peer-checked:translate-x-5" />
        </span>
      </label>

      <div className="flex items-center justify-between gap-3">
        <label
          htmlFor={`${ids}-content`}
          className="text-[13.5px] font-semibold tracking-[-0.015em] text-[var(--fs-ink-strong)]"
        >
          Dán tin nhắn, đường link hoặc chuỗi mã VietQR nghi ngờ
        </label>
        {hasAnyValue && !isLoading && (
          <button
            type="button"
            onClick={onClear}
            className="pressable zen-focus inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-[var(--fs-ink-muted)] hover:bg-[var(--fs-neutral-soft)] hover:text-[var(--fs-ink-strong)]"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Xóa hết
          </button>
        )}
      </div>

      <textarea
        id={`${ids}-content`}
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
          const file = Array.from(e.clipboardData.files).find((f) => f.type.startsWith('image/'));
          if (file && !isLoading) {
            e.preventDefault();
            void upload.handleFile(file);
          }
        }}
        rows={compact ? 3 : 4}
        maxLength={8000}
        placeholder={'Ví dụ: "Anh vừa đăng ký nhầm gói hội viên 4 triệu/tháng, chuyển 15 triệu vào tài khoản xác minh để hủy..."'}
        className="mt-2.5 w-full resize-y rounded-[var(--fs-radius-input)] border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] p-3.5 text-[15px] leading-relaxed text-[var(--fs-ink-strong)] shadow-[var(--fs-shadow-input)] outline-none transition placeholder:text-[var(--fs-ink-subtle)] focus:border-[var(--fs-border-active)] focus:bg-[var(--fs-surface)] focus:ring-4 focus:ring-[var(--fs-neutral-soft)]"
      />

      <ImageDropzone image={values.image} upload={upload} disabled={isLoading} />

      {/* Collapsible Pre-Transfer Metadata */}
      <button
        type="button"
        onClick={() => setShowTransfer((v) => !v)}
        aria-expanded={showTransfer}
        className="pressable zen-focus mt-3 flex w-full items-center justify-between gap-3 rounded-xl px-2 py-2 text-left text-[13px] font-medium text-[var(--fs-ink-muted)] hover:bg-[var(--fs-neutral-soft)] hover:text-[var(--fs-ink-strong)]"
      >
        <span>Sắp chuyển tiền? Thêm số tiền &amp; người nhận (không bắt buộc)</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 transition-transform duration-200 ${showTransfer ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {showTransfer && (
        <div className="animate-zen-fade-up mt-2 grid gap-3 sm:grid-cols-3">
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
              inputMode="numeric"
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
        className="pressable zen-focus mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[var(--fs-radius-control)] bg-[var(--fs-brand)] px-6 py-3 text-[15px] font-semibold tracking-[-0.01em] text-[var(--fs-on-brand)] shadow-[var(--fs-shadow-2)] hover:bg-[var(--fs-brand-hover)] disabled:border disabled:border-[var(--fs-border-pale)] disabled:bg-[var(--fs-surface-subtle)] disabled:text-[var(--fs-ink-muted)] disabled:shadow-none"
      >
        {isLoading ? (
          <>
            <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" />
            <span>Đang phân tích 4 tầng bảo vệ…</span>
          </>
        ) : (
          <>
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            <span>Kiểm tra an toàn ngay</span>
          </>
        )}
      </button>

      <p className="mt-2.5 flex items-center justify-center gap-1.5 text-center text-[11.5px] text-[var(--fs-ink-muted)]">
        <Lock className="h-3.5 w-3.5 shrink-0 text-[var(--fs-safe)]" aria-hidden="true" />
        <span>
          Tự động che SĐT, CCCD, STK trước khi đẩy tín hiệu ẩn danh · Ảnh được gửi tới AI để phân tích, FinShield không
          lưu ảnh của bạn sau khi phân tích.
        </span>
      </p>
    </form>
  );
}

const inputClass =
  'min-h-[42px] w-full rounded-[11px] border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] px-3 py-2 text-[13.5px] text-[var(--fs-ink-strong)] shadow-[var(--fs-shadow-input)] outline-none transition placeholder:text-[var(--fs-ink-subtle)] focus:border-[var(--fs-border-active)] focus:bg-[var(--fs-surface)] focus:ring-3 focus:ring-[var(--fs-neutral-soft)]';

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-[11.5px] font-medium text-[var(--fs-ink-muted)]">
        {label}
      </label>
      {children}
    </div>
  );
}
