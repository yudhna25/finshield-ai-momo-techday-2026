'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ImagePlus, LoaderCircle, QrCode, X } from 'lucide-react';
import type { PreparedImage } from './ImageCompressor';

/** jsqr (~50 kB) chỉ tải khi người dùng thật sự chọn ảnh, để trang `/` mở nhanh. */
const loadCompressor = () => import('./ImageCompressor');

const ACCEPT = 'image/jpeg,image/png,image/webp';

function formatBytes(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/**
 * Trạng thái tải ảnh: xử lý file (kiểm tra loại, EXIF, QR, nén) và bỏ qua kết quả cũ
 * nếu người dùng đã chọn ảnh khác hoặc bấm bỏ ảnh trong lúc đang xử lý.
 */
export function useImageUpload(onImageChange: (image: PreparedImage | null) => void) {
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const runId = useRef(0);

  useEffect(() => () => {
    runId.current += 1; // bỏ kết quả đang chạy dở khi component bị gỡ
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

  if (image) {
    const meta = image.clientImageMeta;
    return (
      <div className="mt-3 flex gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-2.5">
        <img src={image.imageBase64} alt="Ảnh bạn đã chọn" className="h-16 w-16 shrink-0 rounded-lg object-cover ring-1 ring-slate-200" />
        <div className="min-w-0 flex-1 text-sm">
          <p className="font-semibold text-slate-800">Đã chọn ảnh</p>
          <p className="text-xs text-slate-500">
            {meta.wasReencoded
              ? `Đã nén từ ${formatBytes(meta.originalBytes)} xuống ${formatBytes(image.sentBytes)} để gửi nhanh hơn`
              : `${formatBytes(meta.originalBytes)} · gửi nguyên ảnh gốc`}
          </p>
          {image.decodedQrPayload && (
            <p className="mt-1 flex items-start gap-1 text-xs text-slate-700">
              <QrCode className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="min-w-0 break-all">
                Đọc được mã QR: <span className="font-mono">{image.decodedQrPayload.slice(0, 120)}</span>
              </span>
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={clear}
          disabled={disabled}
          aria-label="Bỏ ảnh này"
          className="h-8 w-8 shrink-0 rounded-lg text-slate-500 hover:bg-white hover:text-slate-800 disabled:opacity-50"
        >
          <X className="mx-auto h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div className="mt-3">
      <button
        type="button"
        disabled={disabled || processing}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!disabled) void handleFile(e.dataTransfer.files?.[0]);
        }}
        className={`flex w-full items-center justify-center gap-2 rounded-xl border border-dashed px-3 py-3 text-sm font-medium transition disabled:cursor-not-allowed ${
          dragging ? 'border-[#D82D8B] bg-pink-50 text-[#B0206F]' : 'border-slate-300 text-slate-600 hover:border-slate-400 hover:bg-slate-50'
        }`}
      >
        {processing ? (
          <>
            <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> Đang đọc ảnh…
          </>
        ) : (
          <>
            <ImagePlus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Chọn hoặc kéo thả ảnh <span className="font-normal text-slate-500">(chat, bill, mã QR)</span>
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
          e.target.value = ''; // cho phép chọn lại đúng ảnh vừa bỏ
        }}
      />
      {error ? (
        <p role="alert" className="mt-1.5 text-sm text-rose-700">
          {error}
        </p>
      ) : (
        <p className="mt-1 text-xs text-slate-500">Ảnh được gửi tới AI để phân tích và không được lưu lại.</p>
      )}
    </div>
  );
}
