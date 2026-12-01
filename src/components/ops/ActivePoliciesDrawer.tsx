'use client';

import React, { useRef, useState } from 'react';
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Clock, Lock, Shield, Trash2, X } from 'lucide-react';
import type { EvalRunSummary, PolicyRuleAST } from '@/shared/types';
import { useDialogA11y } from './useDialogA11y';

interface ActivePoliciesDrawerProps {
  inline?: boolean;
  open: boolean;
  policies: PolicyRuleAST[];
  latestEval: EvalRunSummary | null;
  analystName: string | null;
  onClose: () => void;
  onRevoked: (policy: PolicyRuleAST) => void;
}

export function ActivePoliciesDrawer({
  inline = false,
  open,
  policies,
  latestEval,
  analystName,
  onClose,
  onRevoked,
}: ActivePoliciesDrawerProps) {
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useDialogA11y(open && !inline, onClose, drawerRef);

  if (!open) return null;

  const isPreRunSeed = Boolean(
    latestEval?.id === 'eval-seed-01' ||
      latestEval?.runName.toLowerCase().includes('pre-run'),
  );
  const evalChartData = latestEval
    ? [
        { name: 'Recall Critical', value: Math.round(latestEval.recallCritical * 100), color: '#f5f5f5' },
        ...(latestEval.promptInjectionResistance !== undefined && !isPreRunSeed
          ? [
              {
                name: 'Chống Injection',
                value: Math.round(latestEval.promptInjectionResistance * 100),
                color: '#a3a3a3',
              },
            ]
          : []),
        { name: 'FPR Chặn nhầm', value: Math.round(latestEval.fprLegit * 100), color: '#ff5a5a' },
      ]
    : [];

  const handleRevoke = async (policy: PolicyRuleAST) => {
    if (policy.isProtected) return;
    if (!analystName) {
      setError('Phiên chuyên viên chưa được xác thực. Vui lòng đăng nhập chế độ Chuyên viên trên /ops.');
      return;
    }
    setRevokingId(policy.id);
    setError(null);
    try {
      const res = await fetch('/api/ops/policies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          policyId: policy.id,
          action: 'REVOKE',
          analystName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.message || 'Không thể thu hồi luật.');
        return;
      }
      if (data.policy) onRevoked(data.policy);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi kết nối khi thu hồi luật.');
    } finally {
      setRevokingId(null);
    }
  };

  return (
    <div
      role={inline ? 'region' : 'dialog'}
      aria-modal={inline ? undefined : true}
      aria-label="Danh sách Chính sách Phòng vệ & Eval"
      className={inline ? 'zen-card min-w-0' : 'fixed inset-0 z-50 flex justify-end bg-[var(--fs-overlay)] backdrop-blur-sm'}
    >
      <div
        ref={drawerRef}
        tabIndex={-1}
        className={inline ? 'flex w-full min-w-0 flex-col focus:outline-none' : 'flex h-full w-full max-w-xl flex-col border-l border-[var(--fs-border-subtle)] bg-[var(--fs-canvas)] shadow-[var(--fs-shadow-4)] focus:outline-none'}
      >
        <div className="flex items-center justify-between border-b border-[var(--fs-border-pale)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--fs-safe-soft)] text-[var(--fs-safe)]">
              <Shield className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-sm font-semibold tracking-[-0.015em] text-[var(--fs-ink-strong)]">
                Kho Chính sách Phòng vệ &amp; Eval Benchmark
              </h3>
              <p className="text-[0.8125rem] text-[var(--fs-ink-muted)]">
                4 luật nền được khoá bảo vệ · Luật duyệt demo tự hết hạn sau 6 giờ
              </p>
            </div>
          </div>
          {!inline && <button
            type="button"
            onClick={onClose}
            aria-label="Đóng ngăn kéo chính sách"
            className="pressable zen-focus flex h-12 w-12 shrink-0 items-center justify-center rounded-lg text-[var(--fs-ink-muted)] hover:bg-[var(--fs-neutral-soft)] hover:text-[var(--fs-ink-strong)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>}
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {error && (
            <div className="rounded-xl border border-[var(--fs-danger-border)] bg-[var(--fs-danger-soft)] px-3.5 py-2.5 text-xs text-[var(--fs-danger-ink)]">
              {error}
            </div>
          )}

          {/* Eval Chart Section */}
          {latestEval && (
            <div className="zen-card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-semibold text-[var(--fs-ink-strong)]">
                    {latestEval.runName} ({latestEval.totalCases} ca)
                  </h4>
                  {isPreRunSeed && (
                    <span className="mt-1 inline-block rounded-md border border-[var(--fs-warn-border)] bg-[var(--fs-warn-soft)] px-1.5 py-0.5 font-mono text-[0.8125rem] text-[var(--fs-warn-ink)]">
                      SEED PRE-RUN (Chưa phải kết quả đo cuối)
                    </span>
                  )}
                </div>
                <span className="font-mono text-[0.8125rem] tabular-nums text-[var(--fs-ink-muted)]">
                  p95: {latestEval.p95FastMs}ms · ~{latestEval.avgCostVnd}đ/ca
                </span>
              </div>
              <div className="mt-3 h-40 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={evalChartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                    <XAxis dataKey="name" tick={{ fill: 'var(--fs-ink-muted)', fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fill: 'var(--fs-ink-subtle)', fontSize: 10 }} unit="%" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--fs-surface)',
                        borderColor: 'var(--fs-border-subtle)',
                        borderRadius: '10px',
                        fontSize: 12,
                        color: 'var(--fs-ink-strong)',
                      }}
                      formatter={(val: number) => [`${val}%`, 'Chỉ số']}
                    />
                    <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                      {evalChartData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Policy Rules List */}
          <div className="space-y-2.5">
            {policies.map((pol) => {
              const isActive = pol.status === 'ACTIVE';
              return (
                <div key={pol.id} className="zen-card p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <code className="rounded-md border border-[var(--fs-info-border)] bg-[var(--fs-info-soft)] px-1.5 py-0.5 font-mono text-[0.8125rem] font-semibold text-[var(--fs-info-ink)]">
                        {pol.code}
                      </code>
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[0.8125rem] font-semibold ${
                          isActive
                            ? 'bg-[var(--fs-safe-soft)] text-[var(--fs-safe-ink)]'
                            : pol.status === 'DRAFT_BY_AI'
                              ? 'bg-[var(--fs-warn-soft)] text-[var(--fs-warn-ink)]'
                              : 'bg-[var(--fs-neutral-soft)] text-[var(--fs-ink-muted)]'
                        }`}
                      >
                        {pol.status}
                      </span>
                      <span className="rounded-md bg-[var(--fs-surface-subtle)] px-1.5 py-0.5 font-mono text-[0.8125rem] text-[var(--fs-ink-base)]">
                        {pol.effect}
                      </span>
                    </div>

                    {pol.isProtected ? (
                      <span className="inline-flex items-center gap-1 rounded-md border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] px-2 py-0.5 text-[0.8125rem] font-medium text-[var(--fs-ink-muted)]">
                        <Lock className="h-3 w-3 text-[var(--fs-safe)]" aria-hidden="true" />
                        Luật nền bảo vệ
                      </span>
                    ) : (
                      isActive && (
                        <button
                          type="button"
                          disabled={revokingId === pol.id}
                          onClick={() => handleRevoke(pol)}
                          className="pressable inline-flex items-center gap-1 rounded-md border border-[var(--fs-danger-border)] bg-[var(--fs-danger-soft)] px-2 py-0.5 text-[0.8125rem] font-semibold text-[var(--fs-danger-ink)] disabled:opacity-50"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                          Thu hồi
                        </button>
                      )
                    )}
                  </div>

                  <p className="mt-2 text-xs font-semibold text-[var(--fs-ink-strong)]">{pol.name}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-3 font-mono text-[0.8125rem] text-[var(--fs-ink-muted)]">
                    {pol.approvedByHuman && <span>Duyệt: {pol.approvedByHuman}</span>}
                    {pol.expiresAt ? (
                      <span className="inline-flex items-center gap-1 text-[var(--fs-warn-ink)]">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        Hết hạn: {new Date(pol.expiresAt).toLocaleTimeString('vi-VN')}
                      </span>
                    ) : (
                      <span>Hiệu lực vĩnh viễn</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
