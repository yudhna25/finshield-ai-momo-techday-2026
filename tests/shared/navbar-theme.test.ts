import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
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

  it('does not use invalid xs: Tailwind class and keeps mobile navigation labels accessible (Review Fix #5)', () => {
    const src = readFileSync(join(process.cwd(), 'src/components/shared/Navbar.tsx'), 'utf8');
    expect(src).not.toContain('xs:inline');
    expect(src).not.toMatch(/hidden\s+sm:inline/);
    expect(src).toContain('aria-label={label}');
  });

  it('keeps the navbar to one 60px row and collapses links into a menu below lg — no horizontal overflow (T-032, ADR-009)', () => {
    const src = readFileSync(join(process.cwd(), 'src/components/shared/Navbar.tsx'), 'utf8');
    expect(src).not.toContain('sm:flex-nowrap');
    expect(src).toContain('h-[60px]');
    // Link chính chỉ hiện ở ≥ lg; dưới lg nằm trong bảng menu có nút điều khiển truy cập được.
    expect(src).toContain('hidden items-center gap-1 lg:flex');
    expect(src).toContain('aria-expanded={menuOpen}');
    expect(src).toContain('aria-controls="fs-mobile-menu"');
  });
});
