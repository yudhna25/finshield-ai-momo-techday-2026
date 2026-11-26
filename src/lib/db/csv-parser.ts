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

interface RawCsvRecord {
  cells: string[];
  lineNumber: number;
}

function parseCsvRecords(input: string): RawCsvRecord[] {
  const text = input.replace(/^\uFEFF/, '');
  const records: RawCsvRecord[] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;
  let fieldJustClosedQuote = false;
  let lineNumber = 1;
  let recordStartLine = 1;
  let quoteStartLine = 1;

  const pushRecordIfNonEmpty = () => {
    currentRow.push(currentField);
    if (currentRow.some((cell) => cell.trim().length > 0)) {
      records.push({ cells: currentRow, lineNumber: recordStartLine });
    }
    currentRow = [];
    currentField = '';
    fieldJustClosedQuote = false;
  };

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
        fieldJustClosedQuote = true;
      } else {
        if (ch === '\n' || (ch === '\r' && next !== '\n')) {
          lineNumber += 1;
        }
        currentField += ch;
      }
      continue;
    }

    if (fieldJustClosedQuote) {
      if (ch === ',') {
        currentRow.push(currentField);
        currentField = '';
        fieldJustClosedQuote = false;
        continue;
      }
      if (ch === '\r' && next === '\n') {
        pushRecordIfNonEmpty();
        lineNumber += 1;
        recordStartLine = lineNumber;
        i += 1;
        continue;
      }
      if (ch === '\n' || ch === '\r') {
        pushRecordIfNonEmpty();
        lineNumber += 1;
        recordStartLine = lineNumber;
        continue;
      }
      if (ch === ' ' || ch === '\t') {
        continue;
      }
      throw new CsvValidationError(
        `Lỗi cú pháp CSV tại dòng ${lineNumber}: ký tự thừa "${ch}" sau dấu ngoặc kép đóng.`,
      );
    }

    if (ch === '"') {
      if (currentField.trim().length > 0) {
        throw new CsvValidationError(
          `Lỗi cú pháp CSV tại dòng ${lineNumber}: dấu ngoặc kép (") xuất hiện sai vị trí giữa ô không bọc ngoặc.`,
        );
      }
      currentField = '';
      inQuotes = true;
      quoteStartLine = lineNumber;
    } else if (ch === ',') {
      currentRow.push(currentField);
      currentField = '';
    } else if (ch === '\r' && next === '\n') {
      pushRecordIfNonEmpty();
      lineNumber += 1;
      recordStartLine = lineNumber;
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      pushRecordIfNonEmpty();
      lineNumber += 1;
      recordStartLine = lineNumber;
    } else {
      currentField += ch;
    }
  }

  if (inQuotes) {
    throw new CsvValidationError(
      `Lỗi cú pháp CSV tại dòng ${quoteStartLine}: thiếu dấu ngoặc kép đóng (").`,
    );
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    pushRecordIfNonEmpty();
  }

  return records;
}

function parseVndAmount(raw: string, rowNumber: number): number {
  const cleaned = raw
    .trim()
    .replace(/\s*(?:vn[dđ]|đ|₫|d)$/i, '')
    .replace(/\s+/g, '');

  const validPlain = /^\d+$/.test(cleaned);
  const validDotThousands = /^\d{1,3}(?:\.\d{3})+$/.test(cleaned);
  const validCommaThousands = /^\d{1,3}(?:,\d{3})+$/.test(cleaned);
  const validUnderscoreThousands = /^\d{1,3}(?:_\d{3})+$/.test(cleaned);

  if (!validPlain && !validDotThousands && !validCommaThousands && !validUnderscoreThousands) {
    throw new CsvValidationError(
      `Lỗi định dạng CSV tại dòng ${rowNumber}: giá trị số tiền "${raw}" không hợp lệ (chỉ chấp nhận số nguyên VNĐ hoặc phân tách hàng nghìn đúng chuẩn).`,
    );
  }

  const digitsOnly = cleaned.replace(/[.,_]/g, '');
  const num = Number(digitsOnly);
  if (!Number.isSafeInteger(num) || num < 0) {
    throw new CsvValidationError(
      `Lỗi định dạng CSV tại dòng ${rowNumber}: giá trị số tiền "${raw}" vượt phạm vi hợp lệ.`,
    );
  }
  return num;
}

function parseIntNonNeg(raw: string, rowNumber: number, fieldLabel: string): number {
  const cleaned = raw.trim();
  if (!/^\d+$/.test(cleaned)) {
    throw new CsvValidationError(
      `Lỗi định dạng CSV tại dòng ${rowNumber}: giá trị ${fieldLabel} "${raw}" phải là số nguyên không âm.`,
    );
  }
  const num = Number.parseInt(cleaned, 10);
  if (!Number.isFinite(num) || num < 0) {
    throw new CsvValidationError(
      `Lỗi định dạng CSV tại dòng ${rowNumber}: giá trị ${fieldLabel} "${raw}" không hợp lệ.`,
    );
  }
  return num;
}

function parseBooleanCell(raw: string, rowNumber: number): boolean {
  const v = raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  if (['true', '1', 'yes', 'y', 'co', 'on'].includes(v)) return true;
  if (['false', '0', 'no', 'n', 'khong', 'off'].includes(v)) return false;
  throw new CsvValidationError(
    `Lỗi định dạng CSV tại dòng ${rowNumber}: giá trị boolean "${raw}" không hợp lệ (dùng true/false hoặc có/không).`,
  );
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

  const headerCells = records[0].cells;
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
  for (const record of dataRows) {
    const row = record.cells;
    const csvLineNo = record.lineNumber;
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
          obj.amountVnd = parseVndAmount(cell, csvLineNo);
          break;
        case 'accountAgeDays':
          obj.accountAgeDays = parseIntNonNeg(cell, csvLineNo, 'tuoi_tai_khoan');
          break;
        case 'isOnSuspiciousCall':
          obj.isOnSuspiciousCall = parseBooleanCell(cell, csvLineNo);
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
