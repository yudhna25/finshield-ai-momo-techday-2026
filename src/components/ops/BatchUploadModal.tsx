'use client';

import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  Upload,
  X,
} from 'lucide-react';
import type { ScamAlertRecord } from '@/shared/types';
import { useDialogA11y } from './useDialogA11y';

const SAMPLE_CSV_CONTENT =
  '\uFEFFnoi_dung,so_tien,tai_khoan,url,dang_goi_dien,tuoi_tai_khoan\n' +
  '"Shipper báo bấm nhầm gói hội viên 4 triệu/tháng, ép chuyển khoản hủy gấp",14500000,9704070000009912,https://tongdai-huygoi-moi.example,true,155\n' +
  '"Giả danh Công an định danh VNeID mức 2 gửi link cài file .apk",21000000,9704070000009912,https://bcavneid-capnhat.example/vneid.apk,true,155\n' +
  '"Quét mã QR nhận hoàn tiền m0mo ưu đãi chuyển hướng link giả",4800000,9704070000009912,https://m0mo-hoantien-2026.example,false,155\n' +
  '"Chuyển tiền ăn trưa bún bò Huế với đồng nghiệp văn phòng",185000,9704360000004321,,false,420\n' +
  '"Shop nhận ảnh bill chuyển khoản 8.500.000đ nghi chỉnh sửa photoshop đòi hoàn gấp",8500000,9704150000005501,,false,18\n';

interface BatchUploadModalProps {
  open: boolean;
  onClose: () => void;
  onImported: (alerts: ScamAlertRecord[]) => void;
}

export function BatchUploadModal({ open, onClose, onImported }: BatchUploadModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const [csvText, setCsvText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<{
    totalRows: number;
    flaggedCount: number;
    safeCount: number;
  } | null>(null);

  useDialogA11y(open, onClose, dialogRef);

  if (!open) return null;

  const handleDownloadTemplate = () => {
    const blob = new Blob([SAMPLE_CSV_CONTENT], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'finshield-batch-sample-vn.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    setSummary(null);
    const text = await file.text();
    setCsvText(text);
  };

  const handleSubmit = async () => {
    if (!csvText.trim()) {
      setError('Vui lòng chọn file CSV/JSON hoặc dán dữ liệu trước khi xử lý.');
      return;
    }

    setSubmitting(true);
    setError(null);
    setSummary(null);

    try {
      const trimmed = csvText.trim();
      const isJson = trimmed.startsWith('{') || trimmed.startsWith('[');
      const payload = isJson
        ? (() => {
            const parsed = JSON.parse(trimmed);
            return Array.isArray(parsed) ? { rows: parsed } : parsed;
          })()
        : { csv: csvText };

      const res = await fetch('/api/ops/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.message || 'Không thể xử lý lô giao dịch.');
        return;
      }

      setSummary({
        totalRows: data.totalRows,
        flaggedCount: data.flaggedCount,
        safeCount: data.safeCount,
      });
      if (Array.isArray(data.alerts) && data.alerts.length > 0) {
        onImported(data.alerts);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi kết nối khi tải lô CSV.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tải lên lô giao dịch CSV hoặc JSON"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--fs-overlay)] p-4 backdrop-blur-sm"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="animate-zen-pop w-full max-w-2xl rounded-[var(--fs-radius-modal)] border border-[var(--fs-border-subtle)] bg-[var(--fs-surface)] shadow-[var(--fs-shadow-4)] focus:outline-none"
      >
        <div className="flex items-center justify-between border-b border-[var(--fs-border-pale)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--fs-info-soft)] text-[var(--fs-info)]">
              <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-sm font-semibold tracking-[-0.015em] text-[var(--fs-ink-strong)]">
                Tải lô Cảnh báo / Giao dịch CSV hoặc JSON
              </h3>
              <p className="text-xs text-[var(--fs-ink-muted)]">
                Tối đa 100 dòng/lượt · Chạy thuần Layer 1 xác định (0đ LLM) &amp; tự che PII
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại tải lô"
            className="pressable zen-focus flex h-8 w-8 items-center justify-center rounded-lg text-[var(--fs-ink-muted)] hover:bg-[var(--fs-neutral-soft)] hover:text-[var(--fs-ink-strong)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="pressable zen-focus inline-flex h-8 items-center gap-1.5 rounded-[var(--fs-radius-control)] border border-[var(--fs-border-subtle)] bg-[var(--fs-surface-subtle)] px-3 text-xs font-medium text-[var(--fs-ink-strong)] hover:bg-[var(--fs-neutral-soft-hover)]"
            >
              <Download className="h-3.5 w-3.5 text-[var(--fs-info)]" aria-hidden="true" />
              Tải file CSV mẫu (5 dòng VN)
            </button>

            <button
              type="button"
              onClick={() => {
                setCsvText(SAMPLE_CSV_CONTENT.replace(/^\uFEFF/, ''));
                setError(null);
                setSummary(null);
              }}
              className="pressable zen-focus inline-flex h-8 items-center gap-1.5 rounded-[var(--fs-radius-control)] border border-[var(--fs-safe-border)] bg-[var(--fs-safe-soft)] px-3 text-xs font-medium text-[var(--fs-safe-ink)]"
            >
              Điền nhanh dữ liệu mẫu vào khung
            </button>

            <label className="pressable ml-auto inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[var(--fs-radius-control)] border border-[var(--fs-info-border)] bg-[var(--fs-info-soft)] px-3 text-xs font-semibold text-[var(--fs-info-ink)]">
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Chọn file .csv / .json
              <input
                type="file"
                accept=".csv,.json,text/csv,application/json"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
          </div>

          <textarea
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            rows={8}
            placeholder={'noi_dung,so_tien,tai_khoan,url,dang_goi_dien\n"Giả danh công an VNeID",15000000,190388210001,https://vneid-gia.xyz,true'}
            className="w-full rounded-[var(--fs-radius-input)] border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] p-3 font-mono text-xs text-[var(--fs-ink-strong)] placeholder:text-[var(--fs-ink-subtle)] outline-none focus:border-[var(--fs-border-active)] focus:bg-[var(--fs-surface)]"
          />

          {error && (
            <div className="rounded-xl border border-[var(--fs-danger-border)] bg-[var(--fs-danger-soft)] px-3.5 py-2.5 text-xs text-[var(--fs-danger-ink)]">
              {error}
            </div>
          )}

          {summary && (
            <div className="flex items-center gap-2.5 rounded-xl border border-[var(--fs-safe-border)] bg-[var(--fs-safe-soft)] px-3.5 py-2.5 text-xs text-[var(--fs-safe-ink)]">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--fs-safe)]" aria-hidden="true" />
              <span>
                Đã xử lý <strong className="font-mono tabular-nums">{summary.totalRows}</strong> dòng ở chi phí{' '}
                <strong className="font-mono">0đ</strong>: phát hiện{' '}
                <strong className="text-[var(--fs-danger-ink)]">{summary.flaggedCount} cảnh báo rủi ro</strong> (đã đẩy
                lên hàng đợi) &amp; bỏ qua <strong>{summary.safeCount} giao dịch sạch</strong>.
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[var(--fs-border-pale)] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="pressable zen-focus h-9 rounded-[var(--fs-radius-control)] border border-[var(--fs-border-subtle)] px-4 text-xs font-medium text-[var(--fs-ink-base)] hover:bg-[var(--fs-neutral-soft)]"
          >
            Đóng
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={handleSubmit}
            className="pressable zen-focus inline-flex h-9 items-center gap-2 rounded-[var(--fs-radius-control)] bg-[var(--fs-neutral-solid)] px-4 text-xs font-semibold text-[var(--fs-on-neutral)] hover:bg-[var(--fs-neutral-hover)] disabled:opacity-50"
          >
            {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
            Chấm điểm xác định ($0) &amp; Đẩy vào Hàng đợi
          </button>
        </div>
      </div>
    </div>
  );
}
