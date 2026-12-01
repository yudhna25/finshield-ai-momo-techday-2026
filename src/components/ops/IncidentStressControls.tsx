'use client';

import React, { useState } from 'react';
import { Flame, Loader2, ShieldAlert, Zap } from 'lucide-react';
import type { ScamAlertRecord } from '@/shared/types';

interface IncidentStressControlsProps {
  onDrillInjected: (alerts: ScamAlertRecord[]) => void;
}

const DRILL_SCENARIOS = [
  { id: 'MULE_RING', label: 'Mule Ring ngủ đông (4 ca)' },
  { id: 'QUISHING_WAVE', label: 'Làn sóng Quishing QR' },
  { id: 'ATO_BURST', label: 'Chiếm đoạt TK (ATO)' },
] as const;

export function IncidentStressControls({ onDrillInjected }: IncidentStressControlsProps) {
  const [runningId, setRunningId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const runDrill = async (scenarioId: string) => {
    setRunningId(scenarioId);
    setMessage(null);
    try {
      const res = await fetch('/api/ops/stress-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scenario: scenarioId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data?.message || 'Không thể chạy diễn tập.');
        return;
      }
      if (Array.isArray(data.alerts) && data.alerts.length > 0) {
        onDrillInjected(data.alerts);
        setMessage(`Đã bơm ${data.alerts.length} cảnh báo [SIMULATED_DRILL] để kiểm thử Đồ thị Mule.`);
      }
    } catch {
      setMessage('Lỗi kết nối khi chạy diễn tập sự cố.');
    } finally {
      setRunningId(null);
    }
  };

  return (
    <section className="zen-card p-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--fs-ink-strong)]">
          <Flame className="h-3.5 w-3.5 text-[var(--fs-warn)]" aria-hidden="true" />
          Diễn tập Sự cố (Stress Drill)
        </div>
        <span className="rounded-md border border-[var(--fs-warn-border)] bg-[var(--fs-warn-soft)] px-1.5 py-0.5 font-mono text-[0.8125rem] font-semibold text-[var(--fs-warn-ink)]">
          SIMULATED_DRILL
        </span>
      </div>

      <p className="mt-1 text-[0.8125rem] leading-relaxed text-[var(--fs-ink-muted)]">
        Bơm chùm 4 cảnh báo liên kết cùng tài khoản mule để kiểm thử đồ thị tức thì.
      </p>

      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {DRILL_SCENARIOS.map((sc) => (
          <button
            key={sc.id}
            type="button"
            disabled={runningId !== null}
            onClick={() => runDrill(sc.id)}
            className="pressable zen-focus inline-flex items-center gap-1.5 rounded-lg border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] px-2.5 py-1.5 text-[0.8125rem] font-medium text-[var(--fs-ink-base)] hover:border-[var(--fs-warn-border)] hover:text-[var(--fs-ink-strong)] disabled:opacity-50"
          >
            {runningId === sc.id ? (
              <Loader2 className="h-3 w-3 animate-spin text-[var(--fs-brand)]" aria-hidden="true" />
            ) : (
              <Zap className="h-3 w-3 text-[var(--fs-warn)]" aria-hidden="true" />
            )}
            {sc.label}
          </button>
        ))}
      </div>

      {message && (
        <div className="mt-2 flex items-center gap-1.5 text-[0.8125rem] text-[var(--fs-warn-ink)]">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[var(--fs-warn)]" aria-hidden="true" />
          {message}
        </div>
      )}
    </section>
  );
}
