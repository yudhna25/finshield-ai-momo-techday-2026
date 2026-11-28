import { describe, expect, it } from 'vitest';
import {
  PLAIN_PHASE,
  plainDuration,
  plainEvidence,
  plainFreeText,
  plainPulse,
  plainTitle,
  plainTypology,
} from '@/components/shared/plain-copy';

const JARGON = /\b(ELA|EXIF|HMAC|PII|COERCION|URGENCY|ISOLATION|isOnSuspiciousCall|CRC|Typosquatting|BASE-[A-Z]+-\d+)\b/;

describe('plain-copy: lời thường cho người dùng phổ thông', () => {
  it('turns detector evidence into plain sentences without technical codes', () => {
    expect(plainEvidence('Phát hiện cụm từ (COERCION): dọa thu phí thuê bao')).toBe('Có câu “dọa thu phí thuê bao”.');
    expect(plainEvidence('Phát hiện cụm từ (ISOLATION): tuyệt đối giữ bí mật, không nói với ai')).toBe(
      'Có câu “tuyệt đối giữ bí mật”, “không nói với ai”.',
    );
    expect(plainEvidence('Phát hiện cụm từ: không cho cod')).toBe('Có câu “không cho cod”.');
    expect(plainEvidence('Trạng thái isOnSuspiciousCall=true làm tăng mạnh rủi ro thao túng.')).toContain('đang nghe máy người lạ');
    expect(plainEvidence('Điểm lệch ELA 8x8 đạt 75/100 tại vùng nghi ngờ chỉnh sửa.')).toBe('Mức nghi bị chỉnh sửa: 75/100.');
    expect(plainEvidence('Phần mềm chỉnh sửa trong metadata: photoshop')).toBe(
      'Ảnh từng được mở bằng phần mềm chỉnh sửa: photoshop.',
    );
    expect(
      plainEvidence('Tài khoản nhận nằm trong cụm 23 cảnh báo ẩn danh (định danh HMAC, không lộ số tài khoản).'),
    ).toBe('Tài khoản nhận tiền đã bị cộng đồng báo cáo 23 lần (số tài khoản được giữ kín).');
    expect(plainEvidence('BASE-SHIPPER-02')).toBe('Quy tắc chặn có sẵn của hệ thống.');
    expect(plainEvidence('CRC-16 thiếu hoặc không khớp dữ liệu QR.')).not.toMatch(JARGON);
    // Câu đã dễ hiểu thì giữ nguyên.
    expect(plainEvidence('Mã QR mở một trang web.')).toBe('Mã QR mở một trang web.');
  });

  it('maps technical signal titles and keeps unknown titles unchanged', () => {
    for (const t of [
      'Phát hiện bất thường nhiễu nén ELA cục bộ',
      'VietQR sai mã kiểm tra CRC',
      'Tên miền giả thương hiệu (Typosquatting)',
      'Liên kết tải tệp APK',
      'Đang trong cuộc gọi nghi vấn khi thao tác',
    ]) {
      expect(plainTitle(t)).not.toMatch(JARGON);
      expect(plainTitle(t)).not.toBe(t);
    }
    expect(plainTitle('Luật yêu cầu người thân xác nhận')).toBe('Quy tắc: cần người thân xác nhận');
    expect(plainTitle('Thúc ép chuyển tiền khẩn cấp')).toBe('Thúc ép chuyển tiền khẩn cấp');
  });

  it('simplifies typology, pulse labels, scam steps and durations', () => {
    expect(plainTypology('Quishing — Mã QR / Đường link giả thương hiệu')).toBe('Mã QR hoặc đường link giả');
    expect(plainTypology('Nhãn chưa biết')).toBe('Nhãn chưa biết');
    expect(plainPulse('Nhịp báo động đỏ · Rất nguy hiểm')).toBe('Rất nguy hiểm — hãy dừng lại');
    expect(plainPulse('Quét L1 · Kho thủ đoạn · Vision AI · Luật Ops')).not.toMatch(/L1|Vision|Ops/);
    expect(Object.keys(PLAIN_PHASE)).toEqual(['lure', 'isolation', 'urgency', 'takeover']);
    expect(plainDuration(5641)).toBe('5,6 giây');
    expect(plainDuration(165)).toBe('dưới 1 giây');
    expect(plainFreeText('Ảnh có dấu hiệu chỉnh sửa ELA; chuyển vào STK khác.')).toBe(
      'Ảnh có dấu hiệu chỉnh sửa; chuyển vào số tài khoản khác.',
    );
  });
});
