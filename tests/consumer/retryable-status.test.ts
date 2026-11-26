import { describe, it, expect } from 'vitest';
import { isRetryableStatus } from '@/components/consumer/useShieldAnalysis';

describe('"Thử lại" button only when retrying can help', () => {
  it('hides retry for bad input (4xx) but keeps it for server/network trouble', () => {
    expect(isRetryableStatus(400)).toBe(false);
    expect(isRetryableStatus(413)).toBe(false);
    expect(isRetryableStatus(422)).toBe(false);
    expect(isRetryableStatus(408)).toBe(true);
    expect(isRetryableStatus(429)).toBe(true);
    expect(isRetryableStatus(500)).toBe(true);
    expect(isRetryableStatus(502)).toBe(true);
    expect(isRetryableStatus(503)).toBe(true);
  });
});
