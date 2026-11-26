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
  open: boolean;
  policies: PolicyRuleAST[];
  latestEval: EvalRunSummary | null;
  analystName: string | null;
  onClose: () => void;
  onRevoked: (policy: PolicyRuleAST) => void;
}

export function ActivePoliciesDrawer({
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

  useDialogA11y(open, onClose, drawerRef);

  if (!open) return null;

  const isPreRunSeed = Boolean(
    latestEval?.id === 'eval-seed-01' ||
      latestEval?.runName.toLowerCase().includes('pre-run'),
  );
  const evalChartData = latestEval
    ? [
        { name: 'Recall Critical', value: Math.round(latestEval.recallCritical * 100), color: '#10B981' },
        ...(latestEval.promptInjectionResistance !== undefined && !isPreRunSeed
          ? [
              {
                name: 'Chống Injection',
                value: Math.round(latestEval.promptInjectionResistance * 100),
                color: '#06B6D4',
              },
            ]
          : []),
        { name: 'FPR Chặn nhầm', value: Math.round(latestEval.fprLegit * 100), color: '#F43F5E' },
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
      role="dialog"
      aria-modal="true"
      aria-label="Danh sách Chính sách Phòng vệ & Eval"
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
    >
      <div
        ref={drawerRef}
        tabIndex={-1}
        className="flex h-full w-full max-w-xl flex-col border-l border-slate-800 bg-[#090D16] shadow-2xl focus:outline-none"
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-emerald-400" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-bold text-white">
                Kho Chính sách Phòng vệ &amp; Eval Benchmark
              </h3>
              <p className="text-[11px] text-slate-400">
                4 luật nền được khóa bảo vệ · Luật duyệt demo tự hết hạn sau 6 giờ
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng ngăn kéo chính sách"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
              {error}
            </div>
          )}

          {/* Eval Chart Section (Honest Provenance — P2 #7) */}
          {latestEval && (
            <div className="rounded-2xl border border-slate-800 bg-[#0F172A]/80 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-semibold text-white">
                    {latestEval.runName} ({latestEval.totalCases} ca)
                  </h4>
                  {isPreRunSeed && (
                    <span className="mt-1 inline-block rounded border border-amber-500/35 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                      SEED PRE-RUN (Chưa phải kết quả đo cuối)
                    </span>
                  )}
                </div>
                <span className="font-mono text-[10px] text-slate-400">
                  p95: {latestEval.p95FastMs}ms · ~{latestEval.avgCostVnd}đ/ca
                </span>
              </div>
              <div className="mt-3 h-40 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={evalChartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                    <XAxis dataKey="name" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fill: '#64748B', fontSize: 10 }} unit="%" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        borderColor: '#334155',
                        fontSize: 12,
                        color: '#F8FAFC',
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
                <div
                  key={pol.id}
                  className="rounded-xl border border-slate-800 bg-[#0F172A]/80 p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] font-bold text-cyan-300">
                        {pol.code}
                      </code>
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
                          isActive
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : pol.status === 'DRAFT_BY_AI'
                              ? 'bg-amber-500/15 text-amber-300'
                              : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {pol.status}
                      </span>
                      <span className="rounded bg-slate-800/80 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                        {pol.effect}
                      </span>
                    </div>

                    {pol.isProtected ? (
                      <span className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] font-medium text-slate-300">
                        <Lock className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                        Luật nền bảo vệ
                      </span>
                    ) : (
                      isActive && (
                        <button
                          type="button"
                          disabled={revokingId === pol.id}
                          onClick={() => handleRevoke(pol)}
                          className="inline-flex items-center gap-1 rounded-md border border-rose-500/40 bg-rose-500/10 px-2 py-0.5 text-[10px] font-semibold text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                          Thu hồi
                        </button>
                      )
                    )}
                  </div>

                  <p className="mt-1.5 text-xs font-medium text-white">{pol.name}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-3 font-mono text-[10px] text-slate-400">
                    {pol.approvedByHuman && <span>Duyệt: {pol.approvedByHuman}</span>}
                    {pol.expiresAt ? (
                      <span className="inline-flex items-center gap-1 text-amber-300">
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
