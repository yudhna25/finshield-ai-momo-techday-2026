'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { haptic, prefersReducedMotion } from './motion';
import { ICON_MAP } from './NavPanel';

/** Màn trập 6 lá: mỗi lá là nửa mặt phẳng; lá trượt ra xa tâm thì lỗ lục giác mở rộng. */
function Aperture({ className, bladeClass }: { className?: string; bladeClass: string }) {
  const clip = useId();
  return (
    <svg viewBox="-50 -50 100 100" className={className} aria-hidden="true">
      <defs>
        <clipPath id={clip}><circle r="50" /></clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <g className="fs-ap-spin">
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <g key={k} transform={`rotate(${k * 60})`}>
              <g transform="rotate(20)">
                <rect className={bladeClass} x="-90" y="0" width="180" height="90" />
              </g>
            </g>
          ))}
        </g>
      </g>
    </svg>
  );
}

const IRIS_COVER_MS = 330; // màn trập lớn phủ kín màn hình
const IRIS_OPEN_MS = 600; // lá màn trập rút ra
const SCANNER_WAIT_MAX_MS = 2000; // khung quét chậm quá thì vẫn mở màn trập

/**
 * Nút Quét QR (30/11, vòng 3): nút tròn nổi khỏi thanh, 4 góc ngắm "dò nét" liên tục.
 * Bấm: góc ngắm khoá vào, màn trập trong nút đóng-mở, chớp sáng; rồi màn trập khổng lồ phủ màn hình
 * từ vị trí nút và mở ra để lộ khung quét. Giảm chuyển động: mở khung quét ngay.
 */
export function NavCameraButton({ label, labelClass, onOpenQr }: {
  label: string;
  labelClass: string;
  onOpenQr: (event?: React.MouseEvent<HTMLButtonElement>) => void;
}) {
  const Icon = ICON_MAP['qr-code'];
  const [shot, setShot] = useState(0);
  const [iris, setIris] = useState<{ x: number; y: number; size: number; open: boolean } | null>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const fire = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (iris) return;
    haptic([18, 40, 30]);
    if (prefersReducedMotion()) { onOpenQr(e); return; }
    const r = e.currentTarget.querySelector('.fs-cam')?.getBoundingClientRect() ?? e.currentTarget.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    // Đủ lớn để phủ góc xa nhất màn hình.
    const size = 2.3 * Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    const button = e.currentTarget;
    setShot((n) => n + 1);
    timers.current.push(window.setTimeout(() => setIris({ x, y, size, open: false }), 170));
    timers.current.push(window.setTimeout(() => {
      onOpenQr({ currentTarget: button } as React.MouseEvent<HTMLButtonElement>);
      // Giữ màn trập đóng tới khi khung quét đã hiện, rồi mới mở ra để lộ nó.
      const started = performance.now();
      const reveal = () => {
        const ready = document.querySelector('[aria-labelledby="qr-scanner-title"]');
        if (!ready && performance.now() - started < SCANNER_WAIT_MAX_MS) { timers.current.push(window.setTimeout(reveal, 40)); return; }
        setIris((cur) => (cur ? { ...cur, open: true } : cur));
        timers.current.push(window.setTimeout(() => setIris(null), IRIS_OPEN_MS));
      };
      reveal();
    }, 170 + IRIS_COVER_MS));
  };

  return (
    <button
      type="button"
      onClick={fire}
      aria-label={label}
      className="zen-focus group relative flex min-h-[48px] flex-col items-center justify-center gap-1 text-[var(--fs-ink-strong)]"
    >
      <span className="fs-cam-wrap" data-shot={shot > 0 || undefined} aria-hidden="true">
        <span key={`v${shot}`} className="fs-cam-finder">
          <i /><i /><i /><i />
        </span>
        <span className="fs-cam">
          <Icon className="fs-cam-icon h-[22px] w-[22px]" strokeWidth={2.4} aria-hidden={true} />
          <span className="fs-cam-scan" />
          {shot > 0 && <Aperture key={`a${shot}`} className="fs-cam-shutter" bladeClass="fs-ap-blade fs-ap-blade--blink" />}
        </span>
        {shot > 0 && <span key={`f${shot}`} className="fs-cam-flash" />}
      </span>
      <span className={labelClass}>{label}</span>

      {iris && typeof document !== 'undefined' && createPortal(
        <div className="fs-iris" data-open={iris.open || undefined} aria-hidden="true">
          <div
            className="fs-iris-disc"
            style={{ left: iris.x, top: iris.y, width: iris.size, height: iris.size }}
          >
            <Aperture className="h-full w-full" bladeClass="fs-ap-blade fs-ap-blade--open" />
          </div>
          <div className="fs-iris-flash" />
        </div>,
        document.body,
      )}
    </button>
  );
}
