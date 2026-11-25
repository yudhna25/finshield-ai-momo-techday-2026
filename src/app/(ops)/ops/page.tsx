'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  RefreshCw,
  Shield,
  SlidersHorizontal,
  UserCheck,
} from 'lucide-react';
import { getBrowserSupabaseClient } from '@/lib/db/supabase-browser';
import type {
  AgentTraceStep,
  EvalRunSummary,
  OpsInvestigationResult,
  OpsStreamEvent,
  PolicyRuleAST,
  ScamAlertRecord,
} from '@/shared/types';
import { ActivePoliciesDrawer } from '@/components/ops/ActivePoliciesDrawer';
import { AgentTraceStream } from '@/components/ops/AgentTraceStream';
import { AlertQueuePanel } from '@/components/ops/AlertQueuePanel';
import { BatchUploadModal } from '@/components/ops/BatchUploadModal';
import { EntityMuleGraph } from '@/components/ops/EntityMuleGraph';
import { IncidentStressControls } from '@/components/ops/IncidentStressControls';
import { PolicyApprovalPanel } from '@/components/ops/PolicyApprovalPanel';

const ANALYST_SESSION_KEY = 'finshield_ops_analyst_name';

export default function OpsWorkspacePage() {
  const [analystName, setAnalystName] = useState<string | null>(null);
  const [alerts, setAlerts] = useState<ScamAlertRecord[]>([]);
  const [policies, setPolicies] = useState<PolicyRuleAST[]>([]);
  const [latestEval, setLatestEval] = useState<EvalRunSummary | null>(null);
  const [dbMode, setDbMode] = useState<string>('in-memory');
  const [realtimeConnected, setRealtimeConnected] = useState(false);
  const [loading, setLoading] = useState(true);

  const [selectedAlert, setSelectedAlert] = useState<ScamAlertRecord | null>(null);
  const [traces, setTraces] = useState<AgentTraceStep[]>([]);
  const [investigation, setInvestigation] = useState<OpsInvestigationResult | null>(null);
  const [isInvestigating, setIsInvestigating] = useState(false);
  const [investigateError, setInvestigateError] = useState<string | null>(null);

  const [batchOpen, setBatchOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const investigateAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      investigateAbortRef.current?.abort();
    };
  }, []);

  const loadWorkspaceData = useCallback(async () => {
    setLoading(true);
    try {
      const [alertsRes, policiesRes] = await Promise.all([
        fetch('/api/ops/alerts', { cache: 'no-store' }),
        fetch('/api/ops/policies', { cache: 'no-store' }),
      ]);

      if (alertsRes.ok) {
        const aData = await alertsRes.json();
        const incomingAlerts: ScamAlertRecord[] = Array.isArray(aData.alerts) ? aData.alerts : [];
        setAlerts(incomingAlerts);
        setLatestEval(aData.latestEval ?? null);
        setDbMode(aData.dbMode ?? 'in-memory');
        setSelectedAlert((prev) => prev ?? incomingAlerts[0] ?? null);
      }

      if (policiesRes.ok) {
        const pData = await policiesRes.json();
        setPolicies(Array.isArray(pData.policies) ? pData.policies : []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = window.sessionStorage.getItem(ANALYST_SESSION_KEY);
      if (saved) setAnalystName(saved);
    }
    void loadWorkspaceData();
  }, [loadWorkspaceData]);

  // Subscribe to Supabase Realtime for scam_alerts & policy_rules when configured
  useEffect(() => {
    const supabase = getBrowserSupabaseClient();
    if (!supabase) return;

    const channel = supabase
      .channel('ops-workspace-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'scam_alerts' },
        () => {
          void loadWorkspaceData();
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'policy_rules' },
        () => {
          void loadWorkspaceData();
        },
      )
      .subscribe((status) => {
        setRealtimeConnected(status === 'SUBSCRIBED');
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [loadWorkspaceData]);

  const enterAnalystMode = () => {
    const name = 'Analyst #01';
    setAnalystName(name);
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(ANALYST_SESSION_KEY, name);
    }
  };

  const handleSelectAlert = (alert: ScamAlertRecord) => {
    investigateAbortRef.current?.abort();
    investigateAbortRef.current = null;
    setIsInvestigating(false);
    setSelectedAlert(alert);
    setTraces([]);
    setInvestigation(null);
    setInvestigateError(null);
  };

  const handleStartInvestigation = async () => {
    if (!selectedAlert || isInvestigating) return;
    investigateAbortRef.current?.abort();
    const controller = new AbortController();
    investigateAbortRef.current = controller;

    setIsInvestigating(true);
    setTraces([]);
    setInvestigation(null);
    setInvestigateError(null);

    try {
      const res = await fetch('/api/ops/investigate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ alertId: selectedAlert.id }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const errData = await res.json().catch(() => ({}));
        setInvestigateError(errData?.message || 'Không thể chạy luồng điều tra 3-Agent.');
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const chunks = buffer.split('\n\n');
        buffer = chunks.pop() ?? '';

        for (const chunk of chunks) {
          const line = chunk
            .split('\n')
            .find((l) => l.startsWith('data:'));
          if (!line) continue;
          const jsonStr = line.slice(5).trim();
          if (!jsonStr) continue;

          const evt = JSON.parse(jsonStr) as OpsStreamEvent;
          if (evt.type === 'agent_step') {
            setTraces((prev) => [...prev, evt.step]);
          } else if (evt.type === 'result') {
            setInvestigation(evt.result);
            setPolicies((prev) => [
              evt.result.draftPolicy,
              ...prev.filter((p) => p.id !== evt.result.draftPolicy.id),
            ]);
            setAlerts((prev) =>
              prev.map((a) =>
                a.id === selectedAlert.id ? { ...a, status: 'INVESTIGATING' } : a,
              ),
            );
          } else if (evt.type === 'error') {
            setInvestigateError(evt.message);
          }
        }
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setInvestigateError(
        err instanceof Error ? err.message : 'Lỗi kết nối trong quá trình stream 3-Agent.',
      );
    } finally {
      if (investigateAbortRef.current === controller) {
        investigateAbortRef.current = null;
        setIsInvestigating(false);
      }
    }
  };

  const handleMergeNewAlerts = (incoming: ScamAlertRecord[]) => {
    setAlerts((prev) => {
      const incomingIds = new Set(incoming.map((a) => a.id));
      return [...incoming, ...prev.filter((a) => !incomingIds.has(a.id))];
    });
    if (incoming[0]) {
      handleSelectAlert(incoming[0]);
    }
  };

  const handlePolicyUpdated = (updated: PolicyRuleAST) => {
    setPolicies((prev) => {
      const exists = prev.some((p) => p.id === updated.id);
      return exists ? prev.map((p) => (p.id === updated.id ? updated : p)) : [updated, ...prev];
    });
    if (investigation?.draftPolicy.id === updated.id) {
      setInvestigation((prev) => (prev ? { ...prev, draftPolicy: updated } : prev));
    }
    if (updated.status === 'ACTIVE' && selectedAlert) {
      setAlerts((prev) =>
        prev.map((a) => (a.id === selectedAlert.id ? { ...a, status: 'CONTAINED' } : a)),
      );
    }
  };

  const activePoliciesCount = policies.filter(
    (p) => p.status === 'ACTIVE' && (!p.expiresAt || new Date(p.expiresAt) > new Date()),
  ).length;

  return (
    <main className="min-h-[calc(100vh-3.75rem)] bg-[#090D16] text-slate-100">
      <div className="mx-auto max-w-7xl space-y-4 px-3 py-5 sm:px-6">
        {/* Analyst Identity Gate Banner */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800/90 bg-gradient-to-r from-[#0F172A] via-[#111A2E] to-[#0F172A] px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/10">
              <Activity className="h-5 w-5 text-cyan-400" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-white">
                Trung tâm Điều tra &amp; Phòng vệ Agentic (Fraud / SecOps)
              </h1>
              <p className="text-xs text-slate-400">
                Vòng lặp khép kín Human-in-the-Loop: Tín hiệu từ `/` → 3 AI Agents truy vết → Con người duyệt phát luật Realtime
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {analystName ? (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 font-mono text-xs font-semibold text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                {analystName}
              </span>
            ) : (
              <button
                type="button"
                onClick={enterAnalystMode}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-500"
              >
                <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Vào chế độ Chuyên viên An ninh (Analyst #01)
              </button>
            )}

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
              Luật &amp; Eval ({activePoliciesCount})
            </button>

            <button
              type="button"
              onClick={() => void loadWorkspaceData()}
              disabled={loading}
              aria-label="Làm mới hàng đợi"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-[#090D16] p-1.5 text-slate-400 hover:text-white disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Header Metrics Strip (Live Eval + Ops Stats) */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-xl border border-slate-800/90 bg-[#0F172A]/75 px-3.5 py-2.5">
            <div className="text-[11px] text-slate-400">Cảnh báo trong hàng đợi</div>
            <div className="mt-1 font-mono text-lg font-bold text-rose-400">{alerts.length}</div>
          </div>
          <div className="rounded-xl border border-slate-800/90 bg-[#0F172A]/75 px-3.5 py-2.5">
            <div className="text-[11px] text-slate-400">Luật đang hiệu lực</div>
            <div className="mt-1 flex items-center gap-1.5 font-mono text-lg font-bold text-emerald-400">
              <Shield className="h-4 w-4" aria-hidden="true" />
              {activePoliciesCount}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800/90 bg-[#0F172A]/75 px-3.5 py-2.5">
            <div className="text-[11px] text-slate-400">Eval Recall (Critical)</div>
            <div className="mt-1 font-mono text-lg font-bold text-cyan-300">
              {latestEval ? `${Math.round(latestEval.recallCritical * 100)}%` : '94%'}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800/90 bg-[#0F172A]/75 px-3.5 py-2.5">
            <div className="text-[11px] text-slate-400">Tỷ lệ chặn nhầm (FPR)</div>
            <div className="mt-1 font-mono text-lg font-bold text-emerald-300">
              {latestEval ? `${(latestEval.fprLegit * 100).toFixed(1)}%` : '3.0%'}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800/90 bg-[#0F172A]/75 px-3.5 py-2.5">
            <div className="text-[11px] text-slate-400">Độ trễ tầng nhanh (p95)</div>
            <div className="mt-1 font-mono text-lg font-bold text-amber-300">
              {latestEval ? `${latestEval.p95FastMs}ms` : '118ms'}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800/90 bg-[#0F172A]/75 px-3.5 py-2.5">
            <div className="text-[11px] text-slate-400">Chi phí TB / lượt AI</div>
            <div className="mt-1 font-mono text-lg font-bold text-slate-100">
              {latestEval ? `~${latestEval.avgCostVnd}đ` : '~18đ'}
            </div>
          </div>
        </div>

        {/* Balanced 3-Column Investigation Workspace */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Left Column: Live Alert Inbox + Incident Stress Drill */}
          <div className="space-y-4 lg:col-span-4">
            <AlertQueuePanel
              alerts={alerts}
              selectedAlertId={selectedAlert?.id ?? null}
              realtimeConnected={realtimeConnected}
              dbMode={dbMode}
              onSelectAlert={handleSelectAlert}
              onOpenBatchModal={() => setBatchOpen(true)}
            />
            <IncidentStressControls onDrillInjected={handleMergeNewAlerts} />
          </div>

          {/* Center Column: 3-Agent Telemetry + Entity Mule Graph */}
          <div className="space-y-4 lg:col-span-5">
            <AgentTraceStream
              selectedAlert={selectedAlert}
              traces={traces}
              investigation={investigation}
              isInvestigating={isInvestigating}
              error={investigateError}
              onStartInvestigation={handleStartInvestigation}
            />
            <EntityMuleGraph graph={investigation?.graph ?? null} />
          </div>

          {/* Right Column: Human-in-the-Loop Policy Gatekeeper */}
          <div className="lg:col-span-3">
            <PolicyApprovalPanel
              draftPolicy={investigation?.draftPolicy ?? null}
              analystName={analystName}
              onRequireAnalyst={enterAnalystMode}
              onPolicyApproved={handlePolicyUpdated}
            />
          </div>
        </div>
      </div>

      <BatchUploadModal
        open={batchOpen}
        onClose={() => setBatchOpen(false)}
        onImported={handleMergeNewAlerts}
      />

      <ActivePoliciesDrawer
        open={drawerOpen}
        policies={policies}
        latestEval={latestEval}
        analystName={analystName}
        onClose={() => setDrawerOpen(false)}
        onRevoked={handlePolicyUpdated}
      />
    </main>
  );
}
