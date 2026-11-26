import { describe, it, expect } from 'vitest';
import { describeValidationError } from '@/app/api/shield/analyze/validation';
import { AnalyzeRequestSchema } from '@/shared/schemas';

const messageFor = (body: unknown) => {
  const parsed = AnalyzeRequestSchema.safeParse(body);
  if (parsed.success) throw new Error('expected validation to fail');
  return describeValidationError(parsed.error.issues);
};

describe('Analyze API validation messages (Vietnamese, field-specific)', () => {
  it('asks for content when nothing analyzable is sent', () => {
    expect(messageFor({ channel: 'UNIVERSAL' })).toContain('ít nhất một nội dung');
    expect(messageFor({ text: '   ' })).toContain('ít nhất một nội dung');
  });

  it('explains the real problem instead of the generic message', () => {
    expect(messageFor({ text: 'a'.repeat(8001) })).toContain('quá dài');
    expect(messageFor({ imageBase64: 'data:application/pdf;base64,AAAA' })).toContain('JPG, PNG hoặc WebP');
    expect(messageFor({ text: 'x', amountVnd: -5 })).toBe('Số tiền không hợp lệ.');
    expect(messageFor({ channel: 'HACK', text: 'hi' })).toBe('Loại kiểm tra không hợp lệ.');
  });
});
