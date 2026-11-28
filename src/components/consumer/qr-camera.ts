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

export const MANUAL_CHECK_PATH = '/kiem-tra';
export const MANUAL_CHECK_INPUT_SELECTOR = 'textarea[data-manual-check-input="true"]:not([disabled])';

export type QrCloseFocusPlan = 'restore-opener' | 'focus-manual-input' | 'skip-restore';

export interface ManualLinkClickEventLike {
  defaultPrevented?: boolean;
  button?: number;
  metaKey?: boolean;
  ctrlKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
  nativeEvent?: { which?: number } | null;
  currentTarget?: {
    getAttribute?(name: string): string | null;
    hasAttribute?(name: string): boolean;
  } | null;
}

export interface ManualLinkActionResult {
  focusPlan: QrCloseFocusPlan;
  preventDefault: boolean;
}

export function normalizePathname(pathname: string | null | undefined): string {
  if (!pathname) return '/';
  const trimmed = pathname.replace(/\/+$/, '');
  return trimmed || '/';
}

/**
 * Khớp điều kiện bỏ qua điều hướng nội trang của `next/link`:
 * khi người dùng Ctrl/Cmd/Shift/Alt+click, bấm chuột giữa, có `target !== "_self"`, `download` hoặc `defaultPrevented`,
 * trình duyệt tự xử lý (ví dụ mở tab mới) và tab hiện tại KHÔNG chuyển trang.
 */
export function isModifiedLinkClick(event: ManualLinkClickEventLike): boolean {
  if (event.defaultPrevented) return true;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return true;
  if (typeof event.button === 'number' && event.button !== 0) return true;
  if (event.nativeEvent?.which === 2) return true;
  const target = event.currentTarget?.getAttribute?.('target');
  if (target && target !== '_self') return true;
  if (event.currentTarget?.hasAttribute?.('download')) return true;
  return false;
}

/**
 * Quyết định hướng trả focus khi người dùng chọn lối nhập tay "Hoặc dán nội dung / tải ảnh tại tab Kiểm tra":
 * - Bấm có phím bổ trợ / mở tab mới: không chặn mặc định, trả focus về nút mở hộp QR ở tab hiện tại.
 * - Đang ở sẵn `/kiem-tra`: chặn điều hướng thừa, đóng hộp và đặt focus vào ô nhập tay (hoặc trả về nút mở nếu ô nhập chưa hiện).
 * - Đang ở trang khác: cho phép Next.js chuyển sang `/kiem-tra` và không kéo focus ngược về nút mở của trang cũ.
 */
export function planManualCheckLinkClick(
  currentPathname: string | null | undefined,
  event: ManualLinkClickEventLike,
  targetPath: string = MANUAL_CHECK_PATH,
): ManualLinkActionResult {
  if (isModifiedLinkClick(event)) {
    return { focusPlan: 'restore-opener', preventDefault: false };
  }
  if (normalizePathname(currentPathname) === normalizePathname(targetPath)) {
    return { focusPlan: 'focus-manual-input', preventDefault: true };
  }
  return { focusPlan: 'skip-restore', preventDefault: false };
}

export function findManualCheckInput(
  doc: Pick<Document, 'querySelector'>,
): HTMLElement | null {
  const el = doc.querySelector<HTMLElement>(MANUAL_CHECK_INPUT_SELECTOR);
  if (!el) return null;
  if (el.isConnected === false) return null;
  if (el.hidden === true) return null;
  if (el.getAttribute?.('aria-hidden') === 'true') return null;
  if (el.getAttribute?.('tabindex') === '-1') return null;
  if (typeof el.closest === 'function' && (el.closest('[aria-hidden="true"]') || el.closest('[hidden]'))) {
    return null;
  }
  if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
    try {
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') return null;
    } catch {
      // Ignore synthetic elements in unit tests.
    }
  }
  if (typeof el.focus !== 'function') return null;
  return el;
}

export function resolveQrCloseFocusTarget(
  plan: QrCloseFocusPlan,
  previouslyFocused: HTMLElement | null,
  doc: Pick<Document, 'querySelector'>,
): HTMLElement | null {
  if (plan === 'skip-restore') {
    return null;
  }
  if (plan === 'focus-manual-input') {
    return findManualCheckInput(doc) ?? previouslyFocused;
  }
  return previouslyFocused;
}
