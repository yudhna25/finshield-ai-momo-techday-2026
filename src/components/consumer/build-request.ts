import type { AnalyzeRequest } from '@/shared/types';

export interface ShieldFormValues {
  content: string;
  amountVnd: string;
  recipientName: string;
  recipientAccount: string;
  isOnSuspiciousCall: boolean;
}

export const EMPTY_FORM: ShieldFormValues = {
  content: '',
  amountVnd: '',
  recipientName: '',
  recipientAccount: '',
  isOnSuspiciousCall: false,
};

const URL_REGEX = /\b((?:https?:\/\/|www\.)[^\s<>"']+|[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|vn|net|org|xyz|top|info|online|site|link|app|apk|example|io|cc|me|tk)(?:\/[^\s<>"']*)?)/i;

/** Chuỗi VietQR/EMVCo luôn bắt đầu bằng "000201" (Payload Format Indicator). */
export function looksLikeVietQr(value: string): boolean {
  return /^000201\d{2}/.test(value.trim());
}

export function extractFirstUrl(value: string): string | undefined {
  const match = value.match(URL_REGEX);
  return match?.[1]?.replace(/[.,;:!?)\]]+$/, '');
}

/** "15.000.000", "15,000,000đ", "15tr" -> 15000000 */
export function parseAmountVnd(value: string): number | undefined {
  const raw = value.trim().toLowerCase();
  if (!raw) return undefined;
  const million = raw.match(/^(\d+(?:[.,]\d+)?)\s*(tr|triệu)$/);
  if (million) return Math.round(Number(million[1].replace(',', '.')) * 1_000_000);
  const digits = raw.replace(/[^\d]/g, '');
  if (!digits) return undefined;
  const amount = Number(digits);
  return Number.isFinite(amount) && amount > 0 ? amount : undefined;
}

/**
 * Chuyển nội dung người dùng nhập ở ô duy nhất thành `AnalyzeRequest`:
 * tự nhận ra chuỗi VietQR, đường link, và gắn thông tin giao dịch nếu có.
 */
export function buildAnalyzeRequest(values: ShieldFormValues, clientSessionId?: string): AnalyzeRequest {
  const content = values.content.trim();
  const amountVnd = parseAmountVnd(values.amountVnd);
  const recipientAccount = values.recipientAccount.replace(/\s/g, '') || undefined;
  const recipientName = values.recipientName.trim() || undefined;

  const req: AnalyzeRequest = { channel: 'UNIVERSAL', clientSessionId };

  if (content) {
    if (looksLikeVietQr(content)) {
      req.channel = 'QR_SCAN';
      req.qrPayload = content;
    } else {
      req.text = content;
      const url = extractFirstUrl(content);
      if (url) req.url = url;
      req.channel = url && content === url ? 'UNIVERSAL' : 'CHAT_CHECK';
    }
  }

  if (amountVnd !== undefined || recipientAccount || recipientName) {
    // Chuỗi QR vẫn là kênh chính nếu có; còn lại coi là kiểm tra trước khi chuyển tiền.
    if (!req.qrPayload) req.channel = 'TRANSFER';
    req.amountVnd = amountVnd;
    req.recipientAccount = recipientAccount;
    req.recipientName = recipientName;
  }

  if (values.isOnSuspiciousCall) req.isOnSuspiciousCall = true;
  return req;
}

export function hasAnalyzableInput(values: ShieldFormValues): boolean {
  return Boolean(values.content.trim() || values.recipientAccount.replace(/\s/g, ''));
}

const SESSION_KEY = 'finshield.clientSessionId';

/** Mã phiên ẩn danh, chỉ để gom tín hiệu — không chứa thông tin cá nhân. */
export function getOrCreateClientSessionId(): string | undefined {
  try {
    const existing = window.localStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const created = `cs-${crypto.randomUUID()}`;
    window.localStorage.setItem(SESSION_KEY, created);
    return created;
  } catch {
    return undefined;
  }
}
