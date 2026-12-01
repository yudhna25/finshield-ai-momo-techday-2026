/**
 * Lời thường cho người dùng phổ thông (sinh viên, người lớn tuổi).
 *
 * Tầng logic (`src/lib`, các module đóng băng) sinh ra tiêu đề / bằng chứng có thuật ngữ kỹ thuật
 * (ELA, EXIF, HMAC, VietQR CRC, mã pha COERCION, `isOnSuspiciousCall=true`, mã luật BASE-…).
 * Dữ liệu gốc giữ nguyên cho API đối tác và trang chuyên viên; module này CHỈ đổi cách hiển thị
 * trên các màn người dùng thường thấy (/, màn kết quả, trang người thân).
 */

/** Tiêu đề tín hiệu → lời thường. Khớp chính xác; không khớp thì giữ nguyên. */
const TITLE_MAP: Record<string, string> = {
  'Cấu trúc VietQR không hợp lệ': 'Mã QR chuyển khoản bị lỗi hoặc giả',
  'VietQR sai mã kiểm tra CRC': 'Mã QR chuyển khoản có dấu hiệu bị sửa',
  'Dấu hiệu chiếm quyền thiết bị / OTP': 'Đòi mã OTP hoặc quyền điều khiển điện thoại',
  'Dấu hiệu cô lập nạn nhân': 'Bị dặn giữ bí mật, không được hỏi ai',
  'Phát hiện bất thường nhiễu nén ELA cục bộ': 'Một vùng trên ảnh có dấu hiệu bị chỉnh sửa',
  'Vùng ảnh có chênh lệch nén ELA đáng chú ý': 'Có vùng trên ảnh trông khác thường',
  'Ảnh có dấu hiệu chỉnh sửa': 'Ảnh từng qua phần mềm chỉnh sửa',
  'Ảnh đã nén lại tại trình duyệt': 'Ảnh đã bị nén lại, khó kiểm tra chỉnh sửa',
  'QR chứa liên kết web': 'Mã QR dẫn tới một trang web',
  'Tên miền giả thương hiệu (Typosquatting)': 'Trang web nhái tên thương hiệu thật',
  'Tên miền có dấu hiệu giả mạo thương hiệu': 'Trang web nhái tên thương hiệu thật',
  'Liên kết tải tệp APK': 'Link tải ứng dụng lạ (ngoài kho chính thức)',
  'Đường dẫn chứa tệp .apk hoặc tên miền giả thương hiệu': 'Link tải ứng dụng lạ hoặc trang web nhái',
  'Đang trong cuộc gọi nghi vấn khi thao tác': 'Bạn đang nghe máy người lạ',
  'Khớp luật sau phân tích': 'Trùng quy tắc chặn lừa đảo',
  'Yêu cầu thuê hoặc mượn tài khoản nhận tiền': 'Bị nhờ cho thuê / mượn tài khoản ngân hàng',
  'Mạo danh cơ quan kèm yêu cầu nguy hiểm': 'Giả danh cơ quan nhà nước và đòi chuyển tiền',
  'Dấu hiệu giả danh Công an / VNeID / Cơ quan chức năng': 'Giả danh công an / cơ quan nhà nước',
  'Nghi vấn biên lai chuyển khoản chỉnh sửa / hoàn tiền nhầm': 'Nghi bill bị sửa hoặc chiêu “chuyển nhầm, hoàn lại”',
};

/** Đổi tiêu đề tín hiệu sang lời thường. */
export function plainTitle(title: string): string {
  if (TITLE_MAP[title]) return TITLE_MAP[title];
  if (/^Luật yêu cầu người thân xác nhận/i.test(title)) return 'Quy tắc: cần người thân xác nhận';
  if (/^Luật yêu cầu chặn/i.test(title)) return 'Quy tắc: nên chặn giao dịch này';
  if (/ngủ đông/i.test(title)) return 'Tài khoản lâu không dùng bỗng nhận nhiều tiền';
  return title;
}

/** Đổi câu bằng chứng sang lời thường (bỏ mã kỹ thuật, giữ nội dung cụ thể như câu đã phát hiện). */
export function plainEvidence(text: string): string {
  const t = text.trim();
  const phrase = t.match(/^Phát hiện cụm từ(?: \([A-Z_]+\))?:\s*(.+)$/);
  if (phrase) {
    const quoted = phrase[1]
      .split(/,\s*/)
      .filter(Boolean)
      .map((p) => `“${p}”`)
      .join(', ');
    return `Có câu ${quoted}.`;
  }
  if (/isOnSuspiciousCall/.test(t)) return 'Bạn cho biết đang nghe máy người lạ — kẻ gian thường giữ máy để thúc ép bạn.';
  const ela = t.match(/Điểm lệch ELA 8x8 đạt (\d+)\/100/);
  if (ela) return `Mức nghi bị chỉnh sửa: ${ela[1]}/100.`;
  if (/Bỏ qua ELA/.test(t)) return 'Ảnh đã bị nén lại nên không kiểm tra được dấu vết chỉnh sửa.';
  if (/CRC/.test(t)) return 'Mã kiểm tra của QR không khớp — QR có thể đã bị sửa.';
  const software = t.match(/Phần mềm chỉnh sửa trong metadata:\s*(.+)$/i);
  if (software) return `Ảnh từng được mở bằng phần mềm chỉnh sửa: ${software[1]}.`;
  const cluster = t.match(/cụm (\d+) cảnh báo ẩn danh/);
  if (cluster) return `Tài khoản nhận tiền đã bị cộng đồng báo cáo ${cluster[1]} lần (số tài khoản được giữ kín).`;
  if (/^[A-Z]+(?:-[A-Z0-9]+)+$/.test(t)) return 'Quy tắc chặn có sẵn của hệ thống.';
  return t;
}

/** Loại lừa đảo (nhãn từ module đóng băng) → lời thường. */
const TYPOLOGY_MAP: Record<string, string> = {
  'Giả danh Công an / VNeID / Cơ quan chức năng': 'Giả danh công an / cơ quan nhà nước',
  'Việc nhẹ lương cao / Đầu tư tài chính ảo': 'Việc nhẹ lương cao / đầu tư ảo',
  // Nhãn kiểu lừa, không phải kết luận về một bill cụ thể: không bao giờ khẳng định bill giả hay thật.
  'Bill chuyển khoản / Biên lai ví giả mạo': 'Nghi ảnh bill bị chỉnh sửa',
  'Quishing — Mã QR / Đường link giả thương hiệu': 'Mã QR hoặc đường link giả',
  'Giả danh Shipper / Tổng đài / Người quen hối chuyển gấp': 'Giả shipper, tổng đài hoặc người quen hối chuyển gấp',
  'Chùm tài khoản Mule / Chiếm đoạt tài khoản': 'Tài khoản nhận tiền đáng ngờ',
  'Lừa đảo quyên góp / từ thiện': 'Quyên góp giả',
};
export function plainTypology(label: string): string {
  return TYPOLOGY_MAP[label] ?? label;
}

/** 4 bước kẻ gian thường làm (hiển thị thay cho tên pha kỹ thuật trong kill-chain.ts). */
export const PLAIN_PHASE: Record<'lure' | 'isolation' | 'urgency' | 'takeover', { label: string; desc: string }> = {
  lure: { label: 'Dụ dỗ', desc: 'Giả danh, doạ phạt hoặc hứa hoàn tiền để bạn làm theo' },
  isolation: { label: 'Giữ bí mật', desc: 'Giữ máy liên tục, dặn không được nói với ai' },
  urgency: { label: 'Thúc giục', desc: 'Ép làm thật nhanh để bạn không kịp hỏi ai' },
  takeover: { label: 'Chiếm tài khoản', desc: 'Đòi mã OTP, mật khẩu, bắt cài ứng dụng lạ hoặc chia sẻ màn hình' },
};

/** Trạng thái thẻ "nhịp lá chắn" → lời thường. */
const PULSE_MAP: Record<string, string> = {
  'Nhịp lá chắn điềm tĩnh · Sẵn sàng': 'Sẵn sàng kiểm tra',
  'Đang soi 4 tầng bảo vệ': 'Đang kiểm tra…',
  'Nhịp báo động đỏ · Rất nguy hiểm': 'Rất nguy hiểm — hãy dừng lại',
  'Nhịp cảnh báo gấp · Rủi ro cao': 'Nguy hiểm — nên hỏi người thân',
  'Nhịp cảnh giác · Cần thận trọng': 'Cần cẩn thận',
  'Nhịp lá chắn ổn định · An toàn': 'Chưa thấy dấu hiệu lừa đảo',
  'Cảnh giác cuộc gọi lạ đang diễn ra': 'Bạn đang nghe máy người lạ — hãy cẩn thận',
  'Quét L1 · Kho thủ đoạn · Vision AI · Luật Ops': 'Đang đọc tin nhắn, ảnh và so với các vụ lừa đã biết',
};
export function plainPulse(text: string): string {
  return PULSE_MAP[text] ?? text;
}

/**
 * Câu văn tự do (lời giải thích của AI, ghi chú) → bỏ viết tắt kỹ thuật thường gặp.
 * Chỉ thay những từ chắc chắn là thuật ngữ; giữ nguyên phần còn lại.
 */
export function plainFreeText(text: string): string {
  return text
    .replace(/\s*\(?\bELA\b\)?/g, '')
    .replace(/\bEXIF\b/g, 'thông tin ảnh')
    .replace(/\bSTK\b/g, 'số tài khoản')
    .replace(/\bVietQR\b/g, 'mã QR chuyển khoản')
    .replace(/\bfile APK\b/gi, 'file cài ứng dụng')
    .replace(/\bAPK\b/g, 'file cài ứng dụng')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([,.;:])/g, '$1')
    .trim();
}

/** Thời gian xử lý dễ đọc: "5,6 giây" / "dưới 1 giây". */
export function plainDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms < 1000) return 'dưới 1 giây';
  return `${(ms / 1000).toFixed(1).replace('.', ',')} giây`;
}
