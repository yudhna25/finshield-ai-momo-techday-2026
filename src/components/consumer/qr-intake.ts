import { EMPTY_FORM, buildAnalyzeRequest, type ShieldFormValues } from './build-request';
import type { AnalyzeRequest } from '@/shared/types';

export const MAX_QR_INTAKE_LENGTH = 2048;

export interface QrIntakeTracker {
  activeQueryPayload: string | null;
}

export interface QrIntakeSubmission {
  nextForm: ShieldFormValues;
  request: AnalyzeRequest;
}

export interface QrQueryIntakeResult extends QrIntakeSubmission {
  shouldStripQuery: true;
}

export function createQrIntakeTracker(): QrIntakeTracker {
  return { activeQueryPayload: null };
}

/**
 * Xây dựng form và AnalyzeRequest từ chuỗi QR mới nhận qua `?qr=...`,
 * giữ nguyên trạng thái cờ `isOnSuspiciousCall` (bật/tắt) trên màn Kiểm tra đang mở (I1).
 */
export function buildQrIntakeSubmission(
  rawQr: string,
  currentForm: Pick<ShieldFormValues, 'isOnSuspiciousCall'>,
  clientSessionId?: string,
): QrIntakeSubmission | null {
  const trimmed = rawQr.trim();
  if (!trimmed || trimmed.length > MAX_QR_INTAKE_LENGTH) return null;

  const nextForm: ShieldFormValues = {
    ...EMPTY_FORM,
    content: trimmed,
    isOnSuspiciousCall: Boolean(currentForm.isOnSuspiciousCall),
  };

  const request = buildAnalyzeRequest(nextForm, clientSessionId);
  if (!request.qrPayload) {
    request.qrPayload = trimmed;
    request.channel = 'QR_SCAN';
  }
  return { nextForm, request };
}

/**
 * Xoá tham số `qr` khỏi đường dẫn sau khi tiếp nhận để tiêu thụ sự kiện quét (I2),
 * đồng thời giữ nguyên các tham số query khác nếu có.
 */
export function stripQrQueryFromUrl(
  pathname: string,
  searchParams: Pick<URLSearchParams, 'toString'> | string,
): string {
  const raw = typeof searchParams === 'string' ? searchParams : searchParams.toString();
  const params = new URLSearchParams(raw);
  params.delete('qr');
  const qs = params.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

/**
 * Điều phối nhận query `?qr=...` trên `/kiem-tra`:
 * - Một lần nhận query chỉ sinh đúng 1 lượt kiểm tra (chống chạy đúp khi effect re-run trước lúc URL kịp xoá `?qr=`).
 * - Khi `?qr=` đã được tiêu thụ (`null`) hoặc người dùng bấm "Kiểm tra nội dung khác",
 *   quét lại cùng một mã `A` sẽ sinh lượt kiểm tra mới.
 */
export function consumeQrQueryParam(
  tracker: QrIntakeTracker,
  qrParam: string | null | undefined,
  currentForm: Pick<ShieldFormValues, 'isOnSuspiciousCall'>,
  clientSessionId?: string,
): QrQueryIntakeResult | null {
  const trimmed = qrParam?.trim() ?? '';
  if (!trimmed) {
    tracker.activeQueryPayload = null;
    return null;
  }
  if (trimmed.length > MAX_QR_INTAKE_LENGTH) {
    return null;
  }
  if (tracker.activeQueryPayload === trimmed) {
    return null;
  }

  const built = buildQrIntakeSubmission(trimmed, currentForm, clientSessionId);
  if (!built) return null;

  tracker.activeQueryPayload = trimmed;
  return { ...built, shouldStripQuery: true };
}

export function resetQrIntakeTracker(tracker: QrIntakeTracker): void {
  tracker.activeQueryPayload = null;
}
