import React from 'react';

interface BrandLogoProps {
  compact?: boolean;
}

/**
 * Architectural Shield-Pulse Mark (ADR-006):
 * Crisp monochrome obsidian/chalk shell with a razor-sharp surgical Magenta pulse vector
 * and live Emerald node — eliminates muddy pink-to-green gradient blending.
 */
export function BrandLogo({ compact = false }: BrandLogoProps) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-[var(--fs-neutral-solid)] text-[var(--fs-on-neutral)] shadow-[var(--fs-shadow-1)] ring-1 ring-[var(--fs-border-pale)]"
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="h-[19px] w-[19px]" fill="none">
          <path
            d="M12 2.75L19.25 5.65V11.2C19.25 15.88 16.17 19.86 12 21.25C7.83 19.86 4.75 15.88 4.75 11.2V5.65L12 2.75Z"
            stroke="currentColor"
            strokeWidth="1.85"
            strokeLinejoin="round"
          />
          <path
            d="M7.6 12.2H9.7L11.05 9.5L12.85 14.3L14.2 11.8H16.4"
            stroke="var(--fs-brand)"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span className="absolute -bottom-0.5 -right-0.5 flex h-2.5 w-2.5 items-center justify-center rounded-full bg-[var(--fs-surface)]">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--fs-safe)]" />
        </span>
      </span>

      <span className="flex flex-col leading-none">
        <span className="text-[14px] font-semibold tracking-[-0.025em] text-[var(--fs-ink-strong)]">
          FinShield{' '}
          <span className="font-semibold text-[var(--fs-brand)]">AI</span>
        </span>
        {!compact && (
          <span className="mt-0.5 text-[10.5px] font-medium tracking-[-0.01em] text-[var(--fs-ink-muted)]">
            Lá chắn Giao dịch &amp; SecOps
          </span>
        )}
      </span>
    </span>
  );
}
