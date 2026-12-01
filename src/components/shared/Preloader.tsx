'use client';

import React, { useEffect, useState } from 'react';
import { FLAP, STEM, TOP, VIEWBOX, WORD } from './BrandLogo';

export const PRELOADED_KEY = 'finshield.preloaded.v1';
const MIN_MS = 900;
const MAX_MS = 1600;
const MAX_DATA_MS = 6000; // trang chờ dữ liệu: mạng chậm quá thì vẫn mở để thấy khung tải
const PAGE_READY_EVENT = 'finshield:page-ready';

declare global {
  interface Window { __fsPageReady?: boolean }
}

/** Trang tải dữ liệu phía trình duyệt gọi hàm này khi nội dung đầu tiên đã có, để preloader biết lúc rút. */
export function markPageReady() {
  if (window.__fsPageReady) return;
  window.__fsPageReady = true;
  window.dispatchEvent(new Event(PAGE_READY_EVENT));
}

// shortcut: chỉ trang chủ (bảng tin) tải nội dung sau khi mở; trang khác cũng làm vậy thì thêm đường dẫn vào đây.
const WAITS_FOR_DATA = new Set(['/']);

/**
 * Preloader lần đầu mỗi phiên (bước 2, docs/design/REDESIGN_STEP1_2_SPEC.md):
 * mảnh dưới trượt lên → mảnh trên rơi xuống, mảng lật gập → chữ FinShield hiện trái→phải → mờ vào trang.
 * Render sẵn từ máy chủ (không chớp trang); script trong <head> thêm `fs-preloaded` để ẩn nếu phiên đã xem.
 * Tối thiểu 0,9 s; rút khi trang tải xong và (trang chủ) bảng tin đã có, tối đa 1,6 s (6 s nếu chờ dữ liệu); chạm để bỏ qua.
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
    // Rút khi trang đã tải VÀ (nếu trang cần dữ liệu) nội dung đầu tiên đã có (01/12: trước đây rút khi bảng tin còn trống).
    const waitData = WAITS_FOR_DATA.has(window.location.pathname);
    let loaded = document.readyState === 'complete';
    const check = () => {
      if (!loaded || (waitData && !window.__fsPageReady)) return;
      window.setTimeout(finish, Math.max(0, min - (performance.now() - started)));
    };
    const onLoad = () => { loaded = true; check(); };
    if (!loaded) window.addEventListener('load', onLoad, { once: true });
    window.addEventListener(PAGE_READY_EVENT, check);
    check();
    const cap = window.setTimeout(finish, waitData ? MAX_DATA_MS : reduced ? 300 : MAX_MS);
    return () => {
      window.clearTimeout(cap);
      window.removeEventListener('load', onLoad);
      window.removeEventListener(PAGE_READY_EVENT, check);
    };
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
