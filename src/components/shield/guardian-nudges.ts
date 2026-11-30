/**
 * "Lời nhắn nhanh" người thân gửi tới màn hình người gửi khi KHÔNG gọi điện được
 * (thường vì kẻ gian đang giữ máy người gửi).
 *
 * Chỉ có các câu soạn sẵn, KHÔNG cho gõ tự do và KHÔNG có câu nào trấn an:
 * nếu kẻ gian là người đang cầm link, chúng cũng không dùng được kênh này để nói "cứ chuyển đi".
 * Máy chủ chỉ lưu mã câu; chữ hiển thị được dựng ở trình duyệt.
 */
export const GUARDIAN_NUDGE_CODES = ['HANG_UP_CALL_ME', 'STOP_COMING_OVER', 'CHECK_ZALO', 'CALL_BANK_NOW'] as const;
export type GuardianNudgeCode = (typeof GUARDIAN_NUDGE_CODES)[number];

export interface GuardianNudge {
  code: GuardianNudgeCode;
  sentAt: string;
}

/**
 * Sự kiện nội bộ (không phải nút bấm): người thân NÂNG từ "Tôi đã gọi nói chuyện" lên "Khuyên DỪNG".
 * Lưu chung kho với lời nhắn vì bảng guardian_requests chỉ cho trả lời 1 lần. Không bao giờ có chiều ngược lại.
 */
export const ESCALATED_STOP_CODE = 'ESCALATED_STOP' as const;
export type GuardianStoredCode = GuardianNudgeCode | typeof ESCALATED_STOP_CODE;

export interface StoredGuardianEvent {
  code: GuardianStoredCode;
  sentAt: string;
}

/** Giới hạn để kênh này không bị dùng để spam màn hình người gửi. */
export const NUDGE_MIN_INTERVAL_MS = 3_000;
export const NUDGE_MAX_PER_LINK = 20;

export function isGuardianNudgeCode(value: unknown): value is GuardianNudgeCode {
  return typeof value === 'string' && (GUARDIAN_NUDGE_CODES as readonly string[]).includes(value);
}

/** Chữ hiện TO trên màn hình người gửi. */
export function nudgeTextForSender(code: GuardianNudgeCode, guardianName: string): string {
  switch (code) {
    case 'HANG_UP_CALL_ME':
      return `Tắt cuộc gọi với người lạ ngay, rồi gọi lại cho ${guardianName}!`;
    case 'STOP_COMING_OVER':
      return `Đừng chuyển tiền! ${guardianName} đang tới chỗ bạn.`;
    case 'CHECK_ZALO':
      return `Mở Zalo/Messenger, ${guardianName} đang nhắn cho bạn.`;
    case 'CALL_BANK_NOW':
      return 'Nếu đã lỡ chuyển: gọi ngay tổng đài ngân hàng của bạn để yêu cầu phong tỏa.';
  }
}

/** Nhãn nút trên trang người thân. */
export function nudgeButtonLabel(code: GuardianNudgeCode): string {
  switch (code) {
    case 'HANG_UP_CALL_ME':
      return '“Cúp máy ngay, gọi lại cho tôi”';
    case 'STOP_COMING_OVER':
      return '“Đừng chuyển, tôi đang tới”';
    case 'CHECK_ZALO':
      return '“Mở Zalo, tôi đang nhắn”';
    case 'CALL_BANK_NOW':
      return '“Lỡ chuyển rồi thì gọi ngân hàng phong tỏa”';
  }
}
