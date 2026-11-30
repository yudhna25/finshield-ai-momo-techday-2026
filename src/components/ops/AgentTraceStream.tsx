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
  { order: string; label: string; role: string; pillClass: string }
> = {
  FORENSICS_AGENT: {
    order: '01',
    label: 'Forensics Agent',
    role: 'Bóc tách chứng cứ & đối chiếu Threat KB',
    pillClass: 'border-[var(--fs-info-border)] bg-[var(--fs-info-soft)] text-[var(--fs-info-ink)]',
  },
  MULE_GRAPH_AGENT: {
    order: '02',
    label: 'Mule Graph Agent',
    role: 'Truy vết 2-hop & tính Blast Radius VNĐ',
    pillClass: 'border-[var(--fs-warn-border)] bg-[var(--fs-warn-soft)] text-[var(--fs-warn-ink)]',
  },
  POLICY_DRAFTER_AGENT: {
    order: '03',
    label: 'Policy Drafter Agent',
    role: 'Soạn bản nháp PolicyRuleAST xác định',
    pillClass: 'border-[var(--fs-safe-border)] bg-[var(--fs-safe-soft)] text-[var(--fs-safe-ink)]',
  },
};

function formatOpsCostVnd(costVnd: number): string {
  if (!Number.isFinite(costVnd) || costVnd <= 0) return '0đ';
  if (costVnd < 1) return '< 1đ';
  return `~${Math.round(costVnd).toLocaleString('vi-VN')}đ`;
}

export function formatOpsFallbackNotice(steps: AgentTraceStep[]): string {
  const fallbackAgents = steps
    .filter((step) => step.status === 'FALLBACK')
    .map((step) => AGENT_META[step.agentName]?.label ?? step.agentName);
  if (fallbackAgents.length > 0) {
    return `${fallbackAgents.join(', ')} dùng phân tích dự phòng do phản hồi AI không hợp lệ hoặc quá thời gian.`;
  }
  return 'Một bước điều tra dùng phân tích dự phòng do phản hồi AI không hợp lệ hoặc quá thời gian.';
}

export function AgentTraceStream({
  selectedAlert,
  traces,
  investigation,
  isInvestigating,
  error,
  onStartInvestigation,
}: AgentTraceStreamProps) {
  return (
    <section className="zen-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--fs-border-pale)] pb-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--fs-brand-soft)] text-[var(--fs-brand)]">
            <Cpu className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-[13.5px] font-semibold tracking-[-0.015em] text-[var(--fs-ink-strong)]">
              Chuỗi Điều tra 3 AI Agents
            </h2>
            <p className="text-[0.8125rem] text-[var(--fs-ink-muted)]">
              {selectedAlert
                ? `Hồ sơ ${selectedAlert.id} · Điểm rủi ro ${selectedAlert.riskScore}/100`
                : 'Chọn 1 cảnh báo bên trái để kích hoạt điều tra'}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={!selectedAlert || isInvestigating}
          onClick={onStartInvestigation}
          className="pressable zen-focus inline-flex h-9 items-center gap-2 rounded-[var(--fs-radius-control)] bg-[var(--fs-brand)] px-4 text-xs font-semibold text-[var(--fs-on-brand)] shadow-[var(--fs-shadow-1)] hover:bg-[var(--fs-brand-hover)] disabled:opacity-40"
        >
          {isInvestigating ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              Đang stream 3-Agent...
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
        <div className="mt-3 rounded-xl border border-[var(--fs-danger-border)] bg-[var(--fs-danger-soft)] px-3.5 py-2.5 text-xs text-[var(--fs-danger-ink)]">
          {error}
        </div>
      )}

      {traces.length === 0 && !isInvestigating ? (
        <div className="mt-3.5 flex flex-col items-center justify-center rounded-[14px] border border-dashed border-[var(--fs-border-subtle)] bg-[var(--fs-surface-subtle)] px-6 py-7 text-center">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--fs-surface)] text-[var(--fs-ink-muted)] shadow-[var(--fs-shadow-1)]">
            <Bot className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="mt-2.5 text-[13px] font-semibold text-[var(--fs-ink-strong)]">
            Sẵn sàng chạy chuỗi Forensics → Mule Graph → Policy Drafter
          </p>
          <p className="mt-1 max-w-md text-[0.8125rem] text-[var(--fs-ink-muted)]">
            3 AI Agents chỉ được quyền tạo bản nháp{' '}
            <code className="rounded bg-[var(--fs-warn-soft)] px-1.5 py-0.5 font-mono text-[0.8125rem] text-[var(--fs-warn-ink)]">
              DRAFT_BY_AI
            </code>{' '}
            và dừng lại chờ chuyên viên con người phê duyệt.
          </p>
        </div>
      ) : (
        <ol className="mt-3.5 space-y-2.5">
          {traces.map((step, idx) => {
            const meta = AGENT_META[step.agentName];
            const isLast = idx === traces.length - 1 && !isInvestigating;
            return (
              <li
                key={`${step.agentName}-${step.stepOrder}`}
                className="animate-zen-fade-up relative rounded-[14px] border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] p-3.5"
              >
                {!isLast && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-[-11px] left-6 h-2.5 w-px bg-[var(--fs-border-subtle)]"
                  />
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-0.5 font-mono text-[0.8125rem] font-semibold ${meta.pillClass}`}
                    >
                      <span>{meta.order}</span>
                      <span>{meta.label}</span>
                    </span>
                    <span className="text-[0.8125rem] text-[var(--fs-ink-muted)]">{meta.role}</span>
                  </div>

                  <div className="flex items-center gap-2 font-mono text-[0.8125rem] tabular-nums">
                    <span className="text-[var(--fs-ink-muted)]">{step.durationMs}ms</span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.8125rem] font-semibold ${
                        step.status === 'RUNNING'
                          ? 'bg-[var(--fs-brand-soft)] text-[var(--fs-brand-ink)]'
                          : step.status === 'FALLBACK'
                            ? 'bg-[var(--fs-warn-soft)] text-[var(--fs-warn-ink)]'
                            : 'bg-[var(--fs-safe-soft)] text-[var(--fs-safe-ink)]'
                      }`}
                    >
                      {step.status === 'RUNNING' ? (
                        <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                      ) : (
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      )}
                      {step.status === 'RUNNING'
                        ? 'ĐANG CHẠY'
                        : step.status === 'FALLBACK'
                          ? 'DỰ PHÒNG'
                          : step.status}
                    </span>
                  </div>
                </div>

                <p className="mt-2 text-[12.5px] leading-relaxed text-[var(--fs-ink-strong)]">
                  {step.summary}
                </p>

                {step.toolCalls.length > 0 && (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <Wrench className="h-3 w-3 text-[var(--fs-ink-subtle)]" aria-hidden="true" />
                    {step.toolCalls.map((tool) => (
                      <code
                        key={tool}
                        className="rounded-md border border-[var(--fs-border-pale)] bg-[var(--fs-surface)] px-1.5 py-0.5 font-mono text-[0.8125rem] text-[var(--fs-info-ink)]"
                      >
                        {tool}()
                      </code>
                    ))}
                  </div>
                )}
              </li>
            );
          })}

          {isInvestigating && traces.length < 3 && (
            <li className="flex items-center gap-2 rounded-[14px] border border-[var(--fs-brand-border)] bg-[var(--fs-brand-soft)] px-3.5 py-2.5 font-mono text-xs text-[var(--fs-brand-ink)]">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--fs-brand)]" aria-hidden="true" />
              Đang stream tiến trình Agent #{traces.length + 1}...
            </li>
          )}

          {investigation && (
            <li className="space-y-1.5 rounded-[14px] border border-[var(--fs-safe-border)] bg-[var(--fs-safe-soft)] px-3.5 py-2.5 text-[0.8125rem]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--fs-safe)]" aria-hidden="true" />
                  <span className="font-semibold text-[var(--fs-safe-ink)]">
                    {investigation.campaignTitle}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 font-mono text-[0.8125rem] tabular-nums text-[var(--fs-ink-muted)]">
                  <span className="inline-flex items-center gap-1">
                    <GitBranch className="h-3 w-3 text-[var(--fs-info)]" aria-hidden="true" />
                    {investigation.caseId}
                  </span>
                  <span>{investigation.telemetry.totalMs}ms</span>
                  <span>{formatOpsCostVnd(investigation.telemetry.estimatedCostVnd)}</span>
                </div>
              </div>
              {investigation.telemetry.fallbackUsed && (
                <div className="font-mono text-[0.8125rem] text-[var(--fs-warn-ink)]">
                  {formatOpsFallbackNotice(investigation.traces.length > 0 ? investigation.traces : traces)}
                </div>
              )}
            </li>
          )}
        </ol>
      )}
    </section>
  );
}
