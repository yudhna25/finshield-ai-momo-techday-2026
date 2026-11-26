import { describe, expect, it } from 'vitest';
import QRCode from 'qrcode';
import { decodeQrFromImageBase64, parseVietQrPayload } from '@/lib/detectors/vietqr';
import { analyzeUrls } from '@/lib/detectors/url-analyzer';

// Synthetic recipient. Known CRC for the fixed payload.
const validQr = '00020101021238540010A00000072701240006970436011000000000000208QRIBFTTA530370454061000005802VN6304E5CE';

describe('VietQR and URL forensics', () => {
  it('decodes a valid VietQR and flags a changed account with the old CRC', () => {
    expect(parseVietQrPayload(validQr)).toMatchObject({
      decoded: { crcValid: true, bankBin: '970436', bankName: 'Vietcombank', accountNumber: '0000000000', amountVnd: 100000 },
      signals: [],
    });
    const tampered = validQr.replace('0000000000', '0000000001');
    const result = parseVietQrPayload(tampered);
    expect(result.decoded?.crcValid).toBe(false);
    expect(result.signals).toContainEqual(expect.objectContaining({ severity: 'CRITICAL' }));
  });

  it('extracts a URL from an actual QR image and detects an APK', async () => {
    const url = 'https://vneid-capnhat.example/app.apk?source=qr';
    const png = await QRCode.toDataURL(url);
    expect(await decodeQrFromImageBase64(png.split(',')[1])).toBe(url);
    const result = parseVietQrPayload(await decodeQrFromImageBase64(png) ?? '');
    expect(result.extractedUrl).toBe(url);
    expect(result.signals[0]?.title).toContain('QR');
    expect(analyzeUrls({ qrUrl: result.extractedUrl }).signals[0]).toMatchObject({ severity: 'CRITICAL' });
  });

  it('handles unsupported QR strings and invalid image input', async () => {
    expect(parseVietQrPayload('ordinary QR text')).toEqual({ signals: [] });
    expect(await decodeQrFromImageBase64('not an image')).toBeNull();
  });

  it('deduplicates hosts and flags APK, lookalike and shortener signals', () => {
    const result = analyzeUrls({
      text: 'Bấm https://m0mo-hoantien.xyz/app%2EAPK). https://bit.ly/test',
      url: 'https://M0MO-hoantien.xyz/app.apk',
    });
    expect(result.normalizedDomains).toEqual(['m0mo-hoantien.xyz', 'bit.ly']);
    expect(result.signals).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: 'url-apk:m0mo-hoantien.xyz', severity: 'CRITICAL', category: 'URL_APK' }),
      expect.objectContaining({ id: 'url-brand:m0mo-hoantien.xyz' }),
      expect.objectContaining({ id: 'url-shortener:bit.ly' }),
    ]));
  });

  it('accepts MoMo subdomains and detects deceptive suffixes', () => {
    expect(analyzeUrls({ text: 'Xem https://techday.momo.vn/topic.html' }).signals).toEqual([]);
    expect(analyzeUrls({ url: 'https://momo.vn.fake.example' }).signals).toContainEqual(
      expect.objectContaining({ id: 'url-brand:momo.vn.fake.example' }),
    );
  });
});
