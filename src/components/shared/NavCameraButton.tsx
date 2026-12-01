'use client';

import React, { useState } from 'react';
import { ScanLine } from 'lucide-react';
import { haptic } from './motion';

/**
 * Nút Quét QR (làm lại 01/12): nút tròn nổi trong gờ cong của thanh đáy, nhãn trong viên thuốc.
 * Bấm: nút lún xuống, một vòng sóng lan ra rồi tự gỡ; khung quét mở ngay, không chờ hiệu ứng.
 * Bỏ màn trập toàn màn hình cũ: trên iPhone nó có thể kẹt nửa chừng sau khi xin quyền camera (video 01/12).
 */
export function NavCameraButton({ label, onOpenQr }: {
  label: string;
  onOpenQr: (event?: React.MouseEvent<HTMLButtonElement>) => void;
}) {
  const [shot, setShot] = useState(0);

  return (
    <button
      type="button"
      onClick={(e) => {
        haptic([14, 30, 14]);
        setShot((n) => n + 1);
        onOpenQr(e);
      }}
      aria-label={label}
      className="zen-focus group relative flex min-h-[48px] flex-col items-center justify-start text-[var(--fs-canvas)]"
    >
      <span className="fs-cam" aria-hidden="true">
        <ScanLine key={shot} className={`h-[26px] w-[26px] ${shot ? 'fs-cam-icon' : ''}`} strokeWidth={2.2} />
        {shot > 0 && <span key={`r${shot}`} className="fs-cam-ripple" onAnimationEnd={() => setShot(0)} />}
      </span>
      <span className="fs-cam-label">{label}</span>
    </button>
  );
}
