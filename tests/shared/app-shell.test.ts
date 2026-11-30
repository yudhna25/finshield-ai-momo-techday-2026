import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  USER_TABS,
  SPECIALIST_TABS,
  modeForPath,
  shellHiddenFor,
} from '@/components/shared/nav-config';
import { resolveSurfaceConfig, resolveSurfaceTheme } from '@/components/shared/surface-theme';

describe('Task 5: AppShell navigation, dual modes, and default themes', () => {
  it('defines exact USER_TABS and SPECIALIST_TABS labels and hrefs', () => {
    expect(USER_TABS.map((t) => t.label)).toEqual([
      'Trang chủ',
      'Kiểm tra',
      'Quét QR',
      'Tự vệ',
      'Tôi',
    ]);
    expect(USER_TABS.map((t) => (t.action === 'qr' ? 'qr' : t.href))).toEqual([
      '/',
      '/kiem-tra',
      'qr',
      '/tu-ve',
      '/toi',
    ]);
    expect(USER_TABS.every((t) => typeof t.icon === 'string' && t.icon.length > 0)).toBe(true);

    expect(SPECIALIST_TABS.map((t) => t.label)).toEqual([
      'Duyệt bài',
      'Cảnh báo',
      'Điều tra',
      'Luật',
      'Thống kê',
    ]);
    expect(SPECIALIST_TABS.map((t) => t.href)).toEqual([
      '/ops',
      '/ops/canh-bao',
      '/ops/dieu-tra',
      '/ops/luat',
      '/ops/thong-ke',
    ]);
    expect(SPECIALIST_TABS.every((t) => typeof t.icon === 'string' && t.icon.length > 0)).toBe(true);
  });

  it('resolves modeForPath accurately for specialist (/ops*) and user paths', () => {
    expect(modeForPath('/ops')).toBe('specialist');
    expect(modeForPath('/ops/luat')).toBe('specialist');
    expect(modeForPath('/ops/canh-bao')).toBe('specialist');
    expect(modeForPath('/kiem-tra')).toBe('user');
    expect(modeForPath('/')).toBe('user');
    expect(modeForPath('/tu-ve')).toBe('user');
    expect(modeForPath('/toi')).toBe('user');
    expect(modeForPath('/developers')).toBe('user');
    expect(modeForPath(null)).toBe('user');
  });

  it('hides the app shell on /guardian/* only', () => {
    expect(shellHiddenFor('/guardian/abc')).toBe(true);
    expect(shellHiddenFor('/guardian')).toBe(true);
    expect(shellHiddenFor('/')).toBe(false);
    expect(shellHiddenFor('/kiem-tra')).toBe(false);
    expect(shellHiddenFor('/ops')).toBe(false);
    expect(shellHiddenFor(null)).toBe(false);
  });

  it('defaults theme per surface role: every mode dark, guardian locked light (redesign 30/11)', () => {
    const consumer = resolveSurfaceConfig('/');
    expect(consumer.role).toBe('consumer');
    expect(consumer.defaultTheme).toBe('dark');
    expect(consumer.allowThemeToggle).toBe(true);

    const checkScreen = resolveSurfaceConfig('/kiem-tra');
    expect(checkScreen.role).toBe('consumer');
    expect(checkScreen.defaultTheme).toBe('dark');

    const ops = resolveSurfaceConfig('/ops/luat');
    expect(ops.role).toBe('ops');
    expect(ops.defaultTheme).toBe('dark');
    expect(ops.allowThemeToggle).toBe(true);

    const guardian = resolveSurfaceConfig('/guardian/abc123');
    expect(guardian.role).toBe('guardian');
    expect(guardian.defaultTheme).toBe('light');
    expect(guardian.allowThemeToggle).toBe(false);

    expect(resolveSurfaceTheme('/')).toBe('dark');
    expect(resolveSurfaceTheme('/kiem-tra')).toBe('dark');
    expect(resolveSurfaceTheme('/guardian/abc123')).toBe('light');
    expect(resolveSurfaceTheme('/ops')).toBe('dark');
    expect(resolveSurfaceTheme('/ops/cases/123')).toBe('dark');
    expect(resolveSurfaceTheme('/developers')).toBe('dark');
    expect(resolveSurfaceTheme(null)).toBe('dark');
    expect(resolveSurfaceTheme('')).toBe('dark');

    // ThemeProvider must honour config.defaultTheme (not force dark on consumer)
    const providerSrc = readFileSync(join(process.cwd(), 'src/components/shared/ThemeProvider.tsx'), 'utf8');
    expect(providerSrc).not.toContain("config.role === 'guardian' ? config.defaultTheme : 'dark'");
  });

  it('sets aria-label on every tab, uses safe-area-inset-bottom, and keeps mobile labels visible without xs:inline', () => {
    const bottomNavSrc = readFileSync(join(process.cwd(), 'src/components/shared/BottomNav.tsx'), 'utf8');
    const appShellSrc = readFileSync(join(process.cwd(), 'src/components/shared/AppShell.tsx'), 'utf8');
    const sideRailSrc = readFileSync(join(process.cwd(), 'src/components/shared/NavPanel.tsx'), 'utf8');

    expect(bottomNavSrc).toContain('aria-label={tab.label}');
    expect(bottomNavSrc).toContain('env(safe-area-inset-bottom)');
    expect(bottomNavSrc).not.toContain('xs:inline');
    expect(bottomNavSrc).not.toMatch(/hidden\s+sm:inline/);

    // Thanh bên/ngăn kéo (NavPanel) hiện nhãn chữ cạnh icon nên không cần aria-label riêng.
    expect(sideRailSrc).toContain('<span>{tab.label}</span>');
    expect(sideRailSrc).not.toContain('xs:inline');

    expect(appShellSrc).not.toContain('xs:inline');
    expect(appShellSrc).not.toMatch(/hidden\s+sm:inline/);
    expect(appShellSrc).toContain('openQrScanner');
    expect(appShellSrc).toContain('shellHiddenFor');
  });

  it('wires AppShell instead of Navbar in layout.tsx and renders UniversalShieldBox at /kiem-tra', () => {
    const layoutSrc = readFileSync(join(process.cwd(), 'src/app/layout.tsx'), 'utf8');
    expect(layoutSrc).not.toContain('Navbar');
    expect(layoutSrc).toContain('AppShell');

    const checkPageSrc = readFileSync(join(process.cwd(), 'src/app/(consumer)/kiem-tra/page.tsx'), 'utf8');
    expect(checkPageSrc).toContain('UniversalShieldBox');
  });
});
