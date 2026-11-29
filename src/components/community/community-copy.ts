/**
 * Nhãn và câu chữ cố định của bảng tin cộng đồng — lời thường (DESIGN.md, ràng buộc chung).
 * Mọi màn cộng đồng dùng nguyên văn các nhãn ở đây; không tự chế nhãn khác.
 */
import type { PostStatus, QuickReplyCode, RejectReason } from '@/shared/types';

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

export const PENDING_NOTE = 'Bài của bạn đang chờ chuyên viên xem — chỉ bạn thấy bài này.';

export const PENDING_COMMENT_LABEL = 'Bình luận đang chờ duyệt — chỉ bạn thấy.';

/** Chỗ trống tóm tắt AI — Task 14 điền nội dung, ẩn khi chưa có tóm tắt. */
export const AI_SUMMARY_LABEL = 'Mọi người đang nói gì';

export const AI_SUMMARY_NOTE = 'AI tóm tắt';

/** Khoá bản nháp trên sessionStorage: màn kết quả ghi, trang chủ đọc khi có `?soan-canh-bao=1`. */
export const COMPOSER_PREFILL_KEY = 'finshield:composer-prefill';
