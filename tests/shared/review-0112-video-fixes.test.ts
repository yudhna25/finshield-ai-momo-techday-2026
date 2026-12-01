import React from 'react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BottomNav } from '@/components/shared/BottomNav';

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('Sửa lỗi từ video 01/12', () => {
  it('drawer hides at once when closed (no fade over the page) and the ops stage is opaque while sliding', () => {
    const shell = read('src/components/shared/AppShell.tsx');
    expect(shell).toContain("locked ? 'opacity-100 transition-opacity duration-300' : 'pointer-events-none invisible opacity-0'");
    expect(shell).toContain('useLayoutEffect');
    expect(read('src/app/globals.css')).toContain('html[data-surface="ops"] .fs-app-stage[data-locked="true"]');
  });

  it('QR button has no full-screen shutter left behind; user bar has the centre dome, specialist bar does not', () => {
    const cam = read('src/components/shared/NavCameraButton.tsx');
    expect(cam).not.toContain('createPortal');
    expect(cam).not.toContain('Aperture');
    const user = renderToStaticMarkup(React.createElement(BottomNav, { mode: 'user', pathname: '/', onOpenQr: () => {} }));
    expect(user).toContain('fs-nav-dome');
    expect(user).toContain('fs-cam-label');
    expect(user).toContain('aria-current="page"');
    const specialist = renderToStaticMarkup(React.createElement(BottomNav, { mode: 'specialist', pathname: '/ops', onOpenQr: () => {} }));
    expect(specialist).not.toContain('fs-nav-dome');
  });

  it('preloader waits for the first feed on the home page', () => {
    const pre = read('src/components/shared/Preloader.tsx');
    expect(pre).toContain('export function markPageReady');
    expect(pre).toContain("new Set(['/'])");
    expect(read('src/app/(consumer)/page.tsx')).toContain('if (!loading) markPageReady();');
  });
});
