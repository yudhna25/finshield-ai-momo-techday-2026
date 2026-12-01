import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

// Thanh bên chứa công tắc chế độ có hiệu ứng chuyển trang (redesign 30/11) nên cần router giả khi render ngoài app.
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: () => {} }),
  usePathname: () => '/ops',
  useSearchParams: () => null,
}));
import { BottomNav } from '@/components/shared/BottomNav';
import { SideRail } from '@/components/shared/SideRail';

describe('specialist navigation destinations', () => {
  it.each(['/ops', '/ops/canh-bao', '/ops/dieu-tra', '/ops/luat', '/ops/thong-ke'])('keeps five distinct links and marks only %s active', (pathname) => {
    for (const element of [
      React.createElement(BottomNav, { mode: 'specialist', pathname, onOpenQr: () => {} }),
      React.createElement(SideRail, { mode: 'specialist', pathname, onOpenQr: () => {} }),
    ]) {
      const html = renderToStaticMarkup(element);
      for (const href of ['/ops', '/ops/canh-bao', '/ops/dieu-tra', '/ops/luat', '/ops/thong-ke']) {
        expect(html).toContain(`href="${href}"`);
      }
      const activeLinks = html.match(/<a\b[^>]*aria-current="page"[^>]*>/g);
      expect(activeLinks).toHaveLength(1);
      expect(activeLinks?.[0]).toContain(`href="${pathname}"`);
    }
  });
});
