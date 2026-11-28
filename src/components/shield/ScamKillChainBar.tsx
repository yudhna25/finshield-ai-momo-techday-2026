'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Hourglass, KeyRound, PhoneOff, ShieldAlert } from 'lucide-react';
import type { RiskVerdict } from '@/shared/types';
import { buildScamKillChain, type KillChainPhase, type KillChainPhaseId } from './kill-chain';
import { PLAIN_PHASE, plainEvidence, plainTitle } from '@/components/shared/plain-copy';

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
      aria-label="Kẻ gian đang ở bước nào: 4 bước lừa đảo thường gặp"
      className="rounded-[var(--fs-radius-card)] border border-[var(--fs-border-pale)] bg-[var(--fs-surface)] p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="fs-heading text-[17px] text-[var(--fs-ink-strong)]">Kẻ gian đang ở bước nào?</p>
          <p className="mt-1 text-[14px] leading-snug text-[var(--fs-ink-muted)]">
            4 bước kẻ gian thường làm. Bước tô đỏ là đã thấy trong tin nhắn hoặc cuộc gọi của bạn.
          </p>
        </div>
        <span className="shrink-0 rounded-md border border-[var(--fs-danger-border)] px-2 py-0.5 text-[13px] font-semibold text-[var(--fs-danger-ink)]">
          Đã thấy {summary.activeCount}/4 bước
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
                  <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--fs-ink-muted)]">
                    {isHighest && (
                      <span
                        className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--fs-danger)]"
                        aria-hidden="true"
                      />
                    )}
                    Bước {phase.step}
                  </span>
                </div>

                <span
                  className={`mt-2 text-[14.5px] font-semibold leading-tight ${
                    phase.active ? 'text-[var(--fs-danger-ink)]' : 'text-[var(--fs-ink-muted)]'
                  }`}
                >
                  {PLAIN_PHASE[phase.id].label}
                </span>

                <span className="mt-1 line-clamp-2 text-[12.5px] leading-snug text-[var(--fs-ink-muted)]">
                  {phase.active ? `${phase.matchedSignals.length} dấu hiệu` : 'Chưa thấy'}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      {/* Active Phase Detail Strip */}
      {selectedPhase && (
        <div className="mt-3 rounded-[var(--fs-radius-control)] border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] p-3.5 text-[14px]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold text-[var(--fs-ink-strong)]">
              Bước {selectedPhase.step} · {PLAIN_PHASE[selectedPhase.id].label}: {PLAIN_PHASE[selectedPhase.id].desc}
            </p>
          </div>
          <ul className="mt-2 space-y-1.5 text-[14px] text-[var(--fs-ink-base)]">
            {selectedPhase.matchedSignals.map((sig) => (
              <li key={sig.id} className="flex items-start gap-1.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--fs-danger)]" aria-hidden="true" />
                <span className="min-w-0 break-words">
                  <strong className="font-semibold text-[var(--fs-ink-strong)]">{plainTitle(sig.title)}</strong>
                  {sig.evidence && sig.evidence.trim() !== sig.title.trim() ? ` — ${plainEvidence(sig.evidence)}` : ''}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
