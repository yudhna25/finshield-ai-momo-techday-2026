/**
 * Lớp che PII cuối cùng của Lane 2, chạy trước khi ghi tín hiệu sang `/ops`.
 * Lane 1 đã che một lần; lớp này chặn thêm các dạng còn lọt (SĐT có dấu cách/chấm,
 * STK, CCCD). Số tiền viết kiểu "15.000.000" được giữ nguyên để Ops còn đọc được.
 */

// Không được dính vào số đứng trước/sau (vd "345.678" trong SĐT "0912.345.678" không phải số tiền).
const AMOUNT = /(?<!\d|\d[.,])[1-9]\d{0,2}(?:([.,])\d{3})(?:\1\d{3})*(?!\d|[.,]\d)/g;
// Từ 8 chữ số trở lên, cho phép dấu cách / chấm / gạch giữa các số, có thể có +84 ở đầu.
const LONG_NUMBER = /\+?\d(?:[\s.-]?\d){7,}/g;
const PLACEHOLDER = /(\d+)/g;

function maskNumber(match: string): string {
  const digits = match.replace(/\D/g, '');
  return `***${digits.slice(-4)}`;
}

export function redactPii(text: string): string {
  if (!text) return text;
  const amounts: string[] = [];
  const protectedText = text.replace(AMOUNT, (m) => {
    amounts.push(m);
    return `${amounts.length - 1}`;
  });
  return protectedText
    .replace(LONG_NUMBER, maskNumber)
    .replace(PLACEHOLDER, (_, i: string) => amounts[Number(i)]);
}
