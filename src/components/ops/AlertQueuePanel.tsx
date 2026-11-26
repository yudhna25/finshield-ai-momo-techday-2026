'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  FileSpreadsheet,
  Flag,
  Radio,
  Search,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { SCAM_TYPOLOGY_LABELS_VI } from '@/shared/constants';
import type { ScamAlertRecord } from '@/shared/types';

type FilterTab = 'ALL' | 'CRITICAL' | 'REPORTED' | 'BATCH' | 'DRILL';

interface AlertQueuePanelProps {
  alerts: ScamAlertRecord[];
  selectedAlertId: string | null;
  realtimeConnected: boolean;
  dbMode: string;
  onSelectAlert: (alert: ScamAlertRecord) => void;
  onOpenBatchModal: () => void;
}

function formatRelativeTime(iso: string): string {
  const diffMin = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (diffMin < 1) return 'Vừa xong';
  if (diffMin < 60) return `${diffMin}p trước`;
  const hrs = Math.floor(diffMin / 60);
  if (hrs < 24) return `${hrs}g trước`;
  return `${Math.floor(hrs / 24)}n trước`;
}

function riskBadgeClass(score: number): string {
  if (score >= 85) return 'border-rose-500/40 bg-rose-500/15 text-rose-300';
  if (score >= 60) return 'border-amber-500/40 bg-amber-500/15 text-amber-300';
  return 'border-sky-500/40 bg-sky-500/15 text-sky-300';
}

export function AlertQueuePanel({
  alerts,
  selectedAlertId,
  realtimeConnected,
  dbMode,
  onSelectAlert,
  onOpenBatchModal,
}: AlertQueuePanelProps) {
  const [filter, setFilter] = useState<FilterTab>('ALL');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return alerts.filter((a) => {
      if (filter === 'CRITICAL' && a.riskLevel !== 'CRITICAL') return false;
      if (filter === 'REPORTED' && !a.userReported) return false;
      if (filter === 'BATCH' && a.source !== 'BATCH_IMPORT') return false;
      if (filter === 'DRILL' && a.source !== 'SIMULATED_DRILL') return false;
      if (!q) return true;
      const hay = `${a.id} ${a.maskedAccount ?? ''} ${a.domainNormalized ?? ''} ${a.piiRedactedPreview ?? ''} ${SCAM_TYPOLOGY_LABELS_VI[a.typology]}`.toLowerCase();
      return hay.includes(q);
    });
  }, [alerts, filter, query]);

  return (
    <section className="flex flex-col rounded-2xl border border-slate-800/90 bg-[#0F172A]/85 shadow-xl backdrop-blur">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 px-4 py-3">
        <div>
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-rose-400" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-white">Hàng đợi Cảnh báo Realtime</h2>
          </div>
          <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-400">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] ${
                realtimeConnected
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  : 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300'
              }`}
            >
              <Radio className="h-2.5 w-2.5 animate-pulse" aria-hidden="true" />
              {realtimeConnected
                ? dbMode === 'supabase'
                  ? 'Live Stream (Supabase)'
                  : 'Live Stream (<2s)'
                : dbMode === 'supabase'
                  ? 'Supabase Sync'
                  : 'Live Local Sync'}
            </span>
            <span className="font-mono">{alerts.length} ca</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenBatchModal}
          className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25 focus:outline-none focus:ring-2 focus:ring-cyan-400"
        >
          <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
          + Tải lô CSV/JSON ($0)
        </button>
      </div>

      {/* Search + Filter Pills */}
      <div className="space-y-2 border-b border-slate-800/70 px-4 py-2.5">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-500"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm theo STK (***8821), domain, thủ đoạn..."
            aria-label="Tìm kiếm cảnh báo"
            className="w-full rounded-lg border border-slate-800 bg-[#090D16] py-1.5 pl-8 pr-3 text-xs text-slate-200 placeholder:text-slate-500 focus:border-cyan-500/60 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['ALL', 'Tất cả'],
              ['REPORTED', 'Ưu tiên'],
              ['CRITICAL', 'Nguy hiểm'],
              ['BATCH', 'Lô CSV'],
              ['DRILL', 'Diễn tập'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-md px-2 py-1 text-[11px] font-medium transition ${
                filter === key
                  ? 'bg-slate-700 text-white ring-1 ring-slate-600'
                  : 'bg-slate-900/70 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Alert Cards */}
      <div className="max-h-[540px] divide-y divide-slate-800/70 overflow-y-auto">
        {filtered.length === 0 ? (
          <div className="px-4 py-10 text-center text-xs text-slate-400">
            Không có cảnh báo phù hợp với bộ lọc hiện tại.
          </div>
        ) : (
          filtered.map((alert) => {
            const isSelected = alert.id === selectedAlertId;
            return (
              <button
                key={alert.id}
                type="button"
                onClick={() => onSelectAlert(alert)}
                className={`block w-full px-4 py-3 text-left transition ${
                  isSelected
                    ? 'bg-slate-800/90 ring-1 ring-inset ring-cyan-500/50'
                    : 'hover:bg-slate-800/40'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 font-mono text-[11px] font-bold ${riskBadgeClass(alert.riskScore)}`}
                    >
                      <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                      {alert.riskScore}/100
                    </span>

                    {alert.userReported && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-pink-500/40 bg-pink-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-pink-200">
                        <Flag className="h-2.5 w-2.5" aria-hidden="true" />
                        Ưu tiên
                      </span>
                    )}

                    {alert.source === 'BATCH_IMPORT' && (
                      <span className="rounded-md border border-cyan-500/30 bg-cyan-500/10 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
                        CSV $0
                      </span>
                    )}

                    {alert.source === 'SIMULATED_DRILL' && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                        <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                        DRILL
                      </span>
                    )}
                  </div>

                  <span className="shrink-0 font-mono text-[10px] text-slate-500">
                    {formatRelativeTime(alert.createdAt)}
                  </span>
                </div>

                <p className="mt-1.5 line-clamp-2 text-xs font-medium text-slate-100">
                  {alert.piiRedactedPreview || SCAM_TYPOLOGY_LABELS_VI[alert.typology]}
                </p>

                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-slate-400">
                  {alert.maskedAccount && (
                    <span className="text-rose-300">STK {alert.maskedAccount}</span>
                  )}
                  {alert.amountVnd !== undefined && alert.amountVnd > 0 && (
                    <span className="text-amber-300">
                      {alert.amountVnd.toLocaleString('vi-VN')}đ
                    </span>
                  )}
                  {alert.domainNormalized && (
                    <span className="truncate text-slate-300">{alert.domainNormalized}</span>
                  )}
                  <span
                    className={`ml-auto rounded px-1.5 py-0.5 text-[10px] ${
                      alert.status === 'CONTAINED'
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : alert.status === 'INVESTIGATING'
                          ? 'bg-amber-500/15 text-amber-300'
                          : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {alert.status}
                  </span>
                </div>
              </button>
            );
          })
        )}
      </div>
    </section>
  );
}
