'use client';

import React, { useId } from 'react';
import type { RiskLevel } from '@/shared/types';

/* ----------------------------------------------------------------------------
 * 1. ZEN Kaiz-Inspired MetricCard (KPI + Delta + Inline SVG Sparkline / Ring)
 * ---------------------------------------------------------------------------- */

export type MetricAccent = 'neutral' | 'brand' | 'safe' | 'warn' | 'danger' | 'info';

const METRIC_ACCENT_STROKE: Record<MetricAccent, string> = {
  neutral: 'var(--fs-ink-strong)',
  brand: 'var(--fs-brand)',
  safe: 'var(--fs-safe)',
  warn: 'var(--fs-warn)',
  danger: 'var(--fs-danger)',
  info: 'var(--fs-info)',
};

const METRIC_ICON_BG: Record<MetricAccent, string> = {
  neutral: 'bg-[var(--fs-neutral-soft)] text-[var(--fs-ink-strong)]',
  brand: 'bg-[var(--fs-brand-soft)] text-[var(--fs-brand)]',
  safe: 'bg-[var(--fs-safe-soft)] text-[var(--fs-safe)]',
  warn: 'bg-[var(--fs-warn-soft)] text-[var(--fs-warn)]',
  danger: 'bg-[var(--fs-danger-soft)] text-[var(--fs-danger)]',
  info: 'bg-[var(--fs-info-soft)] text-[var(--fs-info)]',
};

interface ZenMetricCardProps {
  label: string;
  value: string | number;
  unit?: string;
  delta?: string;
  accent?: MetricAccent;
  icon?: React.ReactNode;
  sparkline?: number[];
  ringPercent?: number;
}

export function ZenMetricCard({
  label,
  value,
  unit,
  delta,
  accent = 'neutral',
  icon,
  sparkline,
  ringPercent,
}: ZenMetricCardProps) {
  const gradId = useId();
  const stroke = METRIC_ACCENT_STROKE[accent];

  // Build normalized SVG sparkline path (width 120 x height 26)
  const sparkPath = React.useMemo(() => {
    if (!sparkline || sparkline.length < 2) return null;
    const min = Math.min(...sparkline);
    const max = Math.max(...sparkline);
    const span = max - min || 1;
    const pts = sparkline.map((v, i) => {
      const x = (i / (sparkline.length - 1)) * 120;
      const y = 23 - ((v - min) / span) * 19;
      return [Number(x.toFixed(1)), Number(y.toFixed(1))] as const;
    });
    const line = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x},${y}`).join(' ');
    const area = `${line} L120,26 L0,26 Z`;
    return { line, area };
  }, [sparkline]);

  const clampedRing = ringPercent !== undefined ? Math.max(0, Math.min(100, ringPercent)) : undefined;
  const ringR = 16;
  const ringC = 2 * Math.PI * ringR;

  return (
    <div className="zen-card flex flex-col justify-between p-3.5 transition-colors hover:border-[var(--fs-border-subtle)]">
      <div className="flex items-center gap-2">
        {icon && (
          <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${METRIC_ICON_BG[accent]}`}>
            {icon}
          </span>
        )}
        <span className="text-[0.8125rem] font-medium leading-tight text-[var(--fs-ink-muted)]">{label}</span>
      </div>

      <div className="mt-2.5 flex items-end justify-between gap-2">
        <div>
          <div className="flex items-baseline gap-1">
            <span className="font-mono text-[22px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-[var(--fs-ink-strong)]">
              {value}
            </span>
            {unit && <span className="font-mono text-[0.8125rem] font-medium text-[var(--fs-ink-muted)]">{unit}</span>}
          </div>
          {delta && (
            <span className="mt-1.5 inline-block rounded-full bg-[var(--fs-neutral-soft)] px-2 py-0.5 font-mono text-[0.8125rem] font-medium text-[var(--fs-ink-muted)]">
              {delta}
            </span>
          )}
        </div>

        {clampedRing !== undefined && (
          <svg viewBox="0 0 40 40" className="h-9 w-9 shrink-0 -rotate-90" aria-hidden="true">
            <circle cx="20" cy="20" r={ringR} fill="none" stroke="var(--fs-border-pale)" strokeWidth="3.5" />
            <circle
              cx="20"
              cy="20"
              r={ringR}
              fill="none"
              stroke={stroke}
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray={ringC}
              strokeDashoffset={ringC * (1 - clampedRing / 100)}
              className="transition-[stroke-dashoffset] duration-500 ease-out"
            />
          </svg>
        )}
      </div>

      {sparkPath && (
        <svg viewBox="0 0 120 26" className="mt-2.5 h-6 w-full overflow-visible" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={stroke} stopOpacity="0.24" />
              <stop offset="100%" stopColor={stroke} stopOpacity="0.01" />
            </linearGradient>
          </defs>
          <path d={sparkPath.area} fill={`url(#${gradId})`} />
          <path d={sparkPath.line} fill="none" stroke={stroke} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </div>
  );
}

/* ----------------------------------------------------------------------------
 * 2. RiskRadialGauge (Animated SVG Shield Score Meter 0..100)
 * ---------------------------------------------------------------------------- */

interface RiskRadialGaugeProps {
  score: number;
  riskLevel: RiskLevel;
  size?: 'sm' | 'md';
}

const GAUGE_STROKE: Record<RiskLevel, string> = {
  SAFE: 'var(--fs-safe)',
  CAUTION: 'var(--fs-warn)',
  HIGH: 'var(--fs-danger)',
  CRITICAL: 'var(--fs-danger)',
};

export function RiskRadialGauge({ score, riskLevel, size = 'md' }: RiskRadialGaugeProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const r = 40;
  const c = 2 * Math.PI * r;
  const stroke = GAUGE_STROKE[riskLevel];
  const dim = size === 'sm' ? 'h-20 w-20' : 'h-24 w-24';

  return (
    <div className={`relative shrink-0 ${dim}`}>
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--fs-border-pale)" strokeWidth="7" />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke={stroke}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.max(clamped, 3) / 100)}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span
          className={`font-mono font-semibold leading-none tracking-[-0.04em] tabular-nums ${
            size === 'sm' ? 'text-xl' : 'text-[28px]'
          }`}
          style={{ color: stroke }}
        >
          {clamped}
        </span>
        <span className="mt-0.5 font-mono text-[0.8125rem] font-medium text-[var(--fs-ink-muted)]">/100</span>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------------------
 * 3. JsonHighlight (Zero-Dependency Semantic JSON Syntax Highlighter)
 * ---------------------------------------------------------------------------- */

const JSON_TOKEN_REGEX =
  /("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*"(?:\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g;

export function JsonHighlight({ code, className = '' }: { code: string; className?: string }) {
  const parts = React.useMemo(() => {
    const nodes: React.ReactNode[] = [];
    let lastIndex = 0;
    let key = 0;
    for (const match of code.matchAll(JSON_TOKEN_REGEX)) {
      const idx = match.index ?? 0;
      if (idx > lastIndex) {
        nodes.push(
          <span key={`p-${key++}`} style={{ color: 'var(--fs-code-punct)' }}>
            {code.slice(lastIndex, idx)}
          </span>,
        );
      }
      const token = match[0];
      let color = 'var(--fs-code-number)';
      if (token.startsWith('"')) {
        color = token.endsWith(':') ? 'var(--fs-code-key)' : 'var(--fs-code-string)';
      } else if (token === 'true' || token === 'false' || token === 'null') {
        color = 'var(--fs-code-bool)';
      }
      nodes.push(
        <span key={`t-${key++}`} style={{ color }}>
          {token}
        </span>,
      );
      lastIndex = idx + token.length;
    }
    if (lastIndex < code.length) {
      nodes.push(
        <span key={`p-${key++}`} style={{ color: 'var(--fs-code-punct)' }}>
          {code.slice(lastIndex)}
        </span>,
      );
    }
    return nodes;
  }, [code]);

  return (
    <pre
      className={`overflow-auto font-mono text-[0.8125rem] leading-[1.65] text-[var(--fs-ink-base)] ${className}`}
    >
      <code>{parts}</code>
    </pre>
  );
}
