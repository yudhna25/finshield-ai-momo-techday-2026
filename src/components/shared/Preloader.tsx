'use client';

import React, { useEffect, useState } from 'react';
import { FLAP, STEM, TOP, VIEWBOX, WORD } from './BrandLogo';

export const PRELOADED_KEY = 'finshield.preloaded.v1';
const MIN_MS = 900;
const MAX_MS = 1600;

/**
 * Preloader lần đầu mỗi phiên (bước 2, docs/design/REDESIGN_STEP1_2_SPEC.md):
 * mảnh dưới trượt lên → mảnh trên rơi xuống, mảng lật gập → chữ FinShield hiện trái→phải → mờ vào trang.
 * Render sẵn từ máy chủ (không chớp trang); script trong <head> thêm `fs-preloaded` để ẩn nếu phiên đã xem.
 * 0,9–1,6 s, cắt sớm khi trang tải xong; chạm để bỏ qua; giảm chuyển động → logo tĩnh 0,3 s.
 */
export function Preloader() {
  const [phase, setPhase] = useState<'show' | 'out' | 'gone'>('show');

  useEffect(() => {
    if (document.documentElement.classList.contains('fs-preloaded')) { setPhase('gone'); return; }
    try { window.sessionStorage.setItem(PRELOADED_KEY, '1'); } catch { /* bộ nhớ bị chặn */ }
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const min = reduced ? 300 : MIN_MS;
    const started = performance.now();
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      setPhase('out');
      window.setTimeout(() => setPhase('gone'), 380);
    };
    const whenReady = () => window.setTimeout(finish, Math.max(0, min - (performance.now() - started)));
    if (document.readyState === 'complete') whenReady();
    else window.addEventListener('load', whenReady, { once: true });
    const cap = window.setTimeout(finish, reduced ? 300 : MAX_MS);
    return () => { window.clearTimeout(cap); window.removeEventListener('load', whenReady); };
  }, []);

  if (phase === 'gone') return null;
  return (
    <div
      id="fs-preloader"
      role="status"
      aria-label="Đang mở FinShield"
      onClick={() => setPhase('out')}
      onTransitionEnd={() => phase === 'out' && setPhase('gone')}
      className={`fixed inset-0 z-[300] flex items-center justify-center bg-[var(--fs-canvas)] text-[var(--fs-ink-strong)] transition-[opacity,transform] duration-[380ms] ${
        phase === 'out' ? 'pointer-events-none scale-[1.03] opacity-0' : 'opacity-100'
      }`}
    >
      <svg viewBox={VIEWBOX} className="fs-pre h-9 w-auto sm:h-11" aria-hidden="true">
        <g fill="currentColor">
          <path className="fs-pre-stem" d={STEM} />
          <path className="fs-pre-top" d={TOP} />
          <path className="fs-pre-flap" d={FLAP} />
          <path className="fs-pre-word" d={WORD} />
        </g>
      </svg>
    </div>
  );
}
