'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Camera, ImagePlus, LoaderCircle, QrCode, RefreshCw, X } from 'lucide-react';
import { useDialogA11y } from '@/components/ops/useDialogA11y';
import { haptic } from '@/components/shared/motion';
import {
  MANUAL_CHECK_PATH,
  QR_FRAME_MAX_DIMENSION,
  QR_SCAN_INTERVAL_MS,
  checkHrefForPayload,
  describeCameraError,
  detectQrCameraEnv,
  pickDecoder,
  planManualCheckLinkClick,
  resolveQrCloseFocusTarget,
  stopMediaStream,
  type QrCloseFocusPlan,
  type QrDecoderKind,
} from './qr-camera';

interface BarcodeDetectorLike {
  detect(source: CanvasImageSource): Promise<Array<{ rawValue?: string }>>;
}

interface BarcodeDetectorCtor {
  new (options?: { formats?: string[] }): BarcodeDetectorLike;
}

interface QrScannerSheetProps {
  open: boolean;
  onClose: () => void;
  returnFocusRef?: React.RefObject<HTMLElement | null>;
}

type SheetStatus =
  | { kind: 'starting' }
  | { kind: 'scanning'; decoder: 'barcode-detector' | 'jsqr' }
  | { kind: 'paused' }
  | { kind: 'fallback'; message: string };

const ACCEPT_QR_IMAGE = 'image/jpeg,image/png,image/webp';

/**
 * Lớp phủ quét mã QR bằng camera (Task 6, spec §7.6):
 * - Dùng `getUserMedia({ video: { facingMode: 'environment' } })`.
 * - Giải mã ~8 khung/giây bằng `BarcodeDetector` (nếu trình duyệt có) hoặc `jsQR` trên canvas.
 * - Dừng mọi track khi đóng sheet hoặc khi `document.visibilityState === 'hidden'`.
 * - Khi bị từ chối quyền, không có camera hoặc thiếu HTTPS → hiện thông báo + nút "Chọn ảnh mã QR" (luồng tải ảnh sẵn có).
 * - Có bẫy focus (`useDialogA11y`) và nút đóng ≥ 48px.
 */
export function QrScannerSheet({ open, onClose, returnFocusRef }: QrScannerSheetProps) {
  const router = useRouter();
  const pathname = usePathname();
  const dialogRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const intervalRef = useRef<number | null>(null);
  const handledPayloadRef = useRef(false);
  const closeFocusPlanRef = useRef<QrCloseFocusPlan>('restore-opener');
  const cancelCameraRequestRef = useRef<(() => void) | null>(null);
  const startCameraWhenPreviewReadyRef = useRef<(() => void) | null>(null);

  const [status, setStatus] = useState<SheetStatus>({ kind: 'starting' });
  const [uploadBusy, setUploadBusy] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);
  /** Bắt được mã: khung khoá vào mã + rung + loé sáng trước khi chuyển trang. */
  const [locked, setLocked] = useState(false);
  const lockedRef = useRef(false);

  const setVideoNode = useCallback((video: HTMLVideoElement | null) => {
    videoRef.current = video;
    if (video) startCameraWhenPreviewReadyRef.current?.();
  }, []);

  const stopCamera = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    stopMediaStream(streamRef.current);
    streamRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const closeWithPlan = useCallback(
    (plan: QrCloseFocusPlan) => {
      closeFocusPlanRef.current = plan;
      cancelCameraRequestRef.current?.();
      stopCamera();
      onClose();
    },
    [onClose, stopCamera],
  );

  const handleClose = useCallback(() => {
    closeWithPlan('restore-opener');
  }, [closeWithPlan]);

  // Khoá cuộn nền khi sheet mở (đặt trước useDialogA11y để nhả cuộn trước khi trả focus vào ô nhập).
  useEffect(() => {
    if (!open) return;
    closeFocusPlanRef.current = 'restore-opener';
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = prev;
    };
  }, [open]);

  useDialogA11y(open, handleClose, dialogRef, {
    returnFocusRef,
    shouldRestoreFocus: () => closeFocusPlanRef.current !== 'skip-restore',
    resolveReturnFocus: (previouslyFocused) =>
      resolveQrCloseFocusTarget(closeFocusPlanRef.current, previouslyFocused, document),
  });

  const navigateWithPayload = useCallback(
    (rawText: string) => {
      if (handledPayloadRef.current) return;
      try {
        const href = checkHrefForPayload(rawText);
        handledPayloadRef.current = true;
        closeWithPlan('skip-restore');
        router.push(href);
      } catch (err) {
        setUploadError(err instanceof Error ? err.message : 'Mã QR không hợp lệ.');
      }
    },
    [closeWithPlan, router],
  );

  // Khởi động camera + vòng giải mã ~8 khung/giây + dừng ngay khi đóng hoặc tab ẩn.
  useEffect(() => {
    if (!open) {
      stopCamera();
      return;
    }

    handledPayloadRef.current = false;
    setUploadError(null);

    const env = detectQrCameraEnv();
    const decoder: QrDecoderKind = pickDecoder(env);

    if (decoder === 'upload-only') {
      const reason = !env.isSecureContext
        ? 'Trình duyệt chỉ cho phép mở máy ảnh qua kết nối bảo mật (HTTPS). Bạn vẫn có thể chọn ảnh mã QR có sẵn trong máy.'
        : 'Thiết bị hoặc trình duyệt này chưa hỗ trợ quét trực tiếp bằng máy ảnh. Hãy chọn ảnh mã QR có sẵn trong máy.';
      setStatus({ kind: 'fallback', message: reason });
      return;
    }

    if (document.visibilityState === 'hidden') {
      setStatus({ kind: 'paused' });
      return;
    }

    let cancelled = false;
    let paused = false;
    const cancelRequest = () => { cancelled = true; };
    const isCameraInactive = () => cancelled || paused || document.visibilityState === 'hidden';
    cancelCameraRequestRef.current = cancelRequest;
    let inFlight = false;
    let activeDecoder: 'barcode-detector' | 'jsqr' = decoder;
    let detector: BarcodeDetectorLike | null = null;
    let compressorPromise: Promise<typeof import('./ImageCompressor')> | null = null;

    const getCompressor = () => {
      if (!compressorPromise) {
        compressorPromise = import('./ImageCompressor');
      }
      return compressorPromise;
    };

    if (activeDecoder === 'barcode-detector') {
      try {
        const Ctor = (globalThis as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;
        detector = Ctor ? new Ctor({ formats: ['qr_code'] }) : null;
        if (!detector) activeDecoder = 'jsqr';
      } catch {
        detector = null;
        activeDecoder = 'jsqr';
      }
    }

    setStatus({ kind: 'starting' });

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && !cancelled) {
        // Stop resource work until an explicit retry, but keep the current
        // permission outcome valid. Close/cleanup alone supersede the attempt.
        paused = true;
        stopCamera();
        setStatus((current) => current.kind === 'starting' || current.kind === 'scanning'
          ? { kind: 'paused' }
          : current);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const scanFrame = async () => {
      if (isCameraInactive() || inFlight || handledPayloadRef.current) return;
      const video = videoRef.current;
      if (!video || !streamRef.current || video.srcObject !== streamRef.current || video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) return;

      inFlight = true;
      try {
        if (activeDecoder === 'barcode-detector' && detector) {
          try {
            const hits = await detector.detect(video);
            if (isCameraInactive()) return;
            const first = hits.find((h) => Boolean(h.rawValue?.trim()))?.rawValue?.trim();
            if (first) {
              navigateWithPayload(first);
              return;
            }
            return;
          } catch {
            if (isCameraInactive()) return;
            // Một số trình duyệt báo hỗ trợ nhưng lỗi lúc chạy → tự chuyển sang jsQR.
            detector = null;
            activeDecoder = 'jsqr';
            setStatus({ kind: 'scanning', decoder: 'jsqr' });
          }
        }

        const compressor = await getCompressor();
        if (isCameraInactive() || handledPayloadRef.current) return;
        const fit = compressor.fitWithin(video.videoWidth, video.videoHeight, QR_FRAME_MAX_DIMENSION);
        if (!canvasRef.current) {
          canvasRef.current = document.createElement('canvas');
        }
        const canvas = canvasRef.current;
        if (canvas.width !== fit.width || canvas.height !== fit.height) {
          canvas.width = fit.width;
          canvas.height = fit.height;
        }
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;
        ctx.drawImage(video, 0, 0, fit.width, fit.height);
        const frame = ctx.getImageData(0, 0, fit.width, fit.height);
        const decoded = compressor.decodeQrFromPixels(frame.data, fit.width, fit.height);
        if (decoded && !lockedRef.current) {
          lockedRef.current = true;
          setLocked(true);
          haptic([24, 40, 24]);
          window.setTimeout(() => navigateWithPayload(decoded), 480);
        }
      } finally {
        inFlight = false;
      }
    };

    let requested = false;
    const acquireCamera = () => {
      const video = videoRef.current;
      // On retry, the paused render has no preview. Wait for its real ref to
      // mount before asking for a stream, including immediately resolved grants.
      if (!video || requested || isCameraInactive()) return;
      requested = true;
      navigator.mediaDevices
        .getUserMedia({ video: { facingMode: 'environment' }, audio: false })
        .then(async (stream) => {
          if (isCameraInactive() || videoRef.current !== video) {
            stopMediaStream(stream);
            return;
          }
          streamRef.current = stream;
          video.srcObject = stream;
          await video.play().catch(() => {
            // Safari có thể yêu cầu khung hình sẵn sàng trước khi play.
          });
          if (isCameraInactive() || videoRef.current !== video || streamRef.current !== stream || video.srcObject !== stream) {
            // A newer retry may already own streamRef; stop only this old stream.
            stopMediaStream(stream);
            return;
          }
          setStatus({ kind: 'scanning', decoder: activeDecoder });
          intervalRef.current = window.setInterval(() => {
            void scanFrame();
          }, QR_SCAN_INTERVAL_MS);
        })
        .catch((err) => {
          if (cancelled) return;
          stopCamera();
          setStatus({ kind: 'fallback', message: describeCameraError(err) });
        });
    };
    startCameraWhenPreviewReadyRef.current = acquireCamera;
    acquireCamera();

    return () => {
      cancelRequest();
      if (cancelCameraRequestRef.current === cancelRequest) cancelCameraRequestRef.current = null;
      if (startCameraWhenPreviewReadyRef.current === acquireCamera) startCameraWhenPreviewReadyRef.current = null;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      stopCamera();
    };
  }, [open, retryNonce, navigateWithPayload, stopCamera]);

  const handleUploadQrImage = async (file: File | undefined | null) => {
    if (!file) return;
    setUploadError(null);
    setUploadBusy(true);
    let compressor: typeof import('./ImageCompressor') | undefined;
    try {
      compressor = await import('./ImageCompressor');
      const prepared = await compressor.processUploadedImage(file);
      if (prepared.decodedQrPayload) {
        navigateWithPayload(prepared.decodedQrPayload);
      } else {
        setUploadError(
          'Không tìm thấy mã QR rõ nét trong ảnh này. Hãy chọn ảnh chụp gần mã QR hơn hoặc tải ảnh bill tại mục Kiểm tra.',
        );
      }
    } catch (err) {
      const friendly = compressor && err instanceof compressor.ImageInputError;
      setUploadError(
        friendly
          ? (err as Error).message
          : 'Không đọc được ảnh này. Hãy thử chọn ảnh khác rõ nét hơn.',
      );
    } finally {
      setUploadBusy(false);
    }
  };

  if (!open) return null;

  const isFallback = status.kind === 'fallback';
  const isScanning = status.kind === 'scanning' || status.kind === 'starting';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--fs-overlay)] sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="qr-scanner-title"
        tabIndex={-1}
        className="w-full max-w-md rounded-t-[var(--fs-radius-modal)] border border-[var(--fs-border-strong)] bg-[var(--fs-surface)] p-5 pb-[calc(20px+env(safe-area-inset-bottom))] text-[var(--fs-ink-strong)] shadow-[var(--fs-shadow-4)] sm:rounded-[var(--fs-radius-modal)] sm:pb-5"
      >
        <div className="flex items-center justify-between gap-3">
          <h2
            id="qr-scanner-title"
            className="fs-heading inline-flex items-center gap-2 text-[1.3125rem] text-[var(--fs-ink-strong)]"
          >
            <QrCode className="h-5 w-5 text-[var(--fs-brand-ink)]" aria-hidden="true" />
            Quét mã QR kiểm tra
          </h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Đóng quét mã QR"
            className="pressable zen-focus flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--fs-radius-control)] border border-[var(--fs-border-subtle)] bg-[var(--fs-surface)] text-[var(--fs-ink-base)] hover:border-[var(--fs-border-strong)] hover:text-[var(--fs-ink-strong)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-2 text-base leading-relaxed text-[var(--fs-ink-muted)]">
          Đưa mã QR chuyển khoản hoặc đường link vào khung hình. FinShield sẽ tự kiểm tra trước khi bạn mở hay chuyển tiền.
        </p>

        {isScanning && (
          <div className="relative mt-4 aspect-square w-full overflow-hidden rounded-[var(--fs-radius-card)] border border-[var(--fs-border-strong)] bg-[var(--fs-carbon)]">
            <video
              ref={setVideoNode}
              playsInline
              muted
              autoPlay
              className="h-full w-full object-cover"
              aria-label="Khung hình máy ảnh đang quét mã QR"
            />

            {/* Khung ngắm: "thở" + tia quét khi đang tìm; bắt được mã thì co lại khoá vào mã và loé sáng. */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-8" aria-hidden="true">
              <div
                className={`relative h-full w-full max-h-[240px] max-w-[240px] transition-transform duration-300 ${locked ? 'scale-[0.82]' : 'animate-[fs-breathe_2.4s_ease-in-out_infinite]'}`}
              >
                {['left-0 top-0 rounded-tl-md border-l-[3px] border-t-[3px]', 'right-0 top-0 rounded-tr-md border-r-[3px] border-t-[3px]', 'bottom-0 left-0 rounded-bl-md border-b-[3px] border-l-[3px]', 'bottom-0 right-0 rounded-br-md border-b-[3px] border-r-[3px]'].map((pos) => (
                  <span key={pos} className={`absolute h-7 w-7 ${pos} ${locked ? 'border-[#4ade80]' : 'border-white'} transition-colors`} />
                ))}
                {!locked && <span className="animate-zen-scan absolute inset-x-2 top-0 h-0.5 rounded-full bg-white/80 shadow-[0_0_14px_rgba(255,255,255,0.9)]" />}
              </div>
            </div>
            {locked && <div className="pointer-events-none absolute inset-0 animate-[fs-flash_480ms_ease-out_both] bg-white" aria-hidden="true" />}
            {locked && <p role="status" className="sr-only">Đã đọc được mã QR</p>}

            {status.kind === 'starting' && (
              <div
                className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[var(--fs-carbon)]/80 px-4 text-center text-base font-medium text-[var(--fs-ink-inverse)]"
                aria-live="polite"
              >
                <LoaderCircle className="h-6 w-6 animate-spin text-white" aria-hidden="true" />
                <span>Đang mở máy ảnh…</span>
              </div>
            )}
          </div>
        )}

        {status.kind === 'paused' && (
          <div className="mt-4 rounded-[var(--fs-radius-card)] border border-[var(--fs-border-subtle)] bg-[var(--fs-surface-subtle)] p-4">
            <p className="text-base leading-relaxed text-[var(--fs-ink-base)]">
              Máy ảnh đã tạm tắt khi bạn chuyển sang ứng dụng khác để tiết kiệm pin và bảo vệ riêng tư.
            </p>
            <button
              type="button"
              onClick={() => {
                cancelCameraRequestRef.current?.();
                setRetryNonce((n) => n + 1);
              }}
              className="pressable zen-focus mt-3 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[var(--fs-radius-control)] bg-[var(--fs-brand)] px-4 text-base font-bold text-[var(--fs-on-brand)] hover:bg-[var(--fs-brand-hover)]"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Mở lại máy ảnh
            </button>
          </div>
        )}

        {isFallback && (
          <div
            role="status"
            aria-live="polite"
            className="mt-4 rounded-[var(--fs-radius-card)] border border-[var(--fs-border-subtle)] bg-[var(--fs-surface-subtle)] p-4"
          >
            <div className="flex items-start gap-3">
              <Camera className="mt-0.5 h-5 w-5 shrink-0 text-[var(--fs-warn)]" aria-hidden="true" />
              <p className="text-base leading-relaxed text-[var(--fs-ink-strong)]">{status.message}</p>
            </div>
          </div>
        )}

        {uploadError && (
          <p role="alert" className="mt-3 text-base font-medium leading-snug text-[var(--fs-danger-ink)]">
            {uploadError}
          </p>
        )}

        <div className="mt-4 grid gap-2.5">
          <button
            type="button"
            disabled={uploadBusy}
            onClick={() => fileInputRef.current?.click()}
            className={`pressable zen-focus inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[var(--fs-radius-control)] px-5 text-base disabled:opacity-55 ${
              isFallback
                ? 'bg-[var(--fs-brand)] font-bold text-[var(--fs-on-brand)] hover:bg-[var(--fs-brand-hover)]'
                : 'border border-[var(--fs-border-strong)] bg-[var(--fs-surface)] font-semibold text-[var(--fs-ink-strong)] hover:bg-[var(--fs-surface-subtle)]'
            }`}
          >
            {uploadBusy ? (
              <>
                <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" />
                <span>Đang đọc mã QR từ ảnh…</span>
              </>
            ) : (
              <>
                <ImagePlus className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>Chọn ảnh mã QR</span>
              </>
            )}
          </button>

          <Link
            href={MANUAL_CHECK_PATH}
            onClick={(e) => {
              const currentPath =
                pathname ?? (typeof window !== 'undefined' ? window.location.pathname : null);
              const action = planManualCheckLinkClick(currentPath, e, MANUAL_CHECK_PATH);
              if (action.preventDefault) {
                e.preventDefault();
              }
              closeWithPlan(action.focusPlan);
            }}
            className="zen-focus inline-flex min-h-[48px] items-center justify-center text-base font-medium text-[var(--fs-ink-muted)] underline underline-offset-4 hover:text-[var(--fs-ink-strong)]"
          >
            Hoặc dán nội dung / tải ảnh tại tab Kiểm tra
          </Link>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPT_QR_IMAGE}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            void handleUploadQrImage(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </div>
    </div>
  );
}
