'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';

const TOAST_EVENT = 'finshield:toast';

/** Hiện một thông báo ngắn (2,4 s) ở đáy màn hình, trên thanh điều hướng. */
export function toast(message: string): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<string>(TOAST_EVENT, { detail: message }));
}

export function Toaster() {
  const [items, setItems] = useState<Array<{ id: number; text: string }>>([]);
  useEffect(() => {
    let seq = 0;
    const onToast = (e: Event) => {
      const id = ++seq;
      setItems((cur) => [...cur.slice(-2), { id, text: (e as CustomEvent<string>).detail }]);
      window.setTimeout(() => setItems((cur) => cur.filter((t) => t.id !== id)), 2400);
    };
    window.addEventListener(TOAST_EVENT, onToast);
    return () => window.removeEventListener(TOAST_EVENT, onToast);
  }, []);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[calc(80px+env(safe-area-inset-bottom))] z-[150] flex flex-col items-center gap-2 px-4 lg:bottom-8">
      {items.map((t) => (
        <div key={t.id} className="fs-toast inline-flex items-center gap-2 rounded-full bg-[var(--fs-ink-strong)] px-4 py-2.5 text-[0.9375rem] font-semibold text-[var(--fs-canvas)] shadow-[var(--fs-shadow-3)]">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          {t.text}
        </div>
      ))}
    </div>
  );
}
