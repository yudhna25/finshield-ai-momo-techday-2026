'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Hourglass, KeyRound, PhoneOff, ShieldAlert } from 'lucide-react';
import type { RiskVerdict } from '@/shared/types';
import { buildScamKillChain, type KillChainPhase, type KillChainPhaseId } from './kill-chain';

function PhaseIcon({ id, className }: { id: KillChainPhaseId; className?: string }) {
  switch (id) {
    case 'lure':
      return <ShieldAlert className={className} aria-hidden="true" />;
    case 'isolation':
      return <PhoneOff className={className} aria-hidden="true" />;
    case 'urgency':
      return <Hourglass className={className} aria-hidden="true" />;
    case 'takeover':
      return <KeyRound className={className} aria-hidden="true" />;
  }
}

interface ScamKillChainBarProps {
  verdict: Pick<RiskVerdict, 'verdictId' | 'riskLevel' | 'signals'>;
}

/**
 * A2 — Thanh tiến trình Chuỗi lừa đảo 4 pha (Scam Kill-Chain):
 * Mồi nhử -> Cô lập -> Hối thúc -> Chiếm quyền, ánh xạ trực tiếp từ các tín hiệu `psych-*`.
 */
export function ScamKillChainBar({ verdict }: ScamKillChainBarProps) {
  const summary = useMemo(() => buildScamKillChain(verdict), [verdict]);
  const defaultSelected = useMemo<KillChainPhaseId | null>(() => {
    const activePhases = summary.phases.filter((p) => p.active);
    return activePhases.length > 0 ? activePhases[activePhases.length - 1].id : null;
  }, [summary]);

  const [selectedId, setSelectedId] = useState<KillChainPhaseId | null>(defaultSelected);

  useEffect(() => {
    setSelectedId(defaultSelected);
  }, [verdict.verdictId, defaultSelected]);

  if (summary.activeCount === 0) return null;

  const selectedPhase: KillChainPhase | undefined = summary.phases.find(
    (p) => p.id === selectedId && p.active,
  );

  return (
    <div
      aria-label="Chuỗi thao túng tâm lý 4 pha (Scam Kill-Chain)"
      className="rounded-2xl border border-[var(--fs-danger-border)] bg-[var(--fs-surface)] p-4 shadow-[var(--fs-shadow-1)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[var(--fs-danger-ink)]">
            Chuỗi lừa đảo (Scam Kill-Chain)
          </p>
          <p className="mt-0.5 text-[12px] text-[var(--fs-ink-muted)]">
            Tiến trình thao túng tâm lý phát hiện trong nội dung &amp; ngữ cảnh cuộc gọi
          </p>
        </div>
        <span className="rounded-full border border-[var(--fs-danger-border)] bg-[var(--fs-danger-soft)] px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-[var(--fs-danger-ink)]">
          {summary.activeCount}/4 pha kích hoạt
        </span>
      </div>

      {/* 4-Phase Stepper (2x2 on 375px mobile, 4-column pipeline on sm+) */}
      <ol className="mt-3.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {summary.phases.map((phase) => {
          const isSelected = selectedPhase?.id === phase.id;
          const isHighest = phase.active && phase.step === summary.highestActiveStep;
          return (
            <li key={phase.id} className="relative min-w-0">
              <button
                type="button"
                disabled={!phase.active}
                aria-pressed={phase.active ? isSelected : undefined}
                onClick={() => phase.active && setSelectedId(phase.id)}
                className={`pressable zen-focus flex h-full w-full flex-col items-start rounded-xl border p-2.5 text-left transition-colors ${
                  phase.active
                    ? isSelected
                      ? 'border-[var(--fs-danger)] bg-[var(--fs-danger-soft)] shadow-[var(--fs-shadow-1)]'
                      : 'border-[var(--fs-danger-border)] bg-[var(--fs-danger-soft)]/55 hover:bg-[var(--fs-danger-soft)]'
                    : 'cursor-default border-dashed border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] opacity-60'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-1">
                  <span
                    className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${
                      phase.active
                        ? 'bg-[var(--fs-danger)] text-[var(--fs-on-danger)]'
                        : 'bg-[var(--fs-neutral-soft)] text-[var(--fs-ink-muted)]'
                    }`}
                  >
                    <PhaseIcon id={phase.id} className="h-3.5 w-3.5" />
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase text-[var(--fs-ink-muted)]">
                    {isHighest && (
                      <span
                        className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--fs-danger)]"
                        aria-hidden="true"
                      />
                    )}
                    Pha {phase.step}
                  </span>
                </div>

                <span
                  className={`mt-2 text-[13px] font-semibold leading-tight ${
                    phase.active ? 'text-[var(--fs-danger-ink)]' : 'text-[var(--fs-ink-muted)]'
                  }`}
                >
                  {phase.label}
                </span>

                <span className="mt-1 line-clamp-2 text-[11px] leading-snug text-[var(--fs-ink-muted)]">
                  {phase.active
                    ? `${phase.matchedSignals.length} dấu hiệu khớp`
                    : 'Chưa phát hiện'}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      {/* Active Phase Detail Strip */}
      {selectedPhase && (
        <div className="mt-3 rounded-xl border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] p-3 text-[12.5px]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold text-[var(--fs-ink-strong)]">
              Pha {selectedPhase.step}: {selectedPhase.label} — {selectedPhase.shortDesc}
            </p>
          </div>
          <ul className="mt-1.5 space-y-1 text-[12px] text-[var(--fs-ink-base)]">
            {selectedPhase.matchedSignals.map((sig) => (
              <li key={sig.id} className="flex items-start gap-1.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--fs-danger)]" aria-hidden="true" />
                <span className="min-w-0 break-words">
                  <strong className="font-semibold text-[var(--fs-ink-strong)]">{sig.title}:</strong> {sig.evidence}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
