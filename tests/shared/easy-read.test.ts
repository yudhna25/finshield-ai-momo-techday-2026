import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  EASY_READ_CLASS_NAME,
  EASY_READ_STORAGE_KEY,
  readStoredEasyRead,
  writeStoredEasyRead,
} from '@/components/shared/ThemeProvider';

describe('A6: Easy-Read Accessibility Mode (Dễ đọc)', () => {
  it('persists and reads easy-read preference from localStorage safely', () => {
    const store = new Map<string, string>();
    const fakeStorage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, val: string) => {
        store.set(key, val);
      },
    };

    expect(EASY_READ_CLASS_NAME).toBe('fs-easy-read');
    expect(readStoredEasyRead(fakeStorage)).toBe(false);

    writeStoredEasyRead(true, fakeStorage);
    expect(store.get(EASY_READ_STORAGE_KEY)).toBe('true');
    expect(readStoredEasyRead(fakeStorage)).toBe(true);

    writeStoredEasyRead(false, fakeStorage);
    expect(store.get(EASY_READ_STORAGE_KEY)).toBe('false');
    expect(readStoredEasyRead(fakeStorage)).toBe(false);

    const brokenStorage = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    };
    expect(readStoredEasyRead(brokenStorage)).toBe(false);
    expect(() => writeStoredEasyRead(true, brokenStorage)).not.toThrow();
  });

  it('wires .fs-easy-read toggle across ThemeProvider, AppShell, and globals.css', () => {
    const providerSrc = readFileSync(join(process.cwd(), 'src/components/shared/ThemeProvider.tsx'), 'utf8');
    // Nút Dễ đọc chuyển vào ngăn kéo/thanh bên (NavPanel) từ redesign 30/11.
    const shellSrc = readFileSync(join(process.cwd(), 'src/components/shared/NavPanel.tsx'), 'utf8');
    const css = readFileSync(join(process.cwd(), 'src/app/globals.css'), 'utf8');

    expect(providerSrc).toContain('EASY_READ_CLASS_NAME');
    expect(providerSrc).toContain('classList.toggle');
    expect(shellSrc).toContain('toggleEasyRead');
    expect(shellSrc).toContain('Dễ đọc');
    expect(shellSrc).toContain('aria-pressed={easyRead}');
    expect(css).toContain('html.fs-easy-read');
    expect(css).toContain('html.fs-easy-read[data-theme="dark"]');
  });
});
