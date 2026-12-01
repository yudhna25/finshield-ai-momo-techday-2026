/**
 * Nhãn và câu chữ cố định của bảng tin cộng đồng — lời thường (DESIGN.md, ràng buộc chung).
 * Mọi màn cộng đồng dùng nguyên văn các nhãn ở đây; không tự chế nhãn khác.
 */
import type { FlagReason, PostSeverity, PostStatus, QuickReplyCode, RejectReason } from '@/shared/types';

export const SEVERITY_LABEL: Record<PostSeverity, string> = {
  DISCUSSION: 'Thảo luận',
  WARNING: 'Cảnh báo',
  SERIOUS: 'Nghiêm trọng',
};

export const SEVERITY_HINT: Record<PostSeverity, string> = {
  DISCUSSION: 'Hỏi đáp, chia sẻ kinh nghiệm',
  WARNING: 'Gặp chiêu lừa, chưa mất tiền',
  SERIOUS: 'Đã mất tiền hoặc đang bị lừa',
};

/** Nhãn mức độ trên thẻ bài: Thảo luận xám, Cảnh báo vàng, Nghiêm trọng đỏ. */
export const SEVERITY_TONE: Record<PostSeverity, string> = {
  DISCUSSION: 'border-[var(--fs-border-subtle)] text-[var(--fs-ink-muted)]',
  WARNING: 'border-[var(--fs-warn-border)] bg-[var(--fs-warn-soft)] text-[var(--fs-warn-ink)]',
  SERIOUS: 'border-[var(--fs-danger-border)] bg-[var(--fs-danger-soft)] text-[var(--fs-danger-ink)]',
};

export const FLAG_REASON_LABEL: Record<FlagReason, string> = {
  FALSE_INFO: 'Thông tin sai sự thật',
  PERSONAL_DATA: 'Lộ thông tin cá nhân',
  ABUSE: 'Xúc phạm, công kích người khác',
  SPAM: 'Quảng cáo, spam',
  OTHER: 'Lý do khác',
};

export const STATUS_LABEL: Record<PostStatus, string> = {
  UNVERIFIED: 'Chưa xác minh',
  VERIFIED: 'Đã xác minh',
  PENDING_REVIEW: 'Chờ duyệt',
  REJECTED: 'Bị từ chối',
  HIDDEN: 'Đã ẩn',
};

export const SEED_LABEL = 'Bài mẫu';

export const QUICK_REPLY_LABEL: Record<QuickReplyCode, string> = {
  SAME_CALL: 'Tôi cũng bị gọi y hệt',
  SAME_MESSAGE: 'Tôi cũng nhận tin nhắn này',
  ALMOST_LOST: 'Tôi suýt mất tiền',
  LOST_MONEY: 'Tôi đã mất tiền',
  THANKS: 'Cảm ơn đã cảnh báo',
};

export const REJECT_REASON_LABEL: Record<RejectReason, string> = {
  NO_EVIDENCE: 'Thiếu bằng chứng',
  PERSONAL_DATA: 'Còn thông tin cá nhân',
  NOT_SCAM: 'Không phải lừa đảo',
  DUPLICATE: 'Trùng với bài khác',
};

export const COMPOSER_PLACEHOLDER = 'Bạn vừa gặp chiêu lừa nào? Đăng cảnh báo…';

export const EMPTY_FEED_TEXT = 'Chưa có cảnh báo nào. Hãy là người đầu tiên cảnh báo cộng đồng.';

export const AGREE_LABEL = 'Đồng tình';

export const AGREED_LABEL = 'Bạn đã đồng tình';

export const COMMENT_BOX_PLACEHOLDER = 'Viết bình luận ngắn gọn…';

export const PENDING_NOTE = 'Bài của bạn đang chờ chuyên viên xem, chỉ bạn thấy bài này.';

export const PENDING_COMMENT_LABEL = 'Bình luận đang chờ duyệt, chỉ bạn thấy.';

/** Chỗ trống tóm tắt AI — Task 14 điền nội dung, ẩn khi chưa có tóm tắt. */
export const AI_SUMMARY_LABEL = 'Mọi người đang nói gì';

export const AI_SUMMARY_NOTE = 'AI tóm tắt';

/** Model output selects only these codes; all visible summary text belongs to the application. */
export const SUMMARY_THEME_COPY = {
  SIMILAR_EXPERIENCES: 'Thảo luận nhắc đến những trải nghiệm tương tự.',
  PAYMENT_PRESSURE: 'Một số bình luận nhắc đến việc bị thúc giục chuyển tiền.',
  SUSPICIOUS_CONTACT: 'Thảo luận nhắc đến cuộc gọi hoặc tin nhắn đáng ngờ.',
  CAUTION_SHARED: 'Các bình luận chia sẻ sự thận trọng khi chuyển tiền.',
  THANKS: 'Một số bình luận gửi lời cảm ơn vì cảnh báo.',
} as const;

export function validateSummaryCopy(raw: unknown): string | undefined {
  if (typeof raw !== 'string' || raw.length > 800) return undefined;
  const lines = raw.split('\n');
  const allowed: readonly string[] = Object.values(SUMMARY_THEME_COPY);
  return lines.length >= 1 && lines.length <= 3 && new Set(lines).size === lines.length
    && lines.every((line) => allowed.includes(line)) ? lines.join('\n') : undefined;
}

/** Khoá bản nháp trên sessionStorage: màn kết quả ghi, trang chủ đọc khi có `?soan-canh-bao=1`. */
export const COMPOSER_PREFILL_KEY = 'finshield:composer-prefill';
