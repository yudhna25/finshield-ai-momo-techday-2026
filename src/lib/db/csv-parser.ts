import { MAX_BATCH_CSV_ROWS } from '@/shared/constants';
import { BatchAlertRowSchema } from '@/shared/schemas';

export const MAX_CSV_BYTES = 512 * 1024; // 512 KB cap to prevent DoS before parsing
const MAX_ACCOUNT_AGE_DAYS = 2_147_483_647; // PostgreSQL INTEGER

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

export function getBatchRowError(row: ParsedCsvRow): string | undefined {
  if (!row.text?.trim() && !row.url?.trim() && !row.recipientAccount?.trim()) {
    return 'Cần có nội dung, URL hoặc số tài khoản.';
  }
  if (row.amountVnd !== undefined && (!Number.isSafeInteger(row.amountVnd) || row.amountVnd < 0)) {
    return 'Số tiền phải là số nguyên VNĐ không âm trong phạm vi hợp lệ.';
  }
  if (row.accountAgeDays !== undefined && (
    !Number.isInteger(row.accountAgeDays) || row.accountAgeDays < 0 || row.accountAgeDays > MAX_ACCOUNT_AGE_DAYS
  )) {
    return `Tuổi tài khoản phải là số nguyên từ 0 đến ${MAX_ACCOUNT_AGE_DAYS} ngày.`;
  }
  return undefined;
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
    if (currentRow.length > 1 || fieldJustClosedQuote || currentField.trim()) {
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
        `Lỗi cú pháp CSV tại dòng ${lineNumber}: có ký tự thừa sau dấu ngoặc kép đóng.`,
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

  if (currentField.length > 0 || currentRow.length > 0 || fieldJustClosedQuote) {
    pushRecordIfNonEmpty();
  }

  return records;
}

function parseVndAmount(raw: string, rowNumber: number): number {
  const cleaned = raw.replace(/[ \t\u00a0\u202f]*(?:vn[dđ]|đ|₫|d)$/i, '');
  const validPlain = /^\d+$/.test(cleaned);
  const grouped = /^\d{1,3}([.,_ \u00a0\u202f])\d{3}(?:\1\d{3})*$/;
  if (!validPlain && !grouped.test(cleaned)) {
    throw new CsvValidationError(
      `Lỗi định dạng CSV tại dòng ${rowNumber}: số tiền phải là số nguyên VNĐ, có thể dùng một kiểu dấu phân tách hàng nghìn.`,
    );
  }
  return Number(cleaned.replace(/[^0-9]/g, ''));
}

function parseAccountAge(raw: string, rowNumber: number): number {
  if (!/^\d+$/.test(raw)) {
    throw new CsvValidationError(
      `Lỗi định dạng CSV tại dòng ${rowNumber}: tuổi tài khoản phải là số nguyên không âm.`,
    );
  }
  return Number(raw);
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
    `Lỗi định dạng CSV tại dòng ${rowNumber}: cờ cuộc gọi phải là true/false hoặc có/không.`,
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

  const header = records[0];
  const columnMap = header.cells.map((cell, index) => {
    const key = normalizeHeaderKey(cell);
    if (!Object.hasOwn(HEADER_ALIASES, key)) {
      throw new CsvValidationError(`CSV dòng ${header.lineNumber}: cột ${index + 1} không được hỗ trợ.`);
    }
    return HEADER_ALIASES[key];
  });
  if (new Set(columnMap).size !== columnMap.length) {
    throw new CsvValidationError(`CSV dòng ${header.lineNumber}: có cột trùng nhau.`);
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
    if (row.length !== columnMap.length) {
      throw new CsvValidationError(
        `CSV dòng ${csvLineNo}: cần ${columnMap.length} ô, nhận được ${row.length}. Bọc ô có dấu phẩy bằng ngoặc kép.`,
      );
    }
    const obj: ParsedCsvRow = {};
    for (let i = 0; i < columnMap.length; i += 1) {
      const key = columnMap[i];
      const cell = row[i].trim();
      if (!cell) continue;

      switch (key) {
        case 'text':
        case 'url':
        case 'recipientAccount':
        case 'bankCode':
        case 'deviceId':
          obj[key] = cell;
          break;
        case 'amountVnd':
          obj.amountVnd = parseVndAmount(cell, csvLineNo);
          break;
        case 'accountAgeDays':
          obj.accountAgeDays = parseAccountAge(cell, csvLineNo);
          break;
        case 'isOnSuspiciousCall':
          obj.isOnSuspiciousCall = parseBooleanCell(cell, csvLineNo);
          break;
      }
    }

    const rowError = getBatchRowError(obj);
    if (rowError) throw new CsvValidationError(`CSV dòng ${csvLineNo}: ${rowError}`);
    const validated = BatchAlertRowSchema.safeParse(obj);
    if (!validated.success) {
      const field = validated.error.issues[0].path[0];
      const column = columnMap.findIndex((key) => key === field) + 1;
      throw new CsvValidationError(`CSV dòng ${csvLineNo}: giá trị ở cột ${column} vượt giới hạn.`);
    }
    parsed.push(validated.data);
  }

  return parsed;
}
