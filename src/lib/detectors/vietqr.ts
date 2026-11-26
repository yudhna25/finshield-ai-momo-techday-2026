import jsQR from 'jsqr';
import sharp from 'sharp';
import bankNames from '../../../data/napas-bins.json';
import type { DecodedVietQR, ForensicsSignal } from '@/shared/types';

import { MAX_CLIENT_IMAGE_BYTES } from '@/shared/constants';
const MAX_IMAGE_PIXELS = 4_000_000;
const MAX_PAYLOAD_BYTES = 4096;
const banks: Readonly<Record<string, string>> = bankNames;

export async function decodeQrFromImageBase64(imageBase64: string): Promise<string | null> {
  const base64 = imageBase64.replace(/^data:image\/[\w.+-]+;base64,/i, '');
  if (!base64 || base64.length > Math.ceil(MAX_CLIENT_IMAGE_BYTES / 3) * 4) return null;

  try {
    const { data, info } = await sharp(Buffer.from(base64, 'base64'), {
      limitInputPixels: MAX_IMAGE_PIXELS,
    }).toColourspace('srgb').ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const pixels = new Uint8ClampedArray(data.buffer, data.byteOffset, data.byteLength);
    return jsQR(pixels, info.width, info.height)?.data ?? null;
  } catch {
    return null;
  }
}

function parseTlv(bytes: Buffer): Map<string, Buffer> | undefined {
  const fields = new Map<string, Buffer>();
  for (let offset = 0; offset < bytes.length;) {
    const header = bytes.toString('latin1', offset, offset + 4);
    if (!/^\d{4}$/.test(header)) return undefined;
    const tag = header.slice(0, 2);
    const start = offset + 4;
    const end = start + Number(header.slice(2));
    if (end > bytes.length || end === start || fields.has(tag)) return undefined;
    fields.set(tag, bytes.subarray(start, end));
    offset = end;
  }
  return fields;
}

function crc16(bytes: Buffer): string {
  let crc = 0xffff;
  for (const byte of bytes) {
    crc ^= byte << 8;
    for (let bit = 0; bit < 8; bit++) {
      crc = ((crc << 1) ^ (crc & 0x8000 ? 0x1021 : 0)) & 0xffff;
    }
  }
  return crc.toString(16).padStart(4, '0').toUpperCase();
}

export function parseVietQrPayload(payload: string): {
  decoded?: DecodedVietQR;
  extractedUrl?: string;
  signals: ForensicsSignal[];
} {
  if (Buffer.byteLength(payload) > MAX_PAYLOAD_BYTES) return { signals: [] };
  const url = payload.trim();
  if (/^https?:\/\//i.test(url) && URL.canParse(url)) {
    return {
      extractedUrl: url,
      signals: [{
        id: 'vietqr-url', layer: 'DETERMINISTIC', category: 'VIETQR', severity: 'CAUTION',
        title: 'QR chứa liên kết web', evidence: 'Mã QR mở một trang web.', scoreDelta: 10,
      }],
    };
  }

  if (!payload.startsWith('000201') || !payload.includes('0010A000000727')) {
    return { signals: [] };
  }

  const decoded: DecodedVietQR = { rawPayload: payload, crcValid: false };
  const bytes = Buffer.from(payload, 'utf8');
  const fields = parseTlv(bytes);
  const network = parseTlv(fields?.get('38') ?? Buffer.alloc(0));
  const recipient = parseTlv(network?.get('01') ?? Buffer.alloc(0));
  const bankBin = recipient?.get('00')?.toString();
  const accountNumber = recipient?.get('01')?.toString();
  const checksum = bytes.subarray(-8).toString('latin1');
  const crcValid = /^6304[0-9a-f]{4}$/i.test(checksum)
    && crc16(bytes.subarray(0, -4)) === checksum.slice(4).toUpperCase();

  if (!crcValid) {
    return {
      decoded,
      signals: [{
        id: 'vietqr-crc', layer: 'DETERMINISTIC', category: 'VIETQR', severity: 'CRITICAL',
        title: 'VietQR sai mã kiểm tra CRC', evidence: 'CRC-16 thiếu hoặc không khớp dữ liệu QR.', scoreDelta: 65,
      }],
    };
  }

  decoded.crcValid = true;
  if (!fields || fields.get('63')?.byteOffset !== bytes.byteOffset + bytes.length - 4
    || network?.get('00')?.toString() !== 'A000000727'
    || !bankBin || !/^\d{6}$/.test(bankBin) || !accountNumber || !/^\d+$/.test(accountNumber)) {
    return {
      decoded,
      signals: [{
        id: 'vietqr-format', layer: 'DETERMINISTIC', category: 'VIETQR', severity: 'HIGH',
        title: 'Cấu trúc VietQR không hợp lệ', evidence: 'Không đọc được thông tin ngân hàng hoặc người nhận.', scoreDelta: 35,
      }],
    };
  }

  decoded.bankBin = bankBin;
  decoded.bankName = banks[bankBin];
  decoded.accountNumber = accountNumber;
  decoded.merchantName = fields.get('59')?.toString();
  const additionalData = fields.get('62');
  if (additionalData) decoded.purpose = parseTlv(additionalData)?.get('08')?.toString();

  const amount = fields.get('54')?.toString();
  if (fields.get('53')?.toString() === '704' && amount && /^\d{1,13}(?:\.0{1,2})?$/.test(amount)) {
    decoded.amountVnd = Number(amount);
  }

  return { decoded, signals: [] };
}
