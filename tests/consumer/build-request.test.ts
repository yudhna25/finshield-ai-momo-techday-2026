import { describe, it, expect } from 'vitest';
import {
  EMPTY_FORM,
  buildAnalyzeRequest,
  extractFirstUrl,
  hasAnalyzableInput,
  looksLikeVietQr,
  parseAmountVnd,
  presetToForm,
} from '@/components/consumer/build-request';
import { AnalyzeRequestSchema } from '@/shared/schemas';
import { DEMO_PRESETS } from '@/shared/mocks';

describe('Consumer input -> AnalyzeRequest', () => {
  it('parses Vietnamese amount formats', () => {
    expect(parseAmountVnd('15.000.000')).toBe(15_000_000);
    expect(parseAmountVnd('15,000,000đ')).toBe(15_000_000);
    expect(parseAmountVnd('15tr')).toBe(15_000_000);
    expect(parseAmountVnd('1,5 triệu')).toBe(1_500_000);
    expect(parseAmountVnd('250k')).toBe(250_000);
    expect(parseAmountVnd('250 nghìn')).toBe(250_000);
    expect(parseAmountVnd('2tr5')).toBe(2_500_000);
    expect(parseAmountVnd('2tr05')).toBe(2_050_000);
    expect(parseAmountVnd('1k5')).toBe(1_500);
    expect(parseAmountVnd('3 tỷ')).toBe(3_000_000_000);
    expect(parseAmountVnd('15.000.000 đ')).toBe(15_000_000);
    expect(parseAmountVnd('15 cái')).toBeUndefined();
    expect(parseAmountVnd('')).toBeUndefined();
    expect(parseAmountVnd('abc')).toBeUndefined();
  });

  it('detects URLs inside chat text', () => {
    expect(extractFirstUrl('Bấm vào https://tongdai-huygoi.example/xac-minh-huy để hủy.')).toBe(
      'https://tongdai-huygoi.example/xac-minh-huy',
    );
    expect(extractFirstUrl('vào bcavneid-capnhat.example/download/vneid.apk nhé')).toBe(
      'bcavneid-capnhat.example/download/vneid.apk',
    );
    expect(extractFirstUrl('Chuyển 8.500.000đ ăn trưa')).toBeUndefined();
  });

  it('does not mistake an email address for a link (would make Ops block gmail.com)', () => {
    expect(extractFirstUrl('Gửi OTP qua email hotro.vcb@gmail.com nhé')).toBeUndefined();
    expect(extractFirstUrl('Liên hệ cskh@momo.vn hoặc vào https://momo-hoantien.example/otp')).toBe(
      'https://momo-hoantien.example/otp',
    );
    // Link giả mạo giấu tên miền thật sau "@" vẫn phải được bắt.
    expect(extractFirstUrl('Nhận hoàn tiền tại https://momo.vn@hoantien.example/otp')).toBe(
      'https://momo.vn@hoantien.example/otp',
    );
    const req = buildAnalyzeRequest({ ...EMPTY_FORM, content: 'Gửi mã OTP về a.b@gmail.com gấp' });
    expect(req.url).toBeUndefined();
    expect(req.channel).toBe('CHAT_CHECK');
  });

  it('recognises a pasted VietQR payload as QR_SCAN', () => {
    const qr = '00020101021238540010A00000072701240006970436011000012345670208QRIBFTTA53037045802VN6304ABCD';
    expect(looksLikeVietQr(qr)).toBe(true);
    const req = buildAnalyzeRequest({ ...EMPTY_FORM, content: qr });
    expect(req.channel).toBe('QR_SCAN');
    expect(req.qrPayload).toBe(qr);
    expect(req.text).toBeUndefined();
  });

  it('keeps QR_SCAN as the channel when a QR string comes with transfer details', () => {
    const qr = '000201010212385400';
    const req = buildAnalyzeRequest({ ...EMPTY_FORM, content: qr, amountVnd: '250.000' });
    expect(req.channel).toBe('QR_SCAN');
    expect(req.amountVnd).toBe(250_000);
  });

  it('builds a TRANSFER request that passes the shared schema', () => {
    const req = buildAnalyzeRequest(
      {
        content: 'Chuyển gấp vào tài khoản xác minh, xem https://abc.example',
        amountVnd: '15.000.000',
        recipientName: ' NGUYEN VAN DEMO ',
        recipientAccount: '9704 0700 0000 8821',
        isOnSuspiciousCall: true,
        image: null,
      },
      'cs-test',
    );
    expect(req).toMatchObject({
      channel: 'TRANSFER',
      amountVnd: 15_000_000,
      recipientName: 'NGUYEN VAN DEMO',
      recipientAccount: '9704070000008821',
      url: 'https://abc.example',
      isOnSuspiciousCall: true,
      clientSessionId: 'cs-test',
    });
    expect(AnalyzeRequestSchema.safeParse(req).success).toBe(true);
  });

  it('shows the sample link in the input box and re-submits the same kind of request', () => {
    for (const preset of DEMO_PRESETS) {
      const form = presetToForm(preset.request);
      const url = preset.request.url ?? preset.request.qrPayload;
      if (url) expect(form.content).toContain(url);
      const again = buildAnalyzeRequest(form);
      expect(AnalyzeRequestSchema.safeParse(again).success).toBe(true);
      if (preset.request.url) expect(again.url).toBe(preset.request.url);
      expect(again.amountVnd).toBe(preset.request.amountVnd);
      expect(again.recipientAccount).toBe(preset.request.recipientAccount);
      expect(Boolean(again.isOnSuspiciousCall)).toBe(Boolean(preset.request.isOnSuspiciousCall));
    }
  });

  it('does not glue a raw VietQR string onto chat text', () => {
    const qr = '00020101021238540010A0000007270124000697043601100001234567';
    expect(presetToForm({ channel: 'QR_SCAN', qrPayload: qr }).content).toBe(qr);
    expect(presetToForm({ channel: 'QR_SCAN', qrPayload: qr, text: 'Quét giúp mình' }).content).toBe('Quét giúp mình');
  });

  it('sends the prepared image and the QR found inside it', () => {
    const image = {
      imageBase64: 'data:image/png;base64,iVBORw0KGgo=',
      clientImageMeta: { originalBytes: 420_000, width: 1080, height: 1440, mimeType: 'image/png', wasReencoded: false },
      decodedQrPayload: 'https://bcavneid-capnhat.example/download/vneid-v3.apk',
      sentBytes: 420_000,
    };
    const onlyImage = buildAnalyzeRequest({ ...EMPTY_FORM, image });
    expect(onlyImage).toMatchObject({
      channel: 'QR_SCAN',
      imageBase64: image.imageBase64,
      qrPayload: image.decodedQrPayload,
      url: image.decodedQrPayload,
    });
    expect(AnalyzeRequestSchema.safeParse(onlyImage).success).toBe(true);

    const chatShot = buildAnalyzeRequest({ ...EMPTY_FORM, content: 'Shop ơi kiểm tra bill giúp', image: { ...image, decodedQrPayload: undefined } });
    expect(chatShot.channel).toBe('CHAT_CHECK');
    expect(chatShot.qrPayload).toBeUndefined();
    expect(hasAnalyzableInput({ ...EMPTY_FORM, image })).toBe(true);
  });

  it('requires some content or an account number before submitting', () => {
    expect(hasAnalyzableInput(EMPTY_FORM)).toBe(false);
    expect(hasAnalyzableInput({ ...EMPTY_FORM, isOnSuspiciousCall: true })).toBe(false);
    expect(hasAnalyzableInput({ ...EMPTY_FORM, recipientAccount: '0123' })).toBe(true);
  });
});
