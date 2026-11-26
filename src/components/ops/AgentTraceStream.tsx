'use client';

import React from 'react';
import {
  Bot,
  CheckCircle2,
  Cpu,
  GitBranch,
  Loader2,
  Play,
  ShieldCheck,
  Terminal,
  Wrench,
} from 'lucide-react';
import type {
  AgentTraceStep,
  OpsInvestigationResult,
  ScamAlertRecord,
} from '@/shared/types';

interface AgentTraceStreamProps {
  selectedAlert: ScamAlertRecord | null;
  traces: AgentTraceStep[];
  investigation: OpsInvestigationResult | null;
  isInvestigating: boolean;
  error: string | null;
  onStartInvestigation: () => void;
}

const AGENT_META: Record<
  AgentTraceStep['agentName'],
  { label: string; role: string; color: string }
> = {
  FORENSICS_AGENT: {
    label: 'Agent 1 · Forensics',
    role: 'Bóc tách chứng cứ & đối chiếu Threat KB',
    color: 'text-cyan-300 border-cyan-500/30 bg-cyan-500/10',
  },
  MULE_GRAPH_AGENT: {
    label: 'Agent 2 · Mule Graph',
    role: 'Truy vết 2-hop & tính Blast Radius VNĐ',
    color: 'text-amber-300 border-amber-500/30 bg-amber-500/10',
  },
  POLICY_DRAFTER_AGENT: {
    label: 'Agent 3 · Policy Drafter',
    role: 'Soạn bản nháp PolicyRuleAST xác định',
    color: 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10',
  },
};

export function AgentTraceStream({
  selectedAlert,
  traces,
  investigation,
  isInvestigating,
  error,
  onStartInvestigation,
}: AgentTraceStreamProps) {
  return (
    <section className="rounded-2xl border border-slate-800/90 bg-[#0F172A]/85 p-4 shadow-xl backdrop-blur">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-cyan-400" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-white">
              Luồng Điều tra 3 AI Agents (Live Telemetry)
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            {selectedAlert
              ? `Đang chọn hồ sơ ${selectedAlert.id} · Rủi ro ${selectedAlert.riskScore}/100`
              : 'Chọn 1 cảnh báo bên trái để kích hoạt quy trình điều tra tự động'}
          </p>
        </div>

        <button
          type="button"
          disabled={!selectedAlert || isInvestigating}
          onClick={onStartInvestigation}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#D82D8B] to-rose-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-rose-950/50 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
        >
          {isInvestigating ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              Đang điều tra 3-Agent...
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              Điều tra bằng 3 AI Agents
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
          {error}
        </div>
      )}

      {traces.length === 0 && !isInvestigating ? (
        <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-[#090D16]/70 px-6 py-8 text-center">
          <Bot className="h-8 w-8 text-slate-600" aria-hidden="true" />
          <p className="mt-2 text-xs font-medium text-slate-300">
            Sẵn sàng chạy chuỗi Forensics → Mule Graph → Policy Drafter
          </p>
          <p className="mt-1 max-w-md text-[11px] text-slate-500">
            3 Agent chỉ đề xuất bản nháp luật <code className="font-mono text-amber-300">DRAFT_BY_AI</code> và
            trình chuyên viên con người kiểm duyệt trước khi phát hành.
          </p>
        </div>
      ) : (
        <div className="mt-3 space-y-2.5">
          {traces.map((step) => {
            const meta = AGENT_META[step.agentName];
            return (
              <div
                key={`${step.agentName}-${step.stepOrder}`}
                className="rounded-xl border border-slate-800/90 bg-[#090D16]/90 p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold ${meta.color}`}
                    >
                      <Terminal className="h-3 w-3" aria-hidden="true" />
                      {meta.label}
                    </span>
                    <span className="text-[11px] text-slate-400">{meta.role}</span>
                  </div>

                  <div className="flex items-center gap-2 font-mono text-[11px]">
                    <span className="text-slate-500">{step.durationMs}ms</span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        step.status === 'FALLBACK'
                          ? 'bg-amber-500/15 text-amber-300'
                          : 'bg-emerald-500/15 text-emerald-300'
                      }`}
                    >
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      {step.status === 'FALLBACK' ? 'SIMULATED' : step.status}
                    </span>
                  </div>
                </div>

                <p className="mt-2 text-xs leading-relaxed text-slate-200">{step.summary}</p>

                {step.toolCalls.length > 0 && (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <Wrench className="h-3 w-3 text-slate-500" aria-hidden="true" />
                    {step.toolCalls.map((tool) => (
                      <code
                        key={tool}
                        className="rounded bg-slate-800/90 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300"
                      >
                        {tool}()
                      </code>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {isInvestigating && traces.length < 3 && (
            <div className="flex items-center gap-2 rounded-xl border border-cyan-500/30 bg-cyan-500/5 px-3 py-2.5 font-mono text-xs text-cyan-300">
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              Đang stream tiến trình Agent #{traces.length + 1}...
            </div>
          )}

          {investigation && (
            <div className="space-y-1.5 rounded-xl border border-emerald-500/25 bg-emerald-500/5 px-3.5 py-2 text-[11px] text-slate-300">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                  <span className="font-medium text-emerald-200">
                    {investigation.campaignTitle}
                  </span>
                </div>
                <div className="flex items-center gap-3 font-mono text-[10px] text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <GitBranch className="h-3 w-3 text-cyan-400" aria-hidden="true" />
                    {investigation.caseId}
                  </span>
                  <span>{investigation.telemetry.totalMs}ms</span>
                  <span>{investigation.telemetry.estimatedCostVnd}đ</span>
                </div>
              </div>
              {investigation.telemetry.fallbackUsed && (
                <div className="font-mono text-[10px] text-amber-300">
                  Chế độ tương quan cục bộ (Mô phỏng — chờ nối DeepSeek-V4.1-Flash từ Lane 1)
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
