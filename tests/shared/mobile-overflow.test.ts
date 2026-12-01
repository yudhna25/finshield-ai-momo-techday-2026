import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(ROOT, rel), 'utf8');

describe('Mobile overflow & compact controls (UI fix 30/11)', () => {
  it('single-column grids use minmax(0,1fr) so a long nowrap QR payload or URL cannot widen the page', () => {
    // `grid` without a template sizes its auto column to min-content; on iOS this widened the layout to 540px.
    expect(read('src/components/consumer/UniversalShieldBox.tsx')).toContain('grid grid-cols-1 gap-3');
    expect(read('src/components/community/FeedList.tsx')).toContain('grid grid-cols-1');
    expect(read('src/components/community/CommentList.tsx')).toContain('grid grid-cols-1 gap-3');
  });

  it('long emails/URLs wrap inside cards', () => {
    expect(read('src/app/globals.css')).toMatch(/body\s*\{[^}]*overflow-wrap:\s*break-word/);
  });

  it('assistant opens from the 48px top-bar button below lg; the floating button exists only from lg', () => {
    const fab = read('src/components/assistant/AssistantFab.tsx');
    expect(fab).not.toContain('min-h-[56px]');
    expect(fab).toContain('lg:inline-flex');
    expect(fab).toContain('ASSISTANT_OPEN_EVENT');
    const shell = read('src/components/shared/AppShell.tsx');
    expect(shell).toContain('aria-label="Mở Trợ lý AI"');
    expect(shell).toContain('h-12 w-12');
  });

  it('mode switch shows a 34px track while keeping the 48px hit area', () => {
    const mode = read('src/components/shared/ModeSwitch.tsx');
    expect(mode).toContain('h-[34px]');
    expect(mode).toContain('min-h-[48px]');
  });
});
