import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  MAX_QR_PAYLOAD_LENGTH,
  checkHrefForPayload,
  describeCameraError,
  pickDecoder,
  stopMediaStream,
} from '@/components/consumer/qr-camera';

describe('Task 6: Camera QR decoder selection (Review Focus #4)', () => {
  it('returns upload-only when mediaDevices is unavailable', () => {
    expect(
      pickDecoder({ hasMediaDevices: false, hasBarcodeDetector: true, isSecureContext: true }),
    ).toBe('upload-only');
  });

  it('returns upload-only in an insecure context (non-HTTPS)', () => {
    expect(
      pickDecoder({ hasMediaDevices: true, hasBarcodeDetector: true, isSecureContext: false }),
    ).toBe('upload-only');
  });

  it('returns barcode-detector when secure context, mediaDevices, and BarcodeDetector are available', () => {
    expect(
      pickDecoder({ hasMediaDevices: true, hasBarcodeDetector: true, isSecureContext: true }),
    ).toBe('barcode-detector');
  });

  it('returns jsqr when mediaDevices is available without BarcodeDetector (e.g. iOS Safari)', () => {
    expect(
      pickDecoder({ hasMediaDevices: true, hasBarcodeDetector: false, isSecureContext: true }),
    ).toBe('jsqr');
  });
});

describe('Task 6: QR payload href builder and camera stream helpers', () => {
  it('encodes ampersands and spaces cleanly and trims whitespace', () => {
    const href = checkHrefForPayload('  https://pay.example/qr?a=1&b=hello world  ');
    expect(href).toBe(
      `/kiem-tra?qr=${encodeURIComponent('https://pay.example/qr?a=1&b=hello world')}`,
    );
    expect(href).not.toContain(' ');
    expect(href.startsWith('/kiem-tra?qr=')).toBe(true);
  });

  it('accepts a 2048-char payload and rejects a 2049-char or empty payload', () => {
    expect(MAX_QR_PAYLOAD_LENGTH).toBe(2048);
    const maxPayload = '0'.repeat(2048);
    expect(checkHrefForPayload(maxPayload)).toBe(`/kiem-tra?qr=${maxPayload}`);
    expect(() => checkHrefForPayload('0'.repeat(2049))).toThrow();
    expect(() => checkHrefForPayload('   ')).toThrow();
  });

  it('stops every camera track safely on close or visibility hidden', () => {
    const t1 = { stop: vi.fn() };
    const t2 = { stop: vi.fn() };
    stopMediaStream({ getTracks: () => [t1, t2] });
    expect(t1.stop).toHaveBeenCalledTimes(1);
    expect(t2.stop).toHaveBeenCalledTimes(1);
    expect(() => stopMediaStream(null)).not.toThrow();
  });

  it('returns plain Vietnamese guidance when camera permission is denied', () => {
    const denied = describeCameraError(new DOMException('Denied', 'NotAllowedError'));
    expect(denied).toContain('máy ảnh');
    expect(denied).toContain('Chọn ảnh mã QR'.toLowerCase().slice(0, 8));
  });

  it('wires lazy-loaded QrScannerSheet into AppShell with visibility cleanup, focus trap, and upload fallback', () => {
    const sheetSrc = readFileSync(
      join(process.cwd(), 'src/components/consumer/QrScannerSheet.tsx'),
      'utf8',
    );
    const shellSrc = readFileSync(
      join(process.cwd(), 'src/components/shared/AppShell.tsx'),
      'utf8',
    );

    expect(sheetSrc).toContain("facingMode: 'environment'");
    expect(sheetSrc).toContain('visibilitychange');
    expect(sheetSrc).toContain('useDialogA11y');
    expect(sheetSrc).toContain('Chọn ảnh mã QR');
    expect(sheetSrc).toContain('checkHrefForPayload');
    expect(sheetSrc).toMatch(/h-12\s+w-12|min-h-\[48px\]/);

    expect(shellSrc).toContain("import('@/components/consumer/QrScannerSheet')");
    expect(shellSrc).toContain('dynamic(');
  });

  it('keeps all QrScannerSheet text >= 16px and rem-based so Easy-Read scales outside <main>', () => {
    const sheetSrc = readFileSync(
      join(process.cwd(), 'src/components/consumer/QrScannerSheet.tsx'),
      'utf8',
    );
    const cssSrc = readFileSync(join(process.cwd(), 'src/app/globals.css'), 'utf8');

    // No hardcoded pixel font sizes (including <16px like 14.5px/15px/15.5px and fixed px like 16px/21px)
    // and no sub-16px Tailwind utilities (text-xs / text-sm) that would break >= 16px or Easy-Read scaling.
    expect(sheetSrc).not.toMatch(/\btext-\[\d+(?:\.\d+)?px\]/);
    expect(sheetSrc).not.toMatch(/\btext-(?:xs|sm)\b/);

    // Every explanatory slot uses rem-based text-base (1rem = 16px normal -> 18.24px in Easy-Read)
    expect(sheetSrc).toContain('text-base');
    expect(sheetSrc).toMatch(/text-base[^>]*>\s*<LoaderCircle[\s\S]*?Đang mở máy ảnh…/);
    expect(sheetSrc).toMatch(/<p[^>]*text-base[^>]*>\s*Đưa mã QR chuyển khoản/);
    expect(sheetSrc).toMatch(/<p[^>]*text-base[^>]*>\s*Máy ảnh đã tạm tắt/);
    expect(sheetSrc).toMatch(/<p[^>]*text-base[^>]*>\{status\.message\}<\/p>/);
    expect(sheetSrc).toMatch(/role="alert"[^>]*text-base/);
    expect(sheetSrc).toMatch(/text-base[^>]*>\s*Hoặc dán nội dung \/ tải ảnh tại tab Kiểm tra/);

    // Root Easy-Read scale applies across fixed overlays outside <main>
    expect(cssSrc).toMatch(/html\.fs-easy-read\s*\{\s*font-size:\s*114%/);
  });
});
