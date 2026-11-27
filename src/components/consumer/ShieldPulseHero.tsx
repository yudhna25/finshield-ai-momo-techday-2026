'use client';

import React from 'react';
import type { RiskLevel } from '@/shared/types';
import { resolveShieldPulse } from './shield-pulse';
import styles from './ShieldPulse.module.css';

interface ShieldPulseHeroProps {
  isRunning: boolean;
  riskLevel?: RiskLevel | null;
  isOnSuspiciousCall?: boolean;
  compact?: boolean;
}

/**
 * B4 — Hero Shield Pulse (ADR-008 Tier B):
 * Pure SVG + CSS pulse indicator reflecting real-time shield status & verdict risk level.
 * Slow calm cadence when safe/idle; accelerates with risk severity; stops under `prefers-reduced-motion`.
 */
export function ShieldPulseHero({
  isRunning,
  riskLevel,
  isOnSuspiciousCall,
  compact = false,
}: ShieldPulseHeroProps) {
  const spec = resolveShieldPulse({ isRunning, riskLevel, isOnSuspiciousCall });
  const pulseStyle = {
    '--pulse-duration': `${spec.durationSec}s`,
  } as React.CSSProperties;

  return (
    <div
      data-shield-pulse={spec.phase}
      data-pulse-duration={spec.durationSec}
      style={{
        ...pulseStyle,
        borderColor: spec.borderVar,
        backgroundColor: spec.softVar,
      }}
      className={`inline-flex max-w-full items-center gap-3 rounded-2xl border transition-colors ${
        compact ? 'px-3 py-2' : 'px-3.5 py-2.5'
      }`}
      aria-live="polite"
    >
      {/* Concentric SVG Shield Radar */}
      <svg
        viewBox="0 0 64 64"
        className={compact ? 'h-10 w-10 shrink-0' : 'h-12 w-12 shrink-0'}
        role="img"
        aria-label={`Trạng thái nhịp lá chắn: ${spec.labelVi}`}
      >
        <circle
          cx="32"
          cy="32"
          r="20"
          fill="none"
          stroke={spec.accentVar}
          strokeWidth="1.75"
          className={styles.pulseRing}
        />
        {spec.ringCount >= 2 && (
          <circle
            cx="32"
            cy="32"
            r="20"
            fill="none"
            stroke={spec.accentVar}
            strokeWidth="1.5"
            className={`${styles.pulseRing} ${styles.pulseRingDelay1}`}
          />
        )}
        {spec.ringCount >= 3 && (
          <circle
            cx="32"
            cy="32"
            r="20"
            fill="none"
            stroke={spec.accentVar}
            strokeWidth="1.25"
            className={`${styles.pulseRing} ${styles.pulseRingDelay2}`}
          />
        )}
        <circle
          cx="32"
          cy="32"
          r="17"
          fill="var(--fs-surface)"
          stroke={spec.accentVar}
          strokeWidth="1.5"
          className={styles.pulseCore}
        />
        <path
          d="M32 20.5L41 24.4V31.6C41 37.3 37.1 41.8 32 43.8C26.9 41.8 23 37.3 23 31.6V24.4L32 20.5Z"
          fill={spec.softVar}
          stroke={spec.accentVar}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <circle cx="32" cy="32" r="3" fill={spec.accentVar} />
      </svg>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span
            style={{ color: spec.inkVar }}
            className="text-[12.5px] font-semibold leading-tight tracking-[-0.01em]"
          >
            {spec.labelVi}
          </span>
          <span className="font-mono text-[10.5px] tabular-nums text-[var(--fs-ink-muted)]">
            {spec.durationSec.toFixed(2)}s/nhịp
          </span>
        </div>

        <div className="mt-1 flex flex-col items-start gap-0.5 sm:flex-row sm:items-center sm:gap-2">
          <svg
            viewBox="0 0 120 24"
            className="h-4 w-24 shrink-0 overflow-visible sm:w-28"
            aria-hidden="true"
          >
            <path
              d={spec.wavePath}
              fill="none"
              stroke={spec.accentVar}
              strokeOpacity="0.24"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={spec.wavePath}
              fill="none"
              stroke={spec.accentVar}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={styles.pulseWave}
            />
          </svg>
          {!compact && (
            <span className="text-[11.5px] leading-snug text-[var(--fs-ink-muted)]">{spec.sublabelVi}</span>
          )}
        </div>
      </div>
    </div>
  );
}
