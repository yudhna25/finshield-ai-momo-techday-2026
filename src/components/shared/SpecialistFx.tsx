'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { prefersReducedMotion } from './motion';

/**
 * Hiệu ứng chế độ Chuyên viên (redesign 30/11): (a) quầng sáng theo con trỏ trên thẻ, (d) số đếm tăng dần.
 * Chỉ gắn khi đang ở /ops; tắt khi "giảm chuyển động".
 */
export function SpecialistFx() {
  const pathname = usePathname();

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const card = (e.target as Element | null)?.closest?.('main .zen-card') as HTMLElement | null;
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    };
    document.addEventListener('pointermove', onMove, { passive: true });
    return () => document.removeEventListener('pointermove', onMove);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const timers: number[] = [];
    // Đợi dữ liệu trang hiện ra rồi mới đếm.
    timers.push(window.setTimeout(() => {
      document.querySelectorAll<HTMLElement>('main .fs-num').forEach((el) => {
        if (el.dataset.counted === '1' || el.children.length > 0) return;
        const text = el.textContent ?? '';
        const m = text.match(/^(\D*)(\d[\d.,]*)(\D*)$/);
        if (!m) return;
        const target = Number(m[2].replace(/[.,](?=\d{3}\b)/g, '').replace(',', '.'));
        if (!Number.isFinite(target) || target === 0) return;
        el.dataset.counted = '1';
        const decimals = m[2].includes('.') && !/[.,]\d{3}\b/.test(m[2]) ? (m[2].split('.')[1]?.length ?? 0) : 0;
        const start = performance.now();
        const tick = (now: number) => {
          const p = Math.min(1, (now - start) / 800);
          const v = target * (1 - Math.pow(1 - p, 3));
          el.textContent = `${m[1]}${decimals ? v.toFixed(decimals) : Math.round(v).toLocaleString('vi-VN')}${m[3]}`;
          if (p < 1) requestAnimationFrame(tick);
          else el.textContent = text;
        };
        requestAnimationFrame(tick);
      });
    }, 350));
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [pathname]);

  return null;
}
