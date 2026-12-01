/**
 * Dòng đánh dấu "người gửi đang nghe điện thoại với người lạ" trong `riskSummary`.
 * Bảng guardian_requests chưa có cột riêng, nên máy chủ ghi đúng câu này thành 1 dòng
 * và trang người thân nhận ra nó để hiện thành khung cảnh báo nổi bật (không phải gạch đầu dòng).
 * TODO(lane-3): khi thêm cột `sender_on_call` thì bỏ quy ước này.
 */
export const ON_CALL_SUMMARY_LINE = 'Người gửi đang nghe điện thoại với người lạ';

/** "vừa xong" / "5 phút trước" / "2 giờ trước". */
export function describeAgo(iso: string, now: number): string {
  const minutes = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60_000));
  return minutes < 1 ? 'vừa xong' : minutes < 60 ? `${minutes} phút trước` : `${Math.floor(minutes / 60)} giờ trước`;
}

/** "Gửi lúc 14:32 · 5 phút trước" — người thân cần biết tin này mới hay đã cũ. */
export function describeSentTime(createdAt: string, now: number, timeZone?: string): string {
  const clock = new Date(createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone });
  return `Gửi lúc ${clock} · ${describeAgo(createdAt, now)}`;
}

export interface GuardianMessageInput {
  guardianName: string;
  senderAlias: string;
  amountVnd: number;
  verificationCode: string;
  url: string;
}

/**
 * Tin nhắn gửi kèm link, viết như người thật nói và đặt việc GỌI ĐIỆN lên trước:
 * tin nhắn mang thương hiệu + link lạ trông rất giống chính trò lừa đảo.
 */
export function buildGuardianMessage(link: GuardianMessageInput): string {
  const amount = link.amountVnd > 0 ? `${link.amountVnd.toLocaleString('vi-VN')}đ` : 'tiền';
  return (
    `${link.guardianName} ơi, ${link.senderAlias} sắp chuyển ${amount} mà thấy nghi bị lừa, ` +
    `gọi cho ${link.senderAlias} ngay nhé. Cặp từ đối chiếu: ${link.verificationCode}. Chi tiết ở đây: ${link.url}`
  );
}
