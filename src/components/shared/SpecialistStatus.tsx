'use client';

import React, { useEffect, useState } from 'react';
import { prefersReducedMotion } from './motion';
import { useFinShieldTheme } from './ThemeProvider';

/** (d)+(e) Chuyên viên: chấm "đang trực" nhấp nháy + dòng trạng thái gõ từng chữ kiểu terminal. */
export function SpecialistStatus() {
  const { livePolicyCount } = useFinShieldTheme();
  const full = `giám sát ${livePolicyCount ?? '…'} quy tắc · đang trực`;
  // Bắt đầu rỗng ở cả máy chủ lẫn trình duyệt (tránh lệch hydration khi số quy tắc đã tải), gõ sau khi gắn.
  const [shown, setShown] = useState('');

  useEffect(() => {
    if (prefersReducedMotion()) { setShown(full); return; }
    let i = 0;
    setShown('');
    const id = window.setInterval(() => {
      i += 1;
      setShown(full.slice(0, i));
      if (i >= full.length) window.clearInterval(id);
    }, 32);
    return () => window.clearInterval(id);
  }, [full]);

  return (
    <div className="flex items-center gap-2.5 rounded-[var(--fs-radius-control)] border border-[var(--fs-border-subtle)] px-3 py-2.5 font-mono text-[0.8125rem] text-[var(--fs-ink-base)]" aria-live="polite">
      <span className="fs-live-dot shrink-0" aria-hidden="true" />
      <span className="min-w-0 truncate">
        <span className="text-[var(--fs-ink-subtle)]">$ </span>
        {shown}
        <span className="fs-caret" aria-hidden="true" />
      </span>
    </div>
  );
}
