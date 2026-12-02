'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ImagePlus, LoaderCircle, QrCode, X } from 'lucide-react';
import { MAX_SHIELD_BATCH_IMAGE_BYTES, MAX_SHIELD_IMAGES } from '@/shared/constants';
import type { PreparedImage } from './ImageCompressor';

const loadCompressor = () => import('./ImageCompressor');
const ACCEPT = 'image/jpeg,image/png,image/webp';

export function useImageUpload(images: PreparedImage[], onImagesChange: (images: PreparedImage[]) => void) {
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const processingRef = useRef(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const addFiles = async (files: File[]) => {
    if (!files.length || processingRef.current) return;
    const slots = MAX_SHIELD_IMAGES - images.length;
    if (files.length > slots) {
      setError(slots ? `Bạn chỉ có thể thêm ${slots} ảnh nữa (tối đa ${MAX_SHIELD_IMAGES} ảnh).`
        : 'Đã đủ 10 ảnh. Hãy bớt ảnh trước khi thêm.');
      return;
    }
    processingRef.current = true;
    setProcessing(true);
    setError(null);
    let compressor: Awaited<ReturnType<typeof loadCompressor>> | undefined;
    try {
      compressor = await loadCompressor();
      const batch = images.length + files.length > 1;
      const prepared = [...images];
      for (const file of files) {
        if (!mounted.current) return;
        prepared.push(await compressor.processUploadedImage(file, batch ? MAX_SHIELD_BATCH_IMAGE_BYTES : undefined));
      }
      if (images.length === 1 && prepared.length > 1) {
        prepared[0] = await compressor.fitPreparedImage(prepared[0], MAX_SHIELD_BATCH_IMAGE_BYTES);
      }
      if (mounted.current) onImagesChange(prepared);
    } catch (err) {
      if (!mounted.current) return;
      setError(compressor && err instanceof compressor.ImageInputError ? err.message
        : 'Không xử lý được ảnh. Hãy thử chọn lại hoặc dùng ảnh khác.');
    } finally {
      processingRef.current = false;
      if (mounted.current) setProcessing(false);
    }
  };

  const remove = useCallback((index: number) => {
    if (processingRef.current) return;
    onImagesChange(images.filter((_, i) => i !== index));
    setError(null);
  }, [images, onImagesChange]);

  return { processing, error, addFiles, remove };
}

interface ImageDropzoneProps {
  images: PreparedImage[];
  upload: ReturnType<typeof useImageUpload>;
  disabled?: boolean;
}

export function ImageDropzone({ images, upload, disabled }: ImageDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const { processing, error, addFiles, remove } = upload;
  const locked = disabled || processing;
  const dropRef = useRef({ locked, addFiles });
  dropRef.current = { locked, addFiles };

  useEffect(() => {
    const onOver = (event: DragEvent) => {
      if (!Array.from(event.dataTransfer?.types ?? []).includes('Files')) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = dropRef.current.locked ? 'none' : 'copy';
      setDragging(!dropRef.current.locked);
    };
    const onLeave = (event: DragEvent) => {
      if (!event.relatedTarget) setDragging(false);
    };
    const onDrop = (event: DragEvent) => {
      const files = Array.from(event.dataTransfer?.files ?? []);
      if (!files.length) return;
      event.preventDefault();
      setDragging(false);
      if (!dropRef.current.locked) void dropRef.current.addFiles(files);
    };
    window.addEventListener('dragover', onOver);
    window.addEventListener('dragleave', onLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragover', onOver);
      window.removeEventListener('dragleave', onLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, []);


  return (
    <div>
      {images.length > 0 && (
        <div className="mb-2">
          <p className="mb-2 text-xs font-medium text-[var(--fs-ink-muted)]" aria-live="polite">
            {images.length}/{MAX_SHIELD_IMAGES} ảnh
          </p>
          <ul className="grid grid-cols-4 gap-2 sm:grid-cols-5" aria-label="Ảnh đã chọn">
            {images.map((image, index) => (
              <li key={index} className="relative min-w-0 overflow-hidden rounded-xl border border-[var(--fs-border-pale)]">
                <img src={image.imageBase64} alt={`Ảnh ${index + 1}`} className="aspect-square w-full object-cover" />
                {image.decodedQrPayload && (
                  <span title="Đã đọc được mã QR" className="absolute bottom-1 left-1 rounded bg-[var(--fs-surface)] p-1 text-[var(--fs-ink-base)]">
                    <QrCode className="h-4 w-4" aria-label="Đã đọc được mã QR" />
                  </span>
                )}
                <button type="button" disabled={locked} onClick={() => remove(index)} aria-label={`Bỏ ảnh ${index + 1}`}
                  className="zen-focus absolute right-0 top-0 grid h-11 w-11 place-items-center bg-[var(--fs-surface)] text-[var(--fs-ink-strong)] disabled:opacity-55">
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <button type="button" disabled={locked || images.length === MAX_SHIELD_IMAGES}
        onClick={() => inputRef.current?.click()}
        className={`pressable zen-focus flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[var(--fs-radius-input)] border border-dashed px-4 py-2 text-[13.5px] font-medium disabled:opacity-55 ${dragging ? 'border-[var(--fs-border-active)] bg-[var(--fs-surface)]' : 'border-[var(--fs-border-subtle)] bg-[var(--fs-surface-subtle)]'}`}>
        {processing ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : <ImagePlus className="h-4 w-4" aria-hidden="true" />}
        <span>{processing ? 'Đang chuẩn bị ảnh…' : images.length === MAX_SHIELD_IMAGES ? 'Đã đủ 10 ảnh'
          : images.length ? 'Thêm ảnh' : 'Tải hoặc kéo thả ảnh chụp (tối đa 10 ảnh)'}</span>
      </button>
      <input ref={inputRef} type="file" accept={ACCEPT} multiple className="sr-only" tabIndex={-1} aria-hidden="true"
        onChange={(event) => {
          const files = Array.from(event.currentTarget.files ?? []);
          event.currentTarget.value = '';
          if (!locked) void addFiles(files);
        }} />
      {error && <p role="alert" className="mt-2 text-xs font-medium text-[var(--fs-danger-ink)]">{error}</p>}
    </div>
  );
}
