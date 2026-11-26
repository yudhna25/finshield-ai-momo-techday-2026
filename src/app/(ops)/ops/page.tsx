'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  KeyRound,
  Loader2,
  LogOut,
  RefreshCw,
  Shield,
  SlidersHorizontal,
  UserCheck,
} from 'lucide-react';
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
import { watchOpsWorkspace } from './workspace-realtime';

const ALERT_STATUS_ORDER = { NEW: 0, INVESTIGATING: 1, CONTAINED: 2 };

function keepAlertProgress(previous: ScamAlertRecord | undefined, incoming: ScamAlertRecord) {
  if (previous && ALERT_STATUS_ORDER[previous.status] > ALERT_STATUS_ORDER[incoming.status]) {
    return { ...incoming, status: previous.status };
  }
  return incoming;
}

export default function OpsWorkspacePage() {
  const [analystName, setAnalystName] = useState<string | null>(null);
  const [sessionMode, setSessionMode] = useState<'DEMO' | 'VERIFIED' | null>(null);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [passcodeRequired, setPasscodeRequired] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [alerts, setAlerts] = useState<ScamAlertRecord[]>([]);
  const [policies, setPolicies] = useState<PolicyRuleAST[]>([]);
  const [latestEval, setLatestEval] = useState<EvalRunSummary | null>(null);
  const [dbMode, setDbMode] = useState<string>('in-memory');
  const [realtimeConnected, setRealtimeConnected] = useState(false);
  const [loading, setLoading] = useState(false);

  const [selectedAlert, setSelectedAlert] = useState<ScamAlertRecord | null>(null);
  const [traces, setTraces] = useState<AgentTraceStep[]>([]);
  const [investigation, setInvestigation] = useState<OpsInvestigationResult | null>(null);
  const [isInvestigating, setIsInvestigating] = useState(false);
  const [investigateError, setInvestigateError] = useState<string | null>(null);

  const [batchOpen, setBatchOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const investigateAbortRef = useRef<AbortController | null>(null);
  const workspaceWatcherRef = useRef<ReturnType<typeof watchOpsWorkspace> | null>(null);

  useEffect(() => {
    return () => {
      investigateAbortRef.current?.abort();
    };
  }, []);

  const clearWorkspaceSession = useCallback(() => {
    workspaceWatcherRef.current?.close();
    investigateAbortRef.current?.abort();
    setAnalystName(null);
    setSessionMode(null);
    setAlerts([]);
    setPolicies([]);
    setLatestEval(null);
    setSelectedAlert(null);
    setTraces([]);
    setInvestigation(null);
    setInvestigateError(null);
    setIsInvestigating(false);
    setLoading(false);
    setRealtimeConnected(false);
  }, []);

  const loadWorkspaceData = useCallback(async (signal: AbortSignal) => {
    setLoading(true);
    try {
      const [alertsRes, policiesRes] = await Promise.all([
        fetch('/api/ops/alerts', { cache: 'no-store', signal }),
        fetch('/api/ops/policies', { cache: 'no-store', signal }),
      ]);

      if (signal.aborted) return;
      if (alertsRes.status === 401 || policiesRes.status === 401) {
        clearWorkspaceSession();
        return;
      }

      const [aData, pData] = await Promise.all([
        alertsRes.ok ? alertsRes.json() : null,
        policiesRes.ok ? policiesRes.json() : null,
      ]);
      if (signal.aborted) return;

      if (aData) {
        const incomingAlerts: ScamAlertRecord[] = Array.isArray(aData.alerts) ? aData.alerts : [];
        const incomingById = new Map(incomingAlerts.map((alert) => [alert.id, alert]));
        setAlerts((previous) => {
          const previousById = new Map(previous.map((alert) => [alert.id, alert]));
          return incomingAlerts.map((alert) => keepAlertProgress(previousById.get(alert.id), alert));
        });
        setLatestEval(aData.latestEval ?? null);
        setDbMode(aData.dbMode ?? 'in-memory');
        setSelectedAlert((previous) => {
          if (!previous) return incomingAlerts[0] ?? null;
          const refreshed = incomingById.get(previous.id);
          return refreshed ? keepAlertProgress(previous, refreshed) : previous;
        });
      }

      if (pData) {
        setPolicies(Array.isArray(pData.policies) ? pData.policies : []);
      }
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [clearWorkspaceSession]);

  // Hydrate server-verified HttpOnly Ops session on mount (no sessionStorage trust)
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const checkSession = async () => {
      try {
        const sessionRes = await fetch('/api/ops/session', { cache: 'no-store', signal });
        if (!sessionRes.ok) return;
        const sData = await sessionRes.json();
        if (signal.aborted) return;
        setPasscodeRequired(Boolean(sData.passcodeRequired));
        setDbMode(sData.dbMode ?? 'in-memory');
        if (sData.authenticated && sData.session?.analystName) {
          setAnalystName(String(sData.session.analystName));
          setSessionMode(sData.session.mode ?? 'DEMO');
        }
      } catch {
        // A session check can be retried by signing in.
      } finally {
        if (!signal.aborted) setSessionChecked(true);
      }
    };
    void checkSession();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!analystName) return;
    const watcher = watchOpsWorkspace(loadWorkspaceData, setRealtimeConnected);
    workspaceWatcherRef.current = watcher;
    return () => {
      watcher.close();
      workspaceWatcherRef.current = null;
      setRealtimeConnected(false);
    };
  }, [analystName, loadWorkspaceData]);

  const handleCloseBatch = useCallback(() => setBatchOpen(false), []);
  const handleCloseDrawer = useCallback(() => setDrawerOpen(false), []);

  const enterAnalystMode = async (): Promise<boolean> => {
    if (!sessionChecked) return false;
    setAuthBusy(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/ops/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(passcodeRequired ? { passcode: passcodeInput } : {}),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data?.message || 'Không thể khởi tạo phiên Chuyên viên An ninh.');
        return false;
      }
      setAnalystName(data.session?.analystName ?? 'Analyst #01');
      setSessionMode(data.session?.mode ?? 'DEMO');
      setPasscodeInput('');
      return true;
    } catch {
      setAuthError('Lỗi kết nối khi xác thực phiên Chuyên viên.');
      return false;
    } finally {
      setAuthBusy(false);
    }
  };

  const exitAnalystMode = async () => {
    workspaceWatcherRef.current?.close();
    investigateAbortRef.current?.abort();
    await fetch('/api/ops/session', { method: 'DELETE' }).catch(() => undefined);
    clearWorkspaceSession();
  };

  const handleSelectAlert = (alert: ScamAlertRecord) => {
    investigateAbortRef.current?.abort();
    investigateAbortRef.current = null;
    setIsInvestigating(false);
    setSelectedAlert((previous) => keepAlertProgress(previous?.id === alert.id ? previous : undefined, alert));
    setTraces([]);
    setInvestigation(null);
    setInvestigateError(null);
  };

  const handleStartInvestigation = async () => {
    if (!selectedAlert || isInvestigating || !analystName) return;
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
                a.id === selectedAlert.id && a.status === 'NEW'
                  ? { ...a, status: 'INVESTIGATING' }
                  : a,
              ),
            );
            setSelectedAlert((current) =>
              current?.id === selectedAlert.id && current.status === 'NEW'
                ? { ...current, status: 'INVESTIGATING' }
                : current,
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
      const previousById = new Map(prev.map((alert) => [alert.id, alert]));
      return [
        ...incoming.map((alert) => keepAlertProgress(previousById.get(alert.id), alert)),
        ...prev.filter((a) => !incomingIds.has(a.id)),
      ];
    });
    if (incoming[0]) {
      handleSelectAlert(incoming[0]);
    }
  };

  const handlePolicyUpdated = (updated: PolicyRuleAST, containedAlertIds: string[] = []) => {
    setPolicies((prev) => {
      const exists = prev.some((p) => p.id === updated.id);
      return exists ? prev.map((p) => (p.id === updated.id ? updated : p)) : [updated, ...prev];
    });
    if (investigation?.draftPolicy.id === updated.id) {
      setInvestigation((prev) => (prev ? { ...prev, draftPolicy: updated } : prev));
    }
    if (updated.status === 'ACTIVE' && containedAlertIds.length > 0) {
      const containedSet = new Set(containedAlertIds);
      setAlerts((prev) =>
        prev.map((a) => (containedSet.has(a.id) ? { ...a, status: 'CONTAINED' } : a)),
      );
      setSelectedAlert((prev) =>
        prev && containedSet.has(prev.id) ? { ...prev, status: 'CONTAINED' } : prev,
      );
    }
  };

  const activePoliciesCount = policies.filter(
    (p) => p.status === 'ACTIVE' && (!p.expiresAt || new Date(p.expiresAt) > new Date()),
  ).length;

  return (
    <main className="min-h-[calc(100vh-3.75rem)] bg-[#090D16] text-slate-100">
      <div className="mx-auto max-w-7xl space-y-4 px-3 py-5 sm:px-6">
        {/* Analyst Identity Header Banner */}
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
                Vòng lặp khép kín Human-in-the-Loop · Phiên ký số HttpOnly xác thực phía server
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {analystName ? (
              <>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 font-mono text-xs font-semibold text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {analystName} · {sessionMode === 'VERIFIED' ? 'Verified' : 'Demo Signed'}
                </span>
                <button
                  type="button"
                  onClick={() => void exitAnalystMode()}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  Thoát phiên
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={!sessionChecked || authBusy}
                onClick={() => void enterAnalystMode()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-500 disabled:opacity-50"
              >
                {authBusy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                )}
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

            {analystName && (
              <button
                type="button"
                onClick={() => workspaceWatcherRef.current?.refresh()}
                disabled={loading}
                aria-label="Làm mới hàng đợi"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-[#090D16] p-1.5 text-slate-400 hover:text-white disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Verified Ops Session Gate (when not authenticated yet) */}
        {sessionChecked && !analystName ? (
          <section className="mx-auto max-w-xl rounded-2xl border border-slate-800 bg-[#0F172A]/90 p-6 text-center shadow-2xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10">
              <KeyRound className="h-6 w-6 text-emerald-400" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-white">
              Xác thực Phiên Chuyên viên An ninh (/ops)
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              Toàn bộ thao tác đọc hàng đợi cảnh báo, tải lô CSV, chạy 3 AI Agents và duyệt/thu hồi luật đều yêu cầu{' '}
              <code className="font-mono text-cyan-300">HttpOnly HMAC Cookie</code> do server cấp phát &amp; kiểm chứng.
            </p>

            {passcodeRequired && (
              <div className="mt-4 text-left">
                <label
                  htmlFor="ops-demo-passcode"
                  className="block text-xs font-medium text-slate-300"
                >
                  Mã truy cập Chuyên viên (OPS_DEMO_PASSCODE)
                </label>
                <input
                  id="ops-demo-passcode"
                  type="password"
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder="Nhập mã xác thực..."
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#090D16] px-3 py-2 font-mono text-xs text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>
            )}

            {authError && (
              <div className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                {authError}
              </div>
            )}

            <button
              type="button"
              disabled={authBusy}
              onClick={() => void enterAnalystMode()}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-emerald-950/50 transition hover:bg-emerald-500 disabled:opacity-50"
            >
              {authBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <UserCheck className="h-4 w-4" aria-hidden="true" />
              )}
              Vào chế độ Chuyên viên An ninh (Analyst #01) — Cấp phiên Server
            </button>
          </section>
        ) : (
          <>
            {/* Header Metrics Strip (Honest Eval Provenance — P2 #7) */}
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-slate-400">
                <span>
                  Nguồn chỉ số Benchmark:{' '}
                  <strong className="font-mono text-slate-200">
                    {latestEval ? latestEval.runName : 'Chưa có lượt chạy Eval'}
                  </strong>
                </span>
                {latestEval?.runName.toLowerCase().includes('pre-run') && (
                  <span className="rounded border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] text-amber-300">
                    SEED PRE-RUN (Chưa phải số đo cuối)
                  </span>
                )}
              </div>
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
                    {latestEval ? `${Math.round(latestEval.recallCritical * 100)}%` : '—'}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800/90 bg-[#0F172A]/75 px-3.5 py-2.5">
                  <div className="text-[11px] text-slate-400">Tỷ lệ chặn nhầm (FPR)</div>
                  <div className="mt-1 font-mono text-lg font-bold text-emerald-300">
                    {latestEval ? `${(latestEval.fprLegit * 100).toFixed(1)}%` : '—'}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800/90 bg-[#0F172A]/75 px-3.5 py-2.5">
                  <div className="text-[11px] text-slate-400">Độ trễ tầng nhanh (p95)</div>
                  <div className="mt-1 font-mono text-lg font-bold text-amber-300">
                    {latestEval ? `${latestEval.p95FastMs}ms` : '—'}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800/90 bg-[#0F172A]/75 px-3.5 py-2.5">
                  <div className="text-[11px] text-slate-400">Chi phí TB / lượt AI</div>
                  <div className="mt-1 font-mono text-lg font-bold text-slate-100">
                    {latestEval ? `~${latestEval.avgCostVnd}đ` : '—'}
                  </div>
                </div>
              </div>
            </div>

            {/* Balanced 3-Column Investigation Workspace */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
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

              <div className="lg:col-span-3">
                <PolicyApprovalPanel
                  draftPolicy={investigation?.draftPolicy ?? null}
                  analystName={analystName}
                  onRequireAnalyst={() => void enterAnalystMode()}
                  onPolicyApproved={handlePolicyUpdated}
                />
              </div>
            </div>
          </>
        )}
      </div>

      <BatchUploadModal
        open={batchOpen}
        onClose={handleCloseBatch}
        onImported={handleMergeNewAlerts}
      />

      <ActivePoliciesDrawer
        open={drawerOpen}
        policies={policies}
        latestEval={latestEval}
        analystName={analystName}
        onClose={handleCloseDrawer}
        onRevoked={handlePolicyUpdated}
      />
    </main>
  );
}
