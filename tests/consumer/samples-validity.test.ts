import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import jsQR from 'jsqr';
import { extractExifSoftwareTag, shouldReencodeImage, sniffImageMime } from '@/components/consumer/ImageCompressor';
import { DEMO_PRESETS } from '@/shared/mocks';
import { QUISHING_URL, SYNTHETIC_SOFTWARE_TAG } from './generate-samples';

const sample = (f: string) => join(process.cwd(), 'public/samples', f);

describe('Synthetic Demo Samples Integrity (Review Focus #2 & #4)', () => {
  it('generates all 3 synthetic sample files with non-zero sizes', () => {
    for (const f of ['sample-chat-shipper-4m.png', 'sample-bill-tampered.jpg', 'sample-quishing-qr.png']) {
      expect(existsSync(sample(f))).toBe(true);
      expect(statSync(sample(f)).size).toBeGreaterThan(0);
    }
  });

  it('every preset image path points to a real file', () => {
    for (const p of DEMO_PRESETS.filter((x) => x.sampleImagePath)) {
      expect(existsSync(join(process.cwd(), 'public', p.sampleImagePath!))).toBe(true);
    }
  });

  it('embeds synthetic Photoshop EXIF marker inside multi-generation sample-bill-tampered.jpg', () => {
    const bytes = new Uint8Array(readFileSync(sample('sample-bill-tampered.jpg')));
    expect(sniffImageMime(bytes)).toBe('image/jpeg');
    expect(extractExifSoftwareTag(bytes)).toBe(SYNTHETIC_SOFTWARE_TAG);
  });

  it('keeps the tampered bill small enough to be sent as original bytes (ELA trace preserved)', async () => {
    const path = sample('sample-bill-tampered.jpg');
    const meta = await sharp(path).metadata();
    expect(
      shouldReencodeImage({ bytes: statSync(path).size, width: meta.width!, height: meta.height!, mimeType: 'image/jpeg' }),
    ).toBe(false);
  });

  it('embeds a real scannable phishing URL inside sample-quishing-qr.png decodable by jsqr', async () => {
    const { data, info } = await sharp(sample('sample-quishing-qr.png'))
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const decoded = jsQR(new Uint8ClampedArray(data), info.width, info.height);
    expect(decoded?.data).toBe(QUISHING_URL);
    expect(decoded?.data).toContain('https://');
  });

  it('still decodes the flyer QR after the browser shrinks it to 1000px for scanning', async () => {
    const { data, info } = await sharp(sample('sample-quishing-qr.png'))
      .resize(1000, 1000, { fit: 'inside' })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    expect(jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data).toBe(QUISHING_URL);
  });
});
