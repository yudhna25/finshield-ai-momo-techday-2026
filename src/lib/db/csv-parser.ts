import { MAX_BATCH_CSV_ROWS } from '@/shared/constants';
import { BatchAlertRowSchema } from '@/shared/schemas';

export const MAX_CSV_BYTES = 512 * 1024; // 512 KB cap to prevent DoS before parsing

export class CsvValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CsvValidationError';
  }
}

export interface ParsedCsvRow {
  text?: string;
  url?: string;
  amountVnd?: number;
  recipientAccount?: string;
  bankCode?: string;
  deviceId?: string;
  accountAgeDays?: number;
  isOnSuspiciousCall?: boolean;
}

const HEADER_ALIASES: Record<string, keyof ParsedCsvRow> = {
  text: 'text',
  message: 'text',
  content: 'text',
  description: 'text',
  noi_dung: 'text',
  noidung: 'text',
  tin_nhan: 'text',
  tinnhan: 'text',
  mo_ta: 'text',

  url: 'url',
  link: 'url',
  duong_dan: 'url',
  duongdan: 'url',
  website: 'url',
  domain: 'url',

  amount: 'amountVnd',
  amount_vnd: 'amountVnd',
  amountvnd: 'amountVnd',
  so_tien: 'amountVnd',
  sotien: 'amountVnd',
  tien: 'amountVnd',

  recipient_account: 'recipientAccount',
  recipientaccount: 'recipientAccount',
  account: 'recipientAccount',
  account_number: 'recipientAccount',
  tai_khoan: 'recipientAccount',
  taikhoan: 'recipientAccount',
  stk: 'recipientAccount',
  so_tai_khoan: 'recipientAccount',

  bank_code: 'bankCode',
  bankcode: 'bankCode',
  bank: 'bankCode',
  ngan_hang: 'bankCode',
  nganhang: 'bankCode',
  ma_ngan_hang: 'bankCode',

  device_id: 'deviceId',
  deviceid: 'deviceId',
  device: 'deviceId',
  thiet_bi: 'deviceId',
  thietbi: 'deviceId',
  ma_thiet_bi: 'deviceId',

  account_age_days: 'accountAgeDays',
  accountagedays: 'accountAgeDays',
  age_days: 'accountAgeDays',
  tuoi_tai_khoan: 'accountAgeDays',
  tuoitaikhoan: 'accountAgeDays',

  is_on_suspicious_call: 'isOnSuspiciousCall',
  isonsuspiciouscall: 'isOnSuspiciousCall',
  on_call: 'isOnSuspiciousCall',
  dang_goi_dien: 'isOnSuspiciousCall',
  danggoidien: 'isOnSuspiciousCall',
  cuoc_goi: 'isOnSuspiciousCall',
};

function normalizeHeaderKey(raw: string): string {
  return raw
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function parseCsvRecords(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, '');
  const records: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      currentRow.push(currentField);
      currentField = '';
    } else if (ch === '\r' && next === '\n') {
      currentRow.push(currentField);
      records.push(currentRow);
      currentRow = [];
      currentField = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      currentRow.push(currentField);
      records.push(currentRow);
      currentRow = [];
      currentField = '';
    } else {
      currentField += ch;
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    records.push(currentRow);
  }

  return records.filter((row) => row.some((cell) => cell.trim().length > 0));
}

function parseVndAmount(raw: string): number | undefined {
  const cleaned = raw.trim().replace(/[đd₫\s]/gi, '');
  if (!cleaned) return undefined;
  // Strip thousand separators (15.000.000 or 15,000,000 or 15_000_000)
  const digitsOnly = cleaned.replace(/[.,_]/g, '');
  if (!/^\d+$/.test(digitsOnly)) return undefined;
  const num = Number(digitsOnly);
  return Number.isFinite(num) && num >= 0 ? num : undefined;
}

function parseIntNonNeg(raw: string): number | undefined {
  const cleaned = raw.trim();
  if (!/^\d+$/.test(cleaned)) return undefined;
  const num = Number.parseInt(cleaned, 10);
  return Number.isFinite(num) && num >= 0 ? num : undefined;
}

function parseBooleanCell(raw: string): boolean | undefined {
  const v = raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  if (!v) return undefined;
  if (['true', '1', 'yes', 'y', 'co', 'on'].includes(v)) return true;
  if (['false', '0', 'no', 'n', 'khong', 'off'].includes(v)) return false;
  return undefined;
}

export function parseAlertsCsv(csvText: string): ParsedCsvRow[] {
  if (!csvText || !csvText.replace(/^\uFEFF/, '').trim()) {
    throw new CsvValidationError('File CSV rỗng — cần ít nhất 1 dòng tiêu đề và 1 dòng dữ liệu.');
  }

  if (Buffer.byteLength(csvText, 'utf8') > MAX_CSV_BYTES) {
    throw new CsvValidationError(
      `Kích thước file CSV vượt quá giới hạn ${Math.round(MAX_CSV_BYTES / 1024)} KB.`,
    );
  }

  const records = parseCsvRecords(csvText);
  if (records.length < 2) {
    throw new CsvValidationError('File CSV cần có dòng tiêu đề và ít nhất 1 dòng giao dịch.');
  }

  const headerCells = records[0];
  const columnMap = headerCells.map((h) => HEADER_ALIASES[normalizeHeaderKey(h)] ?? null);

  if (!columnMap.some((c) => c !== null)) {
    throw new CsvValidationError(
      'Không nhận diện được cột hợp lệ. Dùng các cột: text/noi_dung, amount_vnd/so_tien, recipient_account/tai_khoan, url, bank_code, device_id, account_age_days.',
    );
  }

  const dataRows = records.slice(1);
  if (dataRows.length > MAX_BATCH_CSV_ROWS) {
    throw new CsvValidationError(
      `Vượt quá giới hạn ${MAX_BATCH_CSV_ROWS} dòng/lượt tải (file hiện có ${dataRows.length} dòng). Vui lòng chia nhỏ file để đảm bảo xử lý nhanh $0.`,
    );
  }

  const parsed: ParsedCsvRow[] = [];
  for (const row of dataRows) {
    const obj: ParsedCsvRow = {};
    for (let i = 0; i < columnMap.length; i += 1) {
      const key = columnMap[i];
      if (!key) continue;
      const cell = (row[i] ?? '').trim();
      if (!cell) continue;

      switch (key) {
        case 'text':
          obj.text = cell.slice(0, 4000);
          break;
        case 'url':
          obj.url = cell.slice(0, 2048);
          break;
        case 'recipientAccount':
          obj.recipientAccount = cell.slice(0, 64);
          break;
        case 'bankCode':
          obj.bankCode = cell.slice(0, 32);
          break;
        case 'deviceId':
          obj.deviceId = cell.slice(0, 128);
          break;
        case 'amountVnd':
          obj.amountVnd = parseVndAmount(cell);
          break;
        case 'accountAgeDays':
          obj.accountAgeDays = parseIntNonNeg(cell);
          break;
        case 'isOnSuspiciousCall':
          obj.isOnSuspiciousCall = parseBooleanCell(cell);
          break;
      }
    }

    if (obj.text || obj.url || obj.recipientAccount) {
      const validated = BatchAlertRowSchema.parse(obj);
      parsed.push(validated);
    }
  }

  if (parsed.length === 0) {
    throw new CsvValidationError(
      'Không tìm thấy dòng giao dịch nào có nội dung, URL hoặc số tài khoản hợp lệ.',
    );
  }

  return parsed;
}
