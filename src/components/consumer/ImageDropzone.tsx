'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ImagePlus, LoaderCircle, QrCode, ShieldCheck, X } from 'lucide-react';
import type { PreparedImage } from './ImageCompressor';

/** jsqr (~50 kB) chỉ tải khi người dùng thật sự chọn ảnh, để trang `/` mở nhanh. */
const loadCompressor = () => import('./ImageCompressor');

const ACCEPT = 'image/jpeg,image/png,image/webp';

function formatBytes(bytes: number) {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function useImageUpload(onImageChange: (image: PreparedImage | null) => void) {
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const runId = useRef(0);

  useEffect(() => () => {
    runId.current += 1;
  }, []);

  const handleFile = useCallback(
    async (file: File | undefined | null) => {
      if (!file) return;
      const id = ++runId.current;
      setError(null);
      setProcessing(true);
      let compressor: Awaited<ReturnType<typeof loadCompressor>> | undefined;
      try {
        compressor = await loadCompressor();
        const prepared = await compressor.processUploadedImage(file);
        if (id === runId.current) onImageChange(prepared);
      } catch (err) {
        if (id !== runId.current) return;
        const friendly = compressor && err instanceof compressor.ImageInputError;
        setError(
          friendly
            ? (err as Error).message
            : 'Không xử lý được ảnh này. Kiểm tra mạng rồi thử lại, hoặc thử ảnh khác.',
        );
        if (!friendly) console.error(err);
      } finally {
        if (id === runId.current) setProcessing(false);
      }
    },
    [onImageChange],
  );

  const clear = useCallback(() => {
    runId.current += 1;
    setProcessing(false);
    setError(null);
    onImageChange(null);
  }, [onImageChange]);

  return { processing, error, handleFile, clear };
}

interface ImageDropzoneProps {
  image: PreparedImage | null;
  upload: ReturnType<typeof useImageUpload>;
  disabled?: boolean;
}

export function ImageDropzone({ image, upload, disabled }: ImageDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const { processing, error, handleFile, clear } = upload;
  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;

  useEffect(() => {
    const hasFiles = (e: DragEvent) => Array.from(e.dataTransfer?.types ?? []).includes('Files');
    let depth = 0;
    const onEnter = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      depth += 1;
      setDragging(true);
    };
    const onOver = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = disabledRef.current ? 'none' : 'copy';
    };
    const onLeave = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      depth = Math.max(0, depth - 1);
      if (depth === 0) setDragging(false);
    };
    const onDrop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth = 0;
      setDragging(false);
      if (!disabledRef.current) void handleFile(e.dataTransfer?.files?.[0]);
    };
    window.addEventListener('dragenter', onEnter);
    window.addEventListener('dragover', onOver);
    window.addEventListener('dragleave', onLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragenter', onEnter);
      window.removeEventListener('dragover', onOver);
      window.removeEventListener('dragleave', onLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, [handleFile]);

  const status = processing ? (
    <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-[var(--fs-ink-muted)]" aria-live="polite">
      <LoaderCircle className="h-3.5 w-3.5 animate-spin text-[var(--fs-brand)]" aria-hidden="true" />
      Đang đọc EXIF, giải mã QR &amp; tối ưu ảnh…
    </p>
  ) : error ? (
    <p role="alert" className="mt-2 text-xs font-medium text-[var(--fs-danger-ink)]">
      {error}
    </p>
  ) : null;

  const highlight = dragging && !disabled;

  if (image) {
    const meta = image.clientImageMeta;
    return (
      <div className="mt-3">
        <div
          className={`flex items-center gap-3 rounded-[var(--fs-radius-input)] border p-2.5 transition-colors ${
            highlight
              ? 'border-[var(--fs-brand)] bg-[var(--fs-brand-soft)]'
              : 'border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)]'
          }`}
        >
          <img
            src={image.imageBase64}
            alt="Ảnh bạn đã chọn"
            className="h-14 w-14 shrink-0 rounded-xl object-cover ring-1 ring-[var(--fs-border-pale)]"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="text-[13px] font-semibold text-[var(--fs-ink-strong)]">
                {highlight ? 'Thả ảnh mới để thay thế' : 'Đã gắn ảnh kiểm định'}
              </p>
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--fs-safe-soft)] px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--fs-safe-ink)]">
                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                {meta.wasReencoded
                  ? `${formatBytes(meta.originalBytes)} → ${formatBytes(image.sentBytes)}`
                  : `${formatBytes(meta.originalBytes)} · Bảo toàn ELA`}
              </span>
            </div>
            {image.decodedQrPayload ? (
              <p className="mt-1 flex items-center gap-1 text-[11.5px] text-[var(--fs-info-ink)]">
                <QrCode className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate font-mono">{image.decodedQrPayload.slice(0, 96)}</span>
              </p>
            ) : (
              <p className="mt-0.5 text-[11.5px] text-[var(--fs-ink-muted)]">
                Sẵn sàng soi X-Ray (EXIF, ELA 8×8 &amp; Vision AI)
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={clear}
            disabled={disabled}
            aria-label="Bỏ ảnh này"
            className="pressable zen-focus flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--fs-ink-muted)] hover:bg-[var(--fs-surface)] hover:text-[var(--fs-ink-strong)] disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        {status}
      </div>
    );
  }

  return (
    <div className="mt-3">
      <button
        type="button"
        disabled={disabled || processing}
        onClick={() => inputRef.current?.click()}
        className={`pressable zen-focus flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-[var(--fs-radius-input)] border border-dashed px-4 py-3 text-[13.5px] font-medium transition-colors disabled:opacity-55 ${
          highlight
            ? 'border-[var(--fs-brand)] bg-[var(--fs-brand-soft)] text-[var(--fs-brand-ink)]'
            : 'border-[var(--fs-border-subtle)] bg-[var(--fs-surface-subtle)]/60 text-[var(--fs-ink-base)] hover:border-[var(--fs-border-strong)] hover:bg-[var(--fs-surface-subtle)]'
        }`}
      >
        {processing ? (
          <>
            <LoaderCircle className="h-4 w-4 animate-spin text-[var(--fs-brand)]" aria-hidden="true" />
            <span>Đang đọc ảnh &amp; giải mã QR…</span>
          </>
        ) : (
          <>
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--fs-surface)] text-[var(--fs-ink-strong)] shadow-[var(--fs-shadow-1)]">
              <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span>
              {highlight ? (
                'Thả ảnh chụp vào đây ngay'
              ) : (
                <>
                  Tải hoặc kéo thả ảnh chụp{' '}
                  <span className="font-normal text-[var(--fs-ink-muted)]">(chat Zalo, bill, mã VietQR · Ctrl+V)</span>
                </>
              )}
            </span>
          </>
        )}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          void handleFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      {error && status}
    </div>
  );
}
