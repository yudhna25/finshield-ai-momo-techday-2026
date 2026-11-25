import { describe, it, expect } from 'vitest';
import { resolveSurfaceTheme } from '@/components/shared/surface-theme';

describe('Dual-Surface Theme Resolution (Review Focus #5)', () => {
  it('uses Trustworthy Warm Light for / and /guardian/*', () => {
    expect(resolveSurfaceTheme('/')).toBe('light');
    expect(resolveSurfaceTheme('/guardian/abc123')).toBe('light');
  });

  it('uses Precision Obsidian Dark for /ops and /developers', () => {
    expect(resolveSurfaceTheme('/ops')).toBe('dark');
    expect(resolveSurfaceTheme('/ops/cases/123')).toBe('dark');
    expect(resolveSurfaceTheme('/developers')).toBe('dark');
  });

  it('defaults null or unknown paths safely to light surface', () => {
    expect(resolveSurfaceTheme(null)).toBe('light');
    expect(resolveSurfaceTheme('')).toBe('light');
  });
});
