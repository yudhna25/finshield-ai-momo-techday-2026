'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { prefersReducedMotion } from './motion';

const GLYPHS = '01<>/|=+*#%ABCDEFXYZ';

/** Chữ tiêu đề "giải mã" từ ký tự ngẫu nhiên về chữ thật (kiểu terminal). Chỉ đụng nút không có phần tử con. */
function scramble(el: HTMLElement) {
  const text = el.textContent ?? '';
  if (!text.trim() || el.children.length > 0 || el.dataset.scrambled === '1') return;
  el.dataset.scrambled = '1';
  const start = performance.now();
  let written = text;
  const tick = (now: number) => {
    // React vừa đổi chữ (dữ liệu mới): dừng ngay, giữ chữ của React.
    if (el.textContent !== written) return;
    const p = Math.min(1, (now - start) / 620);
    const shown = Math.floor(text.length * p);
    written = p < 1 ? text.slice(0, shown) + text.slice(shown).replace(/\S/g, () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)]) : text;
    el.textContent = written;
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/**
 * Hiệu ứng chế độ Chuyên viên: quầng sáng + viền sáng theo con trỏ, thẻ nghiêng 3D nhẹ,
 * tia quét khi vào trang, tiêu đề giải mã, số đếm tăng dần. Chỉ gắn ở /ops; tắt khi "giảm chuyển động".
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
      // Thẻ quá cao (bảng dài) không nghiêng: nghiêng cả mảng lớn gây chóng mặt.
      if (r.height > 480 || prefersReducedMotion()) return;
      card.style.setProperty('--rx', `${(((e.clientX - r.left) / r.width) - 0.5) * 5}deg`);
      card.style.setProperty('--ry', `${(0.5 - ((e.clientY - r.top) / r.height)) * 5}deg`);
    };
    document.addEventListener('pointermove', onMove, { passive: true });
    return () => document.removeEventListener('pointermove', onMove);
  }, []);

  const [scan, setScan] = useState(0);
  useEffect(() => {
    if (prefersReducedMotion()) return;
    setScan((n) => n + 1);
    const timers: number[] = [];
    timers.push(window.setTimeout(() => {
      document.querySelectorAll<HTMLElement>('main h1, main h2').forEach((el, i) => { if (i < 6) scramble(el); });
    }, 120));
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

  return scan > 0 ? <span key={scan} className="fs-ops-scanline" aria-hidden="true" /> : null;
}
