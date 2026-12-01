'use client';

import React, { useMemo, useState } from 'react';
import {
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

export function formatRelativeTime(iso: string): string {
  const diffMin = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (diffMin < 1) return 'Vừa xong';
  if (diffMin < 60) return `${diffMin}p trước`;
  const hrs = Math.floor(diffMin / 60);
  if (hrs < 24) return `${hrs}g trước`;
  return `${Math.floor(hrs / 24)}n trước`;
}

export function severityStyle(score: number): { rail: string; badge: string } {
  if (score >= 85) {
    return {
      rail: 'bg-[var(--fs-danger)]',
      badge: 'border-[var(--fs-danger-border)] bg-[var(--fs-danger-soft)] text-[var(--fs-danger-ink)]',
    };
  }
  if (score >= 60) {
    return {
      rail: 'bg-[var(--fs-warn)]',
      badge: 'border-[var(--fs-warn-border)] bg-[var(--fs-warn-soft)] text-[var(--fs-warn-ink)]',
    };
  }
  return {
    rail: 'bg-[var(--fs-info)]',
    badge: 'border-[var(--fs-info-border)] bg-[var(--fs-info-soft)] text-[var(--fs-info-ink)]',
  };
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
      const hay =
        `${a.id} ${a.maskedAccount ?? ''} ${a.domainNormalized ?? ''} ${a.piiRedactedPreview ?? ''} ${SCAM_TYPOLOGY_LABELS_VI[a.typology]}`.toLowerCase();
      return hay.includes(q);
    });
  }, [alerts, filter, query]);

  return (
    <section className="zen-card flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--fs-border-pale)] px-4 py-3.5">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[var(--fs-danger-soft)] text-[var(--fs-danger)]">
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <h2 className="text-[13.5px] font-semibold tracking-[-0.015em] text-[var(--fs-ink-strong)]">
              Hàng đợi Cảnh báo
            </h2>
          </div>
          <div className="mt-1.5 flex items-center gap-2 text-[0.8125rem] text-[var(--fs-ink-muted)]">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[0.8125rem] font-medium ${
                realtimeConnected
                  ? 'border-[var(--fs-safe-border)] bg-[var(--fs-safe-soft)] text-[var(--fs-safe-ink)]'
                  : 'border-[var(--fs-info-border)] bg-[var(--fs-info-soft)] text-[var(--fs-info-ink)]'
              }`}
            >
              <Radio className="h-2.5 w-2.5 animate-pulse motion-reduce:animate-none" aria-hidden="true" />
              {realtimeConnected
                ? dbMode === 'supabase'
                  ? 'Live Supabase'
                  : 'Live SSE'
                : dbMode === 'supabase'
                  ? 'Supabase Sync'
                  : 'Local Sync'}
            </span>
            <span className="font-mono tabular-nums">{alerts.length} hồ sơ</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenBatchModal}
          className="pressable zen-focus hidden h-8 items-center gap-1.5 rounded-[var(--fs-radius-control)] border border-[var(--fs-border-subtle)] bg-[var(--fs-surface-subtle)] px-3 text-xs font-semibold text-[var(--fs-ink-strong)] hover:border-[var(--fs-border-strong)] hover:bg-[var(--fs-neutral-soft-hover)] lg:inline-flex"
        >
          <FileSpreadsheet className="h-3.5 w-3.5 text-[var(--fs-info)]" aria-hidden="true" />
          + Lô CSV ($0)
        </button>
        <span className="text-base text-[var(--fs-ink-muted)] lg:hidden">Lô CSV · Mở trên máy tính</span>
      </div>

      {/* Search + Compact Filter Tabs */}
      <div className="space-y-2.5 border-b border-[var(--fs-border-pale)] px-4 py-3">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--fs-ink-subtle)]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm STK (***8821), domain, thủ đoạn..."
            aria-label="Tìm kiếm cảnh báo"
            className="h-8 w-full rounded-[var(--fs-radius-input)] border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] pl-8 pr-3 text-xs text-[var(--fs-ink-strong)] placeholder:text-[var(--fs-ink-subtle)] outline-none transition focus:border-[var(--fs-border-active)] focus:bg-[var(--fs-surface)]"
          />
        </div>

        <div className="flex flex-wrap gap-1">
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
              className={`pressable zen-focus rounded-lg px-2.5 py-1 text-[0.8125rem] font-medium ${
                filter === key
                  ? 'bg-[var(--fs-neutral-solid)] text-[var(--fs-on-neutral)]'
                  : 'bg-[var(--fs-surface-subtle)] text-[var(--fs-ink-muted)] hover:bg-[var(--fs-neutral-soft-hover)] hover:text-[var(--fs-ink-strong)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Triage Inbox */}
      <div className="max-h-[580px] divide-y divide-[var(--fs-border-pale)] overflow-y-auto">
        {filtered.length === 0 ? (
          <div className="px-4 py-12 text-center text-xs text-[var(--fs-ink-muted)]">
            Không có cảnh báo phù hợp với bộ lọc hiện tại.
          </div>
        ) : (
          filtered.map((alert) => {
            const isSelected = alert.id === selectedAlertId;
            const sev = severityStyle(alert.riskScore);
            return (
              <button
                key={alert.id}
                type="button"
                onClick={() => onSelectAlert(alert)}
                className={`group relative block w-full py-3 pl-4 pr-3.5 text-left transition-colors ${
                  isSelected
                    ? 'bg-[var(--fs-neutral-soft-hover)]'
                    : 'hover:bg-[var(--fs-neutral-soft)]'
                }`}
              >
                {/* 3px Left Severity Rail */}
                <span
                  aria-hidden="true"
                  className={`absolute inset-y-0 left-0 w-[3px] transition-opacity ${sev.rail} ${
                    isSelected ? 'opacity-100' : 'opacity-45 group-hover:opacity-80'
                  }`}
                />

                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-flex items-center rounded-md border px-1.5 py-0.5 font-mono text-[0.8125rem] font-semibold tabular-nums ${sev.badge}`}
                    >
                      {alert.riskScore}/100
                    </span>

                    {alert.userReported && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-[var(--fs-brand-border)] bg-[var(--fs-brand-soft)] px-1.5 py-0.5 text-[0.8125rem] font-semibold text-[var(--fs-brand-ink)]">
                        <Flag className="h-2.5 w-2.5 text-[var(--fs-brand)]" aria-hidden="true" />
                        Ưu tiên
                      </span>
                    )}

                    {alert.source === 'BATCH_IMPORT' && (
                      <span className="rounded-md border border-[var(--fs-info-border)] bg-[var(--fs-info-soft)] px-1.5 py-0.5 font-mono text-[0.8125rem] text-[var(--fs-info-ink)]">
                        CSV $0
                      </span>
                    )}

                    {alert.source === 'SIMULATED_DRILL' && (
                      <span className="inline-flex items-center gap-0.5 rounded-md border border-[var(--fs-warn-border)] bg-[var(--fs-warn-soft)] px-1.5 py-0.5 font-mono text-[0.8125rem] text-[var(--fs-warn-ink)]">
                        <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                        DRILL
                      </span>
                    )}
                  </div>

                  <span className="shrink-0 font-mono text-[0.8125rem] tabular-nums text-[var(--fs-ink-subtle)]">
                    {formatRelativeTime(alert.createdAt)}
                  </span>
                </div>

                <p className="mt-1.5 line-clamp-2 text-[12.5px] font-medium leading-snug text-[var(--fs-ink-strong)]">
                  {alert.piiRedactedPreview || SCAM_TYPOLOGY_LABELS_VI[alert.typology]}
                </p>

                <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[0.8125rem] tabular-nums text-[var(--fs-ink-muted)]">
                  {alert.maskedAccount && (
                    <span className="font-medium text-[var(--fs-danger-ink)]">STK {alert.maskedAccount}</span>
                  )}
                  {alert.amountVnd !== undefined && alert.amountVnd > 0 && (
                    <span className="font-medium text-[var(--fs-warn-ink)]">
                      {alert.amountVnd.toLocaleString('vi-VN')}đ
                    </span>
                  )}
                  {alert.domainNormalized && (
                    <span className="max-w-[140px] truncate text-[var(--fs-ink-base)]">
                      {alert.domainNormalized}
                    </span>
                  )}
                  <span
                    className={`ml-auto rounded-md px-1.5 py-0.5 text-[0.8125rem] font-semibold ${
                      alert.status === 'CONTAINED'
                        ? 'bg-[var(--fs-safe-soft)] text-[var(--fs-safe-ink)]'
                        : alert.status === 'INVESTIGATING'
                          ? 'bg-[var(--fs-warn-soft)] text-[var(--fs-warn-ink)]'
                          : 'bg-[var(--fs-neutral-soft)] text-[var(--fs-ink-muted)]'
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
