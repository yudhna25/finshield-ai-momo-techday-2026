'use client';

import React, { useState } from 'react';
import { Flame, Loader2, ShieldAlert, Zap } from 'lucide-react';
import type { ScamAlertRecord } from '@/shared/types';

interface IncidentStressControlsProps {
  onDrillInjected: (alerts: ScamAlertRecord[]) => void;
}

const DRILL_SCENARIOS = [
  {
    id: 'MULE_RING',
    label: 'Mule Ring ngủ đông (4 ca)',
    accent: 'hover:border-rose-500/50 hover:text-rose-200',
  },
  {
    id: 'QUISHING_WAVE',
    label: 'Làn sóng Quishing QR',
    accent: 'hover:border-amber-500/50 hover:text-amber-200',
  },
  {
    id: 'ATO_BURST',
    label: 'Chiếm đoạt TK (ATO)',
    accent: 'hover:border-purple-500/50 hover:text-purple-200',
  },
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
    <section className="rounded-2xl border border-slate-800/80 bg-[#0F172A]/65 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
          <Flame className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
          Diễn tập Sự cố (Stress Drill)
        </div>
        <span className="rounded border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
          SIMULATED_DRILL
        </span>
      </div>

      <p className="mt-1 text-[11px] text-slate-500">
        Bơm chùm 4 cảnh báo liên kết cùng tài khoản mule để kiểm thử đồ thị tức thì.
      </p>

      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {DRILL_SCENARIOS.map((sc) => (
          <button
            key={sc.id}
            type="button"
            disabled={runningId !== null}
            onClick={() => runDrill(sc.id)}
            className={`inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#090D16] px-2.5 py-1.5 text-[11px] font-medium text-slate-300 transition disabled:opacity-50 ${sc.accent}`}
          >
            {runningId === sc.id ? (
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
            ) : (
              <Zap className="h-3 w-3 text-amber-400" aria-hidden="true" />
            )}
            {sc.label}
          </button>
        ))}
      </div>

      {message && (
        <div className="mt-2 flex items-center gap-1.5 text-[11px] text-amber-200">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-amber-400" aria-hidden="true" />
          {message}
        </div>
      )}
    </section>
  );
}
