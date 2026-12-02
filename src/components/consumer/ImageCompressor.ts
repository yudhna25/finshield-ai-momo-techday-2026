import jsQR from 'jsqr';
import { MAX_CLIENT_IMAGE_BYTES, MAX_CLIENT_IMAGE_DIMENSION } from '@/shared/constants';
import type { ClientImageMeta } from '@/shared/types';

/**
 * Xử lý ảnh người dùng tải lên ngay trên trình duyệt, trước khi gửi tới AI:
 * 1. chặn file không phải ảnh JPG/PNG/WebP (kiểm tra cả byte đầu file, không chỉ đuôi);
 * 2. đọc EXIF `Software`, tính SHA-256 và giải mã QR trên ảnh GỐC;
 * 3. giữ nguyên byte gốc nếu ảnh <= 1.5 MB và <= 1600px (bảo toàn dấu vết ELA cho Lane 1),
 *    ngược lại mới nén lại bằng canvas để không vượt giới hạn 4.5 MB của Vercel.
 *
 * Các hàm thuần (không cần DOM) được export riêng để test bằng Vitest.
 */

export type AcceptedImageMime = 'image/jpeg' | 'image/png' | 'image/webp';

export const ACCEPTED_IMAGE_TYPES: AcceptedImageMime[] = ['image/jpeg', 'image/png', 'image/webp'];
/** Ảnh gốc lớn hơn mức này dễ làm treo trình duyệt điện thoại khi giải mã. */
export const MAX_INPUT_IMAGE_BYTES = 20 * 1024 * 1024;
/**
 * Giải mã QR trên ảnh thu nhỏ tối đa cỡ này. Đo bằng jsqr: ảnh nhiều hạt (ảnh chụp thật)
 * mất ~3,2 giây ở 1600px nhưng ~0,4–0,7 giây ở 800–1000px; ảnh chụp màn hình phẳng chỉ vài chục ms.
 * 1000px vẫn đủ nét cho mã QR chiếm >= 1/5 chiều ngang ảnh.
 */
const QR_SCAN_MAX_DIMENSION = 1000;
const JPEG_QUALITY_STEPS = [0.86, 0.78, 0.68, 0.56];

export class ImageInputError extends Error {}

export interface PreparedImage {
  imageBase64: string;
  clientImageMeta: ClientImageMeta;
  decodedQrPayload?: string;
  /** Kích thước thực gửi đi (byte), để hiện cho người dùng. */
  sentBytes: number;
}

/** Nhận dạng định dạng qua "magic bytes" thay vì tin vào đuôi file. */
export function sniffImageMime(bytes: Uint8Array): AcceptedImageMime | undefined {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
  ) {
    return 'image/png';
  }
  if (
    bytes.length >= 12 &&
    ascii(bytes, 0, 4) === 'RIFF' &&
    ascii(bytes, 8, 4) === 'WEBP'
  ) {
    return 'image/webp';
  }
  return undefined;
}

/** Thông báo lỗi tiếng Việt nếu file không dùng được; `null` nếu ổn. Chỉ dựa vào tên/loại/kích thước. */
export function describeFileProblem(file: { name: string; type: string; size: number }): string | null {
  const type = file.type.toLowerCase();
  const name = file.name.toLowerCase();
  if (type === 'image/heic' || type === 'image/heif' || /\.(heic|heif)$/.test(name)) {
    return 'Ảnh HEIC của iPhone chưa được hỗ trợ. Hãy chụp màn hình ảnh đó rồi tải ảnh chụp màn hình lên.';
  }
  const looksLikeImage = ACCEPTED_IMAGE_TYPES.includes(type as AcceptedImageMime) || /\.(jpe?g|png|webp)$/.test(name);
  if (!looksLikeImage) {
    return 'Chỉ nhận ảnh JPG, PNG hoặc WebP (ảnh chụp màn hình chat, bill, mã QR). File này không phải ảnh.';
  }
  if (file.size === 0) return 'File ảnh bị rỗng. Hãy chọn ảnh khác.';
  if (file.size > MAX_INPUT_IMAGE_BYTES) return 'Ảnh quá lớn (trên 20 MB). Hãy chụp màn hình rồi tải ảnh chụp lên.';
  return null;
}

export function shouldReencodeImage(meta: { bytes: number; width: number; height: number; mimeType: string }): boolean {
  if (!ACCEPTED_IMAGE_TYPES.includes(meta.mimeType as AcceptedImageMime)) return true;
  return meta.bytes > MAX_CLIENT_IMAGE_BYTES || Math.max(meta.width, meta.height) > MAX_CLIENT_IMAGE_DIMENSION;
}

/** Thu nhỏ giữ tỉ lệ để cạnh dài nhất <= `max`. */
export function fitWithin(width: number, height: number, max: number): { width: number; height: number } {
  const longest = Math.max(width, height);
  if (longest <= max) return { width, height };
  const scale = max / longest;
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes as BufferSource);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

function ascii(bytes: Uint8Array, start: number, length: number): string {
  let out = '';
  for (let i = start; i < start + length && i < bytes.length; i += 1) out += String.fromCharCode(bytes[i]);
  return out;
}

/** Đọc thẻ `Software` (0x0131) trong IFD0 của khối TIFF/EXIF bắt đầu tại `tiff`. */
function readTiffSoftware(bytes: Uint8Array, tiff: number): string | undefined {
  const order = ascii(bytes, tiff, 2);
  if (order !== 'II' && order !== 'MM') return undefined;
  const little = order === 'II';
  const u16 = (at: number) => (little ? bytes[at] | (bytes[at + 1] << 8) : (bytes[at] << 8) | bytes[at + 1]);
  const u32 = (at: number) =>
    little
      ? (bytes[at] | (bytes[at + 1] << 8) | (bytes[at + 2] << 16) | (bytes[at + 3] << 24)) >>> 0
      : ((bytes[at] << 24) | (bytes[at + 1] << 16) | (bytes[at + 2] << 8) | bytes[at + 3]) >>> 0;

  const ifd0 = tiff + u32(tiff + 4);
  if (ifd0 + 2 > bytes.length) return undefined;
  const count = u16(ifd0);
  for (let i = 0; i < count; i += 1) {
    const entry = ifd0 + 2 + i * 12;
    if (entry + 12 > bytes.length) return undefined;
    if (u16(entry) !== 0x0131 || u16(entry + 2) !== 2) continue; // Software, kiểu ASCII
    const length = u32(entry + 4);
    const start = length <= 4 ? entry + 8 : tiff + u32(entry + 8);
    if (start + length > bytes.length) return undefined;
    return ascii(bytes, start, length).replace(/\0+$/, '').trim() || undefined;
  }
  return undefined;
}

function findExifTiffOffset(bytes: Uint8Array): number | undefined {
  const mime = sniffImageMime(bytes);
  if (mime === 'image/jpeg') {
    let i = 2;
    while (i + 4 <= bytes.length && bytes[i] === 0xff) {
      const marker = bytes[i + 1];
      if (marker === 0xda || marker === 0xd9) break; // bắt đầu dữ liệu ảnh -> hết metadata
      const length = (bytes[i + 2] << 8) | bytes[i + 3];
      if (marker === 0xe1 && ascii(bytes, i + 4, 6) === 'Exif\0\0') return i + 10;
      i += 2 + length;
    }
    return undefined;
  }
  if (mime === 'image/png') {
    let i = 8;
    while (i + 8 <= bytes.length) {
      const length = ((bytes[i] << 24) | (bytes[i + 1] << 16) | (bytes[i + 2] << 8) | bytes[i + 3]) >>> 0;
      if (ascii(bytes, i + 4, 4) === 'eXIf') return i + 8;
      if (ascii(bytes, i + 4, 4) === 'IDAT') break;
      i += 12 + length;
    }
    return undefined;
  }
  if (mime === 'image/webp') {
    let i = 12;
    while (i + 8 <= bytes.length) {
      const id = ascii(bytes, i, 4);
      const length = bytes[i + 4] | (bytes[i + 5] << 8) | (bytes[i + 6] << 16) | (bytes[i + 7] << 24);
      if (id === 'EXIF') {
        const start = i + 8;
        return ascii(bytes, start, 6) === 'Exif\0\0' ? start + 6 : start;
      }
      i += 8 + length + (length % 2);
    }
  }
  return undefined;
}

/** Tên phần mềm chỉnh ảnh hay gặp, dùng khi metadata không theo chuẩn EXIF (vd PNG tEXt, XMP). */
const EDITOR_MARKER = /(Adobe Photoshop|Photoshop|Canva|PicsArt|Snapseed|GIMP|Lightroom|Meitu|Pixlr)[\x20-\x7e]{0,60}/;
const METADATA_SCAN_BYTES = 256 * 1024;

/**
 * Đọc chữ ký phần mềm trên BYTE GỐC (trước khi nén). Ưu tiên thẻ EXIF `Software`;
 * nếu không có thì dò tên các app chỉnh ảnh phổ biến trong phần đầu file.
 */
export function extractExifSoftwareTag(bytes: Uint8Array): string | undefined {
  const tiff = findExifTiffOffset(bytes);
  const fromExif = tiff !== undefined ? readTiffSoftware(bytes, tiff) : undefined;
  if (fromExif) return fromExif.slice(0, 160);

  const head = ascii(bytes, 0, Math.min(bytes.length, METADATA_SCAN_BYTES));
  const match = head.match(EDITOR_MARKER);
  return match ? match[0].trim().slice(0, 160) : undefined;
}

/** Giải mã QR từ mảng pixel RGBA. Trả về nội dung QR hoặc `undefined`. */
export function decodeQrFromPixels(data: Uint8ClampedArray, width: number, height: number): string | undefined {
  // Thử cả màu đảo để đọc được ảnh chụp màn hình QR ở chế độ tối (máy không có BarcodeDetector như Windows/iOS).
  // jsqr chỉ chạy lượt đảo màu khi lượt thường không thấy mã, nên ảnh QR bình thường không chậm thêm;
  // ảnh không có QR thì chậm thêm ~0,2–0,3 giây ở 1000px (đã đo), chấp nhận được.
  const result = jsQR(data, width, height, { inversionAttempts: 'attemptBoth' });
  const text = result?.data?.trim();
  return text ? text.slice(0, 2048) : undefined;
}

// ---------------------------------------------------------------------------
// Phần dưới đây cần trình duyệt (canvas, createImageBitmap, FileReader).

/** Kiểu tối thiểu của BarcodeDetector (chưa có trong lib DOM của TypeScript). */
interface NativeBarcodeDetector {
  detect(source: ImageBitmap): Promise<{ rawValue: string }[]>;
}
type NativeBarcodeDetectorCtor = {
  new (options: { formats: string[] }): NativeBarcodeDetector;
  getSupportedFormats?: () => Promise<string[]>;
};

/** Đọc QR bằng BarcodeDetector của trình duyệt nếu có; mọi lỗi đều trả undefined để rơi về jsqr. */
async function detectQrNative(bitmap: ImageBitmap): Promise<string | undefined> {
  const Ctor = (globalThis as unknown as { BarcodeDetector?: NativeBarcodeDetectorCtor }).BarcodeDetector;
  if (!Ctor) return undefined;
  try {
    const formats = (await Ctor.getSupportedFormats?.()) ?? ['qr_code'];
    if (!formats.includes('qr_code')) return undefined;
    const codes = await new Ctor({ formats: ['qr_code'] }).detect(bitmap);
    const text = codes.find((c) => c.rawValue?.trim())?.rawValue.trim();
    return text ? text.slice(0, 2048) : undefined;
  } catch {
    return undefined;
  }
}
// ---------------------------------------------------------------------------

function readAsDataUri(blob: Blob, mime: AcceptedImageMime): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result);
      // Ghi lại đúng loại ảnh đã nhận dạng (file.type có thể rỗng hoặc sai).
      resolve(`data:${mime};base64,${result.slice(result.indexOf(',') + 1)}`);
    };
    reader.onerror = () => reject(reader.error ?? new Error('read failed'));
    reader.readAsDataURL(blob);
  });
}

function makeCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new ImageInputError('Trình duyệt không hỗ trợ xử lý ảnh. Hãy thử trình duyệt khác.');
  // Mặc định trình duyệt thu nhỏ chất lượng thấp -> mã QR trong ảnh lớn bị nhòe, jsqr không đọc được.
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  return { canvas, ctx };
}

function canvasToJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('toBlob failed'))), 'image/jpeg', quality);
  });
}

async function compressBitmap(bitmap: ImageBitmap, maxBytes: number): Promise<Blob> {
  for (const dimension of [MAX_CLIENT_IMAGE_DIMENSION, 1280, 960, 720]) {
    const target = fitWithin(bitmap.width, bitmap.height, dimension);
    const out = makeCanvas(target.width, target.height);
    out.ctx.fillStyle = '#ffffff';
    out.ctx.fillRect(0, 0, target.width, target.height);
    out.ctx.drawImage(bitmap, 0, 0, target.width, target.height);
    for (const quality of JPEG_QUALITY_STEPS) {
      const blob = await canvasToJpeg(out.canvas, quality);
      if (blob.size <= maxBytes) return blob;
    }
  }
  throw new ImageInputError('Ảnh quá chi tiết nên không nén được. Hãy chụp màn hình rồi tải ảnh chụp lên.');
}

export async function fitPreparedImage(image: PreparedImage, maxBytes: number): Promise<PreparedImage> {
  if (image.sentBytes <= maxBytes) return image;
  const bitmap = await createImageBitmap(await (await fetch(image.imageBase64)).blob());
  try {
    const blob = await compressBitmap(bitmap, maxBytes);
    return {
      ...image,
      imageBase64: await readAsDataUri(blob, 'image/jpeg'),
      clientImageMeta: { ...image.clientImageMeta, wasReencoded: true },
      sentBytes: blob.size,
    };
  } finally {
    bitmap.close();
  }
}

export async function processUploadedImage(file: File, maxBytes = MAX_CLIENT_IMAGE_BYTES): Promise<PreparedImage> {
  const problem = describeFileProblem(file);
  if (problem) throw new ImageInputError(problem);

  const bytes = new Uint8Array(await file.arrayBuffer());
  const mime = sniffImageMime(bytes);
  if (!mime) {
    throw new ImageInputError('File này không phải ảnh JPG, PNG hoặc WebP thật (có thể đã bị đổi đuôi).');
  }

  // Bước 1: mọi thứ cần ảnh gốc được làm trước khi nén.
  const softwareTag = extractExifSoftwareTag(bytes);
  const imageSha256 = await sha256Hex(bytes);

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new ImageInputError('Không đọc được ảnh này (có thể file bị hỏng). Hãy thử ảnh khác.');
  }

  try {
    const { width, height } = bitmap;

    // Ưu tiên bộ đọc mã vạch có sẵn của trình duyệt (Chrome Android/macOS): đọc trên ảnh gốc, nhanh
    // và tốt hơn jsqr với ảnh chụp nhiều hạt. Không có / không đọc được thì mới dùng jsqr.
    let decodedQrPayload = await detectQrNative(bitmap);
    if (!decodedQrPayload) {
      // Nhường 1 khung hình để dòng "Đang đọc ảnh…" kịp hiện trước khi jsqr chiếm luồng chính.
      await new Promise((resolve) => setTimeout(resolve, 0));
      const scan = fitWithin(width, height, QR_SCAN_MAX_DIMENSION);
      const scanCanvas = makeCanvas(scan.width, scan.height);
      scanCanvas.ctx.drawImage(bitmap, 0, 0, scan.width, scan.height);
      const pixels = scanCanvas.ctx.getImageData(0, 0, scan.width, scan.height);
      decodedQrPayload = decodeQrFromPixels(pixels.data, scan.width, scan.height);
    }

    const meta: ClientImageMeta = {
      originalBytes: file.size,
      width,
      height,
      mimeType: mime,
      softwareTag,
      wasReencoded: false,
      imageSha256,
    };

    // Bước 2: ảnh đã đủ nhỏ -> gửi nguyên byte gốc để giữ dấu vết chỉnh sửa.
    if (file.size <= maxBytes && !shouldReencodeImage({ bytes: file.size, width, height, mimeType: mime })) {
      return { imageBase64: await readAsDataUri(file, mime), clientImageMeta: meta, decodedQrPayload, sentBytes: file.size };
    }

    // Bước 3: nén lại bằng canvas, nền trắng cho ảnh PNG trong suốt.
    const blob = await compressBitmap(bitmap, maxBytes);

    return {
      imageBase64: await readAsDataUri(blob, 'image/jpeg'),
      clientImageMeta: { ...meta, wasReencoded: true },
      decodedQrPayload,
      sentBytes: blob.size,
    };
  } finally {
    bitmap.close();
  }
}
