import { describe, it, expect } from 'vitest';
import sharp from 'sharp';
import QRCode from 'qrcode';
import { analyzeImageForensics } from '@/lib/detectors/image-forensics';
import { analyzePsychologyCues } from '@/lib/detectors/psychology-cues';
import { redactPii } from '@/lib/detectors/pii-redactor';
import { runDeterministicFilter } from '@/lib/detectors';

describe('Layer 1 Image Forensics, Psychology & PII Redactor (Review Focus #2)', () => {
  it('flags editing softwareTag and down-weights ELA when wasReencoded is true', async () => {
    const imgBuf = await sharp({
      create: { width: 120, height: 120, channels: 3, background: { r: 245, g: 245, b: 245 } },
    })
      .jpeg({ quality: 85 })
      .toBuffer();
    const b64 = `data:image/jpeg;base64,${imgBuf.toString('base64')}`;
    const res = await analyzeImageForensics(b64, {
      originalBytes: 2_500_000,
      width: 120,
      height: 120,
      mimeType: 'image/jpeg',
      softwareTag: 'Adobe Photoshop 2026',
      wasReencoded: true,
    });
    expect(res.signals.some((s) => s.title.includes('Photoshop') || s.evidence.includes('Photoshop'))).toBe(true);
    expect(res.signals.some((s) => s.title.includes('ELA') && s.severity === 'CRITICAL')).toBe(false);
  });

  it('detects Shipper 4M membership coercion + active call state as HIGH/CRITICAL', () => {
    const res = analyzePsychologyCues(
      'Shipper báo bấm nhầm gói hội viên 4 triệu/tháng, chuyển ngay trong 15 phút để hủy và tuyệt đối giữ bí mật',
      true,
    );
    expect(res.cueScore).toBeGreaterThanOrEqual(70);
    expect(res.signals.length).toBeGreaterThanOrEqual(2);
  });

  it('masks CCCD/phone/account and produces deterministic salted HMAC hash', () => {
    const out1 = redactPii(
      { text: 'CCCD 079203001234 SĐT 0901234567', recipientAccount: '190388210001', bankCode: '970407' },
      'test-secret',
    );
    const out2 = redactPii(
      { text: 'ok', recipientAccount: '190388210001', bankCode: '970407' },
      'test-secret',
    );
    expect(out1.piiRedactedPreview).not.toContain('079203001234');
    expect(out1.piiRedactedPreview).not.toContain('0901234567');
    expect(out1.maskedAccount).toBe('***0001');
    expect(out1.recipientAccountHash).toBe(out2.recipientAccountHash);
    expect(out1.recipientAccountHash).toMatch(/^[a-f0-9]{64}$/);
  });

  it('aggregates all Layer 1 detectors including QR image URL + APK + PII redaction', async () => {
    const qrPng = await QRCode.toDataURL('https://vneid-capnhat.xyz/vneid.apk');
    const result = await runDeterministicFilter(
      {
        channel: 'QR_SCAN',
        text: 'Công an yêu cầu cài VNeID APK gấp, CCCD 079203001234, tuyệt đối giữ bí mật',
        imageBase64: qrPng,
        isOnSuspiciousCall: true,
        clientSessionId: 'sess-demo-1',
      },
      [],
      'test-secret',
    );
    expect(result.fastFilterMs).toBeGreaterThanOrEqual(0);
    expect(result.normalizedDomains).toContain('vneid-capnhat.xyz');
    expect(result.riskLevel).toBe('CRITICAL');
    expect(result.piiRedactedPreview).not.toContain('079203001234');
    expect(result.deviceHash).toMatch(/^[a-f0-9]{64}$/);
    expect(result.signals.some((s) => s.category === 'URL_APK' && s.severity === 'CRITICAL')).toBe(true);
    expect(result.signals.some((s) => s.category === 'PSYCHOLOGY')).toBe(true);
  });

  it('preserves CRITICAL riskLevel and consistent riskScore for QR with .example APK URL', async () => {
    const qrPng = await QRCode.toDataURL('https://tai-app.example/update.apk');
    const result = await runDeterministicFilter(
      {
        channel: 'QR_SCAN',
        imageBase64: qrPng,
      },
      [],
      'test-secret',
    );
    expect(result.normalizedDomains).toContain('tai-app.example');
    expect(result.signals.some((s) => s.severity === 'CRITICAL')).toBe(true);
    expect(result.riskLevel).toBe('CRITICAL');
    expect(result.riskScore).toBeGreaterThanOrEqual(80);
  });

  it('keeps raw decodedQr internal for HMAC hashing while redacting decodedQr at output boundary', async () => {
    // Valid VietQR with bankBin 970436, account 0123456789, amount 850000, purpose containing phone 0901234567
    const body = '00020101021238540010A00000072701240006970436011001234567890208QRIBFTTA530370454068500005802VN62200816Lienhe09012345676304';
    let crc = 0xffff;
    for (const byte of Buffer.from(body, 'utf8')) {
      crc ^= byte << 8;
      for (let bit = 0; bit < 8; bit++) {
        crc = ((crc << 1) ^ (crc & 0x8000 ? 0x1021 : 0)) & 0xffff;
      }
    }
    const validQrWithPii = body + crc.toString(16).padStart(4, '0').toUpperCase();

    const expectedHash = redactPii(
      { recipientAccount: '0123456789', bankCode: '970436' },
      'test-secret',
    ).recipientAccountHash;

    const result = await runDeterministicFilter(
      {
        channel: 'QR_SCAN',
        qrPayload: validQrWithPii,
      },
      [],
      'test-secret',
    );

    expect(result.maskedAccount).toBe('***6789');
    expect(result.recipientAccountHash).toBe(expectedHash);
    expect(result.decodedQr?.accountNumber).toBe('***6789');
    expect(result.decodedQr?.rawPayload).toBe('');
    expect(result.decodedQr?.purpose).not.toContain('0901234567');
  });
});
