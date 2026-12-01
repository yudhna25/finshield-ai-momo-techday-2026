import { describe, it, expect } from 'vitest';
import sharp from 'sharp';
import QRCode from 'qrcode';
import {
  decodeQrFromPixels,
  describeFileProblem,
  extractExifSoftwareTag,
  fitWithin,
  sha256Hex,
  shouldReencodeImage,
  sniffImageMime,
} from '@/components/consumer/ImageCompressor';

const blankJpeg = () =>
  sharp({ create: { width: 64, height: 48, channels: 3, background: '#ffffff' } }).jpeg({ quality: 85 });

describe('ImageCompressor pass-through & EXIF preservation (Review Focus #1 & #2)', () => {
  it('passes through untouched JPEG <= 1.5 MB and <= 1600px to preserve ELA', () => {
    expect(shouldReencodeImage({ bytes: 420_000, width: 1080, height: 1440, mimeType: 'image/jpeg' })).toBe(false);
  });

  it('requires re-encoding when image exceeds 1.5 MB or 1600px', () => {
    expect(shouldReencodeImage({ bytes: 6_000_000, width: 3024, height: 4032, mimeType: 'image/jpeg' })).toBe(true);
    expect(shouldReencodeImage({ bytes: 900_000, width: 2200, height: 1200, mimeType: 'image/png' })).toBe(true);
    expect(shouldReencodeImage({ bytes: 1_600_000, width: 1000, height: 1000, mimeType: 'image/png' })).toBe(true);
  });

  it('shrinks to fit 1600px keeping the aspect ratio', () => {
    expect(fitWithin(3024, 4032, 1600)).toEqual({ width: 1200, height: 1600 });
    expect(fitWithin(800, 600, 1600)).toEqual({ width: 800, height: 600 });
  });

  it('detects synthetic Photoshop/Canva ASCII software markers from raw JPEG bytes', () => {
    const sample = new TextEncoder().encode('\xff\xd8\xff\xe1...Adobe Photoshop 2026 (Synthetic Sample)...');
    expect(extractExifSoftwareTag(sample)).toContain('Adobe Photoshop');
  });

  it('reads the real EXIF Software tag written by an editor', async () => {
    // Lưu ý: libvips tự cắt phần "(...)" ở cuối chuỗi EXIF nên test dùng chuỗi không có ngoặc.
    const jpeg = await blankJpeg()
      .withExif({ IFD0: { Software: 'Canva Synthetic Sample 2026' } })
      .toBuffer();
    expect(extractExifSoftwareTag(new Uint8Array(jpeg))).toBe('Canva Synthetic Sample 2026');
  });

  it('returns nothing for a clean photo without editor metadata', async () => {
    const jpeg = await blankJpeg().toBuffer();
    expect(extractExifSoftwareTag(new Uint8Array(jpeg))).toBeUndefined();
  });

  it('computes a SHA-256 hex digest', async () => {
    expect(await sha256Hex(new TextEncoder().encode('abc'))).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
  });
});

describe('File type guard (Review Focus #4)', () => {
  it('rejects PDF, EXE and HEIC with a friendly Vietnamese message', () => {
    expect(describeFileProblem({ name: 'hoa-don.pdf', type: 'application/pdf', size: 1000 })).toContain('JPG, PNG hoặc WebP');
    expect(describeFileProblem({ name: 'setup.exe', type: 'application/x-msdownload', size: 1000 })).toContain('không phải ảnh');
    expect(describeFileProblem({ name: 'IMG_0001.HEIC', type: 'image/heic', size: 1000 })).toContain('HEIC');
    expect(describeFileProblem({ name: 'big.jpg', type: 'image/jpeg', size: 25 * 1024 * 1024 })).toContain('quá lớn');
    expect(describeFileProblem({ name: 'bill.jpg', type: 'image/jpeg', size: 400_000 })).toBeNull();
  });

  it('recognises real image bytes and rejects a renamed file', async () => {
    const png = await sharp({ create: { width: 4, height: 4, channels: 4, background: '#000' } }).png().toBuffer();
    const webp = await sharp({ create: { width: 4, height: 4, channels: 3, background: '#000' } }).webp().toBuffer();
    expect(sniffImageMime(new Uint8Array(await blankJpeg().toBuffer()))).toBe('image/jpeg');
    expect(sniffImageMime(new Uint8Array(png))).toBe('image/png');
    expect(sniffImageMime(new Uint8Array(webp))).toBe('image/webp');
    expect(sniffImageMime(new TextEncoder().encode('%PDF-1.7 fake.jpg'))).toBeUndefined();
    expect(sniffImageMime(new Uint8Array([0x4d, 0x5a, 0x90, 0x00]))).toBeUndefined(); // EXE "MZ"
  });
});

describe('QR decoding with jsqr', () => {
  it('decodes a phishing URL from a QR image', async () => {
    const url = 'https://bcavneid-capnhat.example/download/vneid-v3.apk';
    const png = await QRCode.toBuffer(url, { margin: 4, scale: 6 });
    const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    expect(decodeQrFromPixels(new Uint8ClampedArray(data), info.width, info.height)).toBe(url);
  });

  it('also decodes a dark-mode (inverted) QR screenshot', async () => {
    const url = 'https://bcavneid-capnhat.example/download/vneid-v3.apk';
    const png = await QRCode.toBuffer(url, { margin: 4, scale: 6, color: { dark: '#ffffff', light: '#000000' } });
    const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    expect(decodeQrFromPixels(new Uint8ClampedArray(data), info.width, info.height)).toBe(url);
  });

  it('returns undefined when there is no QR in the picture', async () => {
    const { data, info } = await blankJpeg().ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    expect(decodeQrFromPixels(new Uint8ClampedArray(data), info.width, info.height)).toBeUndefined();
  });
});
