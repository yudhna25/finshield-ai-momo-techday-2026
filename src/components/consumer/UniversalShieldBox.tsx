'use client';

import React, { useId, useState } from 'react';
import { ChevronDown, LoaderCircle, PhoneCall, ShieldCheck } from 'lucide-react';
import { hasAnalyzableInput, type ShieldFormValues } from './build-request';
import { ImageDropzone, useImageUpload } from './ImageDropzone';
import type { PreparedImage } from './ImageCompressor';

interface UniversalShieldBoxProps {
  values: ShieldFormValues;
  onChange: (values: ShieldFormValues) => void;
  /** Ảnh xử lý xong bất đồng bộ nên cập nhật riêng, tránh ghi đè chữ người dùng gõ trong lúc chờ. */
  onImageChange: (image: PreparedImage | null) => void;
  onSubmit: () => void;
  onClear: () => void;
  isLoading: boolean;
}

export function UniversalShieldBox({
  values,
  onChange,
  onImageChange,
  onSubmit,
  onClear,
  isLoading,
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
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={`${ids}-content`} className="text-sm font-semibold text-slate-800">
          Dán tin nhắn, đường link hoặc chuỗi mã QR nghi ngờ
        </label>
        {hasAnyValue && !isLoading && (
          <button
            type="button"
            onClick={onClear}
            className="shrink-0 text-xs font-semibold text-slate-500 underline-offset-2 hover:text-slate-800 hover:underline"
          >
            Xóa hết
          </button>
        )}
      </div>
      <textarea
        id={`${ids}-content`}
        value={values.content}
        onChange={(e) => set('content', e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && canSubmit) onSubmit();
        }}
        onPaste={(e) => {
          // Dán ảnh chụp màn hình (Ctrl+V) thẳng vào ô nhập.
          const file = Array.from(e.clipboardData.files).find((f) => f.type.startsWith('image/'));
          if (file && !isLoading) {
            e.preventDefault();
            void upload.handleFile(file);
          }
        }}
        rows={5}
        maxLength={8000}
        placeholder={'Ví dụ: "Anh vừa đăng ký nhầm gói hội viên 4 triệu/tháng, chuyển 15 triệu vào tài khoản xác minh để hủy..."'}
        className="mt-2 w-full resize-y rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-[15px] leading-relaxed text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:ring-4 focus:ring-slate-100"
      />

      <ImageDropzone image={values.image} upload={upload} disabled={isLoading} />

      <label
        htmlFor={`${ids}-call`}
        className={`mt-3 flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${
          values.isOnSuspiciousCall ? 'border-rose-300 bg-rose-50' : 'border-slate-200 hover:bg-slate-50'
        }`}
      >
        <input
          id={`${ids}-call`}
          type="checkbox"
          checked={values.isOnSuspiciousCall}
          onChange={(e) => set('isOnSuspiciousCall', e.target.checked)}
          className="mt-0.5 h-5 w-5 shrink-0 accent-rose-600"
        />
        <span className="text-sm">
          <span className="flex items-center gap-1.5 font-semibold text-slate-900">
            <PhoneCall className="h-4 w-4 text-rose-600" aria-hidden="true" />
            Tôi đang nghe điện thoại hoặc chia sẻ màn hình với người lạ
          </span>
          <span className="mt-0.5 block text-slate-500">
            Kẻ gian thường giữ máy để hối thúc bạn. Đánh dấu ô này nếu đúng với bạn lúc này.
          </span>
        </span>
      </label>

      <button
        type="button"
        onClick={() => setShowTransfer((v) => !v)}
        aria-expanded={showTransfer}
        className="mt-3 flex w-full items-center justify-between gap-3 rounded-xl px-1 py-2 text-left text-sm font-semibold text-slate-700 hover:text-slate-900"
      >
        Sắp chuyển tiền? Thêm thông tin giao dịch (không bắt buộc)
        <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${showTransfer ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      {showTransfer && (
        <div className="grid gap-3 sm:grid-cols-3">
          <Field id={`${ids}-amount`} label="Số tiền (VNĐ)">
            <input
              id={`${ids}-amount`}
              inputMode="numeric"
              value={values.amountVnd}
              onChange={(e) => set('amountVnd', e.target.value)}
              placeholder="15.000.000"
              className={inputClass}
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
          <Field id={`${ids}-account`} label="Số tài khoản người nhận">
            <input
              id={`${ids}-account`}
              inputMode="numeric"
              value={values.recipientAccount}
              onChange={(e) => set('recipientAccount', e.target.value)}
              placeholder="0123 456 789"
              className={`${inputClass} font-mono`}
            />
          </Field>
        </div>
      )}

      <button
        type="submit"
        disabled={!canSubmit}
        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#D82D8B] px-5 py-3.5 text-base font-semibold text-white shadow-sm transition hover:bg-[#c0257a] focus:outline-none focus:ring-4 focus:ring-pink-200 disabled:cursor-not-allowed disabled:bg-slate-300"
      >
        {isLoading ? (
          <>
            <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" /> Đang kiểm tra…
          </>
        ) : (
          <>
            <ShieldCheck className="h-5 w-5" aria-hidden="true" /> Kiểm tra ngay
          </>
        )}
      </button>
      <p className="mt-2 text-center text-xs text-slate-500">
        Nội dung được gửi tới AI để phân tích. Số tài khoản, số điện thoại được che trước khi chuyển sang đội vận hành.
      </p>
    </form>
  );
}

const inputClass =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-slate-400 focus:ring-4 focus:ring-slate-100';

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-medium text-slate-600">
        {label}
      </label>
      {children}
    </div>
  );
}
