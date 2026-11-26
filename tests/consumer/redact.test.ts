import { describe, it, expect } from 'vitest';
import { redactPii } from '@/app/api/shield/_lib/redact';

describe('Lane 2 PII redaction before sending signals to Ops', () => {
  it('masks phone numbers in common Vietnamese formats', () => {
    expect(redactPii('Gọi 0912345678 ngay')).toBe('Gọi ***5678 ngay');
    expect(redactPii('Gọi 0912 345 678 ngay')).toBe('Gọi ***5678 ngay');
    expect(redactPii('Gọi 0912.345.678 ngay')).toBe('Gọi ***5678 ngay');
    expect(redactPii('Gọi +84 912 345 678')).toBe('Gọi ***5678');
  });

  it('masks bank accounts and CCCD numbers', () => {
    expect(redactPii('STK 9704070000008821 VCB')).toBe('STK ***8821 VCB');
    expect(redactPii('STK 1903 4567 8901 23')).toBe('STK ***0123');
    expect(redactPii('CCCD 001203004567')).toBe('CCCD ***4567');
  });

  it('keeps money amounts and short numbers readable', () => {
    expect(redactPii('Chuyển 15.000.000đ trong 15 phút')).toBe('Chuyển 15.000.000đ trong 15 phút');
    expect(redactPii('Hoàn 8,500,000 rồi gọi 0912345678')).toBe('Hoàn 8,500,000 rồi gọi ***5678');
    expect(redactPii('Gói 4 triệu/tháng, mã 1234')).toBe('Gói 4 triệu/tháng, mã 1234');
  });
});
