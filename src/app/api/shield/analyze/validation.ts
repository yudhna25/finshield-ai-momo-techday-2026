const FIELD_MESSAGES_VI: Record<string, string> = {
  text: 'Nội dung quá dài (tối đa 8.000 ký tự). Hãy rút gọn đoạn tin nhắn.',
  url: 'Đường link quá dài hoặc không hợp lệ.',
  qrPayload: 'Chuỗi mã QR quá dài hoặc không hợp lệ.',
  amountVnd: 'Số tiền không hợp lệ.',
  recipientName: 'Tên người nhận quá dài.',
  recipientAccount: 'Số tài khoản không hợp lệ.',
  images: 'Chỉ nhận tối đa 10 ảnh JPG, PNG hoặc WebP. Hãy bớt ảnh nếu tổng dung lượng quá lớn.',
  imageBase64: 'Ảnh không hợp lệ hoặc quá lớn. Chỉ nhận ảnh JPG, PNG hoặc WebP.',
  clientImageMeta: 'Thông tin ảnh không hợp lệ.',
  channel: 'Loại kiểm tra không hợp lệ.',
};

/** Trả về thông báo tiếng Việt đúng với trường bị lỗi đầu tiên. */
export function describeValidationError(issues: { path: PropertyKey[] }[]): string {
  const field = issues.find((issue) => issue.path.length > 0)?.path[0];
  if (typeof field === 'string' && FIELD_MESSAGES_VI[field]) return FIELD_MESSAGES_VI[field];
  return 'Vui lòng nhập ít nhất một nội dung: tin nhắn, đường link, mã QR, số tài khoản hoặc ảnh.';
}
