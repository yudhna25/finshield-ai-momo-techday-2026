export type QrDecoderKind = 'barcode-detector' | 'jsqr' | 'upload-only';

export interface QrCameraEnv {
  hasMediaDevices: boolean;
  hasBarcodeDetector: boolean;
  isSecureContext: boolean;
}

/** Khớp giới hạn `AnalyzeRequestSchema.qrPayload` (tối đa 2048 ký tự). */
export const MAX_QR_PAYLOAD_LENGTH = 2048;

/** Tần suất giải mã khung hình (~8 lần/giây) để nhẹ pin trên điện thoại phổ thông. */
export const QR_SCAN_INTERVAL_MS = 125;

/** Cạnh tối đa khi vẽ khung hình camera ra canvas để giải mã bằng jsQR. */
export const QR_FRAME_MAX_DIMENSION = 720;

/**
 * Chọn bộ giải mã QR phù hợp với trình duyệt hiện tại:
 * - Thiếu HTTPS (`!isSecureContext`) hoặc thiết bị không có `mediaDevices.getUserMedia` → `'upload-only'`.
 * - Có `BarcodeDetector` (Chrome/Edge/Android) → `'barcode-detector'`.
 * - Có camera nhưng không có `BarcodeDetector` (iOS Safari, Firefox) → `'jsqr'`.
 */
export function pickDecoder(env: QrCameraEnv): QrDecoderKind {
  if (!env.isSecureContext || !env.hasMediaDevices) {
    return 'upload-only';
  }
  return env.hasBarcodeDetector ? 'barcode-detector' : 'jsqr';
}

export function detectQrCameraEnv(): QrCameraEnv {
  if (typeof window === 'undefined') {
    return { hasMediaDevices: false, hasBarcodeDetector: false, isSecureContext: false };
  }
  const hasMediaDevices = Boolean(
    typeof navigator !== 'undefined' &&
      navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === 'function',
  );
  const hasBarcodeDetector =
    typeof (globalThis as { BarcodeDetector?: unknown }).BarcodeDetector === 'function';
  return {
    hasMediaDevices,
    hasBarcodeDetector,
    isSecureContext: Boolean(window.isSecureContext),
  };
}

/**
 * Tạo đường dẫn sang màn Kiểm tra (`/kiem-tra?qr=...`).
 * Cắt khoảng trắng đầu/cuối; từ chối chuỗi rỗng hoặc vượt quá 2048 ký tự.
 */
export function checkHrefForPayload(payload: string): string {
  const trimmed = payload.trim();
  if (!trimmed) {
    throw new Error('Mã QR không có nội dung để kiểm tra.');
  }
  if (trimmed.length > MAX_QR_PAYLOAD_LENGTH) {
    throw new Error(`Nội dung mã QR quá dài (vượt quá ${MAX_QR_PAYLOAD_LENGTH} ký tự).`);
  }
  return `/kiem-tra?qr=${encodeURIComponent(trimmed)}`;
}

/** Dừng toàn bộ track của luồng camera (dùng khi đóng sheet hoặc tab bị ẩn). */
export function stopMediaStream(
  stream: { getTracks(): Array<{ stop(): void }> } | null | undefined,
): void {
  if (!stream) return;
  for (const track of stream.getTracks()) {
    try {
      track.stop();
    } catch {
      // Bỏ qua lỗi dừng track đã đóng.
    }
  }
}

/** Thông báo lỗi camera bằng tiếng Việt lời thường, luôn chỉ sang cách chọn ảnh mã QR. */
export function describeCameraError(err: unknown): string {
  const name = err instanceof Error ? err.name : '';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return 'Trình duyệt chưa được cấp quyền mở máy ảnh. Bạn có thể chọn ảnh mã QR có sẵn trong máy để kiểm tra ngay.';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'Không tìm thấy máy ảnh trên thiết bị này. Bạn có thể chọn ảnh mã QR có sẵn trong máy.';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return 'Máy ảnh đang được ứng dụng khác sử dụng. Hãy đóng ứng dụng đó hoặc chọn ảnh mã QR từ thư viện.';
  }
  return 'Chưa mở được máy ảnh lúc này. Bạn có thể chọn ảnh mã QR từ thư viện để kiểm tra ngay.';
}
