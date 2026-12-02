import type { AnalyzeRequest } from '@/shared/types';
import type { PreparedImage } from './ImageCompressor';

export interface ShieldFormValues {
  content: string;
  amountVnd: string;
  recipientName: string;
  recipientAccount: string;
  isOnSuspiciousCall: boolean;
  /** Ảnh đã xử lý xong trên trình duyệt (null nếu chưa chọn ảnh). */
  image: PreparedImage | null;
  additionalImages?: PreparedImage[];
}

export const EMPTY_FORM: ShieldFormValues = {
  content: '',
  amountVnd: '',
  recipientName: '',
  recipientAccount: '',
  isOnSuspiciousCall: false,
  image: null,
};

const URL_REGEX = /\b((?:https?:\/\/|www\.)[^\s<>"']+|[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|vn|net|org|xyz|top|info|online|site|link|app|apk|example|io|cc|me|tk)(?:\/[^\s<>"']*)?)/i;

/** Chuỗi VietQR/EMVCo luôn bắt đầu bằng "000201" (Payload Format Indicator). */
export function looksLikeVietQr(value: string): boolean {
  return /^000201\d{2}/.test(value.trim());
}

/**
 * Địa chỉ email: phần sau "@" là tên miền thư (gmail.com...), không phải đường link cần soi.
 * Không áp dụng khi "@" nằm trong link (vd "https://momo.vn@evil.example" — mẹo giả mạo kinh điển).
 */
const EMAIL_REGEX = /(?<![^\s<>"'(),;:])[^\s@<>"'(),;:/]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+/gi;

export function extractFirstUrl(value: string): string | undefined {
  const match = value.replace(EMAIL_REGEX, ' ').match(URL_REGEX);
  return match?.[1]?.replace(/[.,;:!?)\]]+$/, '');
}

const UNIT_MULTIPLIER: Record<string, number> = {
  k: 1_000,
  nghìn: 1_000,
  ngàn: 1_000,
  tr: 1_000_000,
  triệu: 1_000_000,
  m: 1_000_000,
  tỷ: 1_000_000_000,
  tỉ: 1_000_000_000,
};
const UNIT_PATTERN = 'k|nghìn|ngàn|triệu|tr|m|tỷ|tỉ';

/**
 * Đọc số tiền theo cách người Việt hay gõ:
 * "15.000.000", "15,000,000đ", "15tr" -> 15000000; "1,5 triệu" -> 1500000;
 * "250k", "250 nghìn" -> 250000; "2tr5" -> 2500000; "1k5" -> 1500; "3 tỷ" -> 3000000000.
 */
export function parseAmountVnd(value: string): number | undefined {
  const raw = value
    .trim()
    .toLowerCase()
    .normalize('NFC')
    .replace(/\s*(đồng|vnđ|vnd|đ)$/, '');
  if (!raw) return undefined;

  // "2tr5", "2tr500", "1k5": phần sau đơn vị là các chữ số tiếp theo (5 -> 500 nghìn khi là "tr").
  const compound = raw.match(new RegExp(`^(\\d+)\\s*(${UNIT_PATTERN})\\s*(\\d{1,3})$`));
  if (compound) {
    const unit = UNIT_MULTIPLIER[compound[2]];
    const tail = Number(compound[3].padEnd(3, '0')) * (unit / 1000);
    return Number(compound[1]) * unit + tail;
  }

  // "15tr", "1,5 triệu", "250k", "3 tỷ"
  const withUnit = raw.match(new RegExp(`^(\\d+(?:[.,]\\d+)?)\\s*(${UNIT_PATTERN})$`));
  if (withUnit) {
    const amount = Math.round(Number(withUnit[1].replace(',', '.')) * UNIT_MULTIPLIER[withUnit[2]]);
    return amount > 0 ? amount : undefined;
  }

  if (/[a-zà-ỹ]/i.test(raw)) return undefined; // có chữ mà không phải đơn vị quen thuộc -> không đoán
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

  if (values.image && values.additionalImages?.length) {
    req.images = [values.image, ...values.additionalImages].map(image => ({
      imageBase64: image.imageBase64,
      clientImageMeta: image.clientImageMeta,
      qrPayload: image.decodedQrPayload && image.decodedQrPayload.length <= 2048 ? image.decodedQrPayload : undefined,
    }));
  } else if (values.image) {
    req.imageBase64 = values.image.imageBase64;
    req.clientImageMeta = values.image.clientImageMeta;
    // Mã QR đọc được trong ảnh được gửi kèm để tầng lọc nhanh kiểm tra ngay.
    const qr = values.image.decodedQrPayload;
    if (qr && !req.qrPayload) {
      req.qrPayload = qr;
      if (/^https?:\/\//i.test(qr) && !req.url) req.url = qr;
      req.channel = 'QR_SCAN';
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

export function withCharityCheck(request: AnalyzeRequest, bank: string): AnalyzeRequest {
  return {
    ...request,
    channel: 'CHARITY_CHECK',
    ...(bank && bank !== 'OTHER' ? { bankCode: bank } : {}),
  };
}

/**
 * Điền lại ô nhập từ một tình huống mẫu, gồm cả đường link / chuỗi QR của mẫu
 * (nếu chưa có trong đoạn chat) để người dùng thấy đúng thứ đã được kiểm tra
 * và bấm "Kiểm tra ngay" lại vẫn ra cùng loại kết quả.
 */
export function presetToForm(request: AnalyzeRequest): ShieldFormValues {
  const text = request.text?.trim() ?? '';
  const extras = [request.url, request.qrPayload]
    .map((v) => v?.trim())
    .filter((v): v is string => Boolean(v) && !text.includes(v as string));
  const uniqueExtras = [...new Set(extras)];

  let content: string;
  if (!text) {
    content = uniqueExtras[0] ?? '';
  } else if (uniqueExtras.length > 0 && !looksLikeVietQr(uniqueExtras[0])) {
    content = `${text}\n${uniqueExtras.join('\n')}`;
  } else {
    content = text;
  }

  return {
    content,
    amountVnd: request.amountVnd ? request.amountVnd.toLocaleString('vi-VN') : '',
    recipientName: request.recipientName ?? '',
    recipientAccount: request.recipientAccount ?? '',
    isOnSuspiciousCall: Boolean(request.isOnSuspiciousCall),
    image: null,
  };
}

export function hasAnalyzableInput(values: ShieldFormValues): boolean {
  return Boolean(values.content.trim() || values.recipientAccount.replace(/\s/g, '') || values.image);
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
