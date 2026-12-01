'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Activity,
  CheckCircle2,
  KeyRound,
  Loader2,
  LogOut,
  RefreshCw,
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
import {
  formatStopRateCard,
  parseStopRateResponse,
  type StopRateMetrics,
} from '@/components/ops/stop-rate';
import { watchOpsWorkspace } from '@/app/(ops)/ops/workspace-realtime';
import { fetchOpsSessionState, resolveOpsViewState } from '@/app/(ops)/ops/ops-session-view';
import { SPECIALIST_TABS } from '@/components/shared/nav-config';
import { CasePicker, GraphGuide } from '@/components/ops/CasePicker';
import { MetricsTable } from '@/components/ops/MetricsTable';
import { useFinShieldTheme } from '@/components/shared/ThemeProvider';

const ALERT_STATUS_ORDER = { NEW: 0, INVESTIGATING: 1, CONTAINED: 2 };

function keepAlertProgress(previous: ScamAlertRecord | undefined, incoming: ScamAlertRecord) {
  if (previous && ALERT_STATUS_ORDER[previous.status] > ALERT_STATUS_ORDER[incoming.status]) {
    return { ...incoming, status: previous.status };
  }
  return incoming;
}

export function OpsWorkspace({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const section = pathname?.split('/')[2] ?? 'review';
  const title = SPECIALIST_TABS.find((tab) => tab.href === pathname)?.label ?? 'Chuyên viên';
  const { setLivePolicyCount, markTourStep } = useFinShieldTheme();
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
  const [stopRate, setStopRate] = useState<StopRateMetrics | null>(null);
  const [dbMode, setDbMode] = useState<string>('in-memory');
  const [realtimeConnected, setRealtimeConnected] = useState(false);
  const [loading, setLoading] = useState(false);

  const [selectedAlert, setSelectedAlert] = useState<ScamAlertRecord | null>(null);
  const [traces, setTraces] = useState<AgentTraceStep[]>([]);
  const [investigation, setInvestigation] = useState<OpsInvestigationResult | null>(null);
  const [isInvestigating, setIsInvestigating] = useState(false);
  const [investigateError, setInvestigateError] = useState<string | null>(null);

  const [communityCounts, setCommunityCounts] = useState<{ pending: number; flagged: number; visible: number } | null>(null);

  const [batchOpen, setBatchOpen] = useState(false);
  const [desktop, setDesktop] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const investigateAbortRef = useRef<AbortController | null>(null);
  const workspaceWatcherRef = useRef<ReturnType<typeof watchOpsWorkspace> | null>(null);

  useEffect(() => {
    const media = window.matchMedia('(min-width: 1024px)');
    const update = () => { setDesktop(media.matches); if (!media.matches) setBatchOpen(false); };
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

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
    setStopRate(null);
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
      const [alertsRes, policiesRes, stopRateRes] = await Promise.all([
        fetch('/api/ops/alerts', { cache: 'no-store', signal }),
        fetch('/api/ops/policies', { cache: 'no-store', signal }),
        fetch('/api/ops/stop-rate', { cache: 'no-store', signal }).catch(() => null),
      ]);

      if (signal.aborted) return;
      if (alertsRes.status === 401 || policiesRes.status === 401) {
        clearWorkspaceSession();
        return;
      }

      const [aData, pData, srData] = await Promise.all([
        alertsRes.ok ? alertsRes.json() : null,
        policiesRes.ok ? policiesRes.json() : null,
        stopRateRes?.ok ? stopRateRes.json().catch(() => null) : null,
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

      setStopRate(parseStopRateResponse(srData));
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [clearWorkspaceSession]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const checkSession = async () => {
      try {
        const sData = await fetchOpsSessionState(fetch, signal);
        if (signal.aborted) return;
        setPasscodeRequired(sData.passcodeRequired);
        setDbMode(sData.dbMode);
        if (sData.authenticated && sData.analystName) {
          setAnalystName(sData.analystName);
          setSessionMode(sData.sessionMode ?? 'DEMO');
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

  // Số liệu cộng đồng cho bảng Thống kê; tải mỗi lần mở tab.
  useEffect(() => {
    if (!analystName || section !== 'thong-ke') return;
    const controller = new AbortController();
    fetch('/api/ops/community', { cache: 'no-store', signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { posts?: { status: string; flagCount?: number }[] } | null) => {
        if (!data?.posts) return;
        setCommunityCounts({
          pending: data.posts.filter((p) => p.status === 'PENDING_REVIEW').length,
          flagged: data.posts.filter((p) => (p.flagCount ?? 0) > 0).length,
          visible: data.posts.filter((p) => p.status === 'UNVERIFIED' || p.status === 'VERIFIED').length,
        });
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [analystName, section]);

  const activePoliciesCount = useMemo(
    () =>
      policies.filter(
        (p) => p.status === 'ACTIVE' && (!p.expiresAt || new Date(p.expiresAt) > new Date()),
      ).length,
    [policies],
  );

  useEffect(() => {
    if (policies.length > 0) {
      setLivePolicyCount(activePoliciesCount);
    }
  }, [policies.length, activePoliciesCount, setLivePolicyCount]);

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
            setTraces((prev) => {
              const existingIdx = prev.findIndex((item) => item.agentName === evt.step.agentName);
              if (existingIdx >= 0) {
                const updated = [...prev];
                updated[existingIdx] = evt.step;
                return updated;
              }
              return [...prev, evt.step];
            });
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
    if (updated.status === 'ACTIVE') {
      markTourStep('ops_investigate_approve');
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

  const criticalCount = alerts.filter((a) => a.riskLevel === 'CRITICAL').length;
  const stopRateCard = useMemo(() => formatStopRateCard(stopRate), [stopRate]);
  const viewState = resolveOpsViewState(sessionChecked, analystName);

  return (
    <main className="min-h-[calc(100dvh-62px)] bg-[var(--fs-canvas)] text-[var(--fs-ink-strong)] max-lg:[&_button]:min-h-12 max-lg:[&_input]:min-h-12 max-lg:[&_p]:text-base">
      <div className="mx-auto max-w-[1440px] space-y-4 px-3 py-5 sm:px-6">
        {/* Precision Analyst Identity Header */}
        <header className="zen-card flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--fs-brand-soft)] text-[var(--fs-brand)]">
              <Activity className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="fs-heading text-[19px] text-[var(--fs-ink-strong)]">
                {title}
              </h1>
              <p className="text-xs text-[var(--fs-ink-muted)]">
                AI đề xuất, chuyên viên duyệt · Phiên đăng nhập do máy chủ xác thực
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {analystName ? (
              <>
                <span className="inline-flex h-8 items-center gap-1.5 rounded-[var(--fs-radius-control)] border border-[var(--fs-safe-border)] bg-[var(--fs-safe-soft)] px-3 font-mono text-[0.8125rem] font-semibold text-[var(--fs-safe-ink)]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--fs-safe)]" aria-hidden="true" />
                  {analystName} · {sessionMode === 'VERIFIED' ? 'Verified' : 'Demo Signed'}
                </span>
                <button
                  type="button"
                  onClick={() => void exitAnalystMode()}
                  className="pressable zen-focus inline-flex h-8 items-center gap-1.5 rounded-[var(--fs-radius-control)] border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] px-3 text-xs font-medium text-[var(--fs-ink-muted)] hover:border-[var(--fs-border-subtle)] hover:text-[var(--fs-ink-strong)]"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  Thoát phiên
                </button>
              </>
            ) : null /* Chưa đăng nhập: chỉ một nút chính, nút gửi trong cổng xác thực bên dưới. */}

            {viewState === 'workspace' && section === 'thong-ke' && (
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="pressable zen-focus inline-flex h-8 items-center gap-1.5 rounded-[var(--fs-radius-control)] border border-[var(--fs-border-subtle)] bg-[var(--fs-surface-subtle)] px-3 text-xs font-medium text-[var(--fs-ink-strong)] hover:bg-[var(--fs-neutral-soft-hover)]"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--fs-info)]" aria-hidden="true" />
                Luật &amp; Eval ({activePoliciesCount})
              </button>
            )}

            {viewState === 'workspace' && section !== 'review' && (
              <button
                type="button"
                onClick={() => workspaceWatcherRef.current?.refresh()}
                disabled={loading}
                aria-label="Làm mới hàng đợi"
                className="pressable zen-focus flex h-8 w-8 items-center justify-center rounded-[var(--fs-radius-control)] border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] text-[var(--fs-ink-muted)] hover:text-[var(--fs-ink-strong)] disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              </button>
            )}
          </div>
        </header>

        {/* Verified Ops Session Gate — hiện trạng thái chờ khi đang kiểm tra phiên để không lóe dashboard (I5) */}
        {viewState === 'checking' ? (
          <section
            role="status"
            aria-live="polite"
            className="zen-card flex min-h-[260px] flex-col items-center justify-center gap-3 p-8 text-center"
          >
            <Loader2 className="h-6 w-6 animate-spin text-[var(--fs-brand)]" aria-hidden="true" />
            <p className="fs-heading text-[18px] text-[var(--fs-ink-strong)]">
              Đang kiểm tra phiên chuyên viên…
            </p>
            <p className="max-w-[44ch] text-base leading-relaxed text-[var(--fs-ink-muted)]">
              Chế độ Chuyên viên chỉ mở sau khi máy chủ xác nhận phiên hợp lệ hoặc bạn nhập mã truy cập.
            </p>
          </section>
        ) : viewState === 'gate' ? (
          <section className="grid items-center gap-10 py-10 lg:grid-cols-[1.1fr_1fr] lg:py-16">
            <div>
              <h2 className="fs-display text-[clamp(36px,4.6vw,68px)] text-[var(--fs-ink-strong)]">Phòng điều tra Fraud Ops.</h2>
              <p className="mt-5 max-w-[52ch] text-[1.0625rem] leading-relaxed text-[var(--fs-ink-muted)]">
                Hàng đợi cảnh báo, 3 trợ lý AI điều tra và quyền duyệt luật. Chỉ dành cho chuyên viên có mã truy cập.
              </p>
              <ul className="mt-6 space-y-3 text-[0.9375rem] text-[var(--fs-ink-base)]">
                {[
                  'Phiên đăng nhập lưu trong cookie bảo mật, máy chủ kiểm tra mỗi lần dùng.',
                  'AI chỉ soạn bản nháp luật; con người là người duy nhất được ký duyệt.',
                  'Mọi thao tác đọc hàng đợi, tải lô CSV, chạy agent đều ghi nhật ký kiểm toán.',
                ].map((line, k) => (
                  <li key={k} className="grid grid-cols-[18px_1fr] gap-3">
                    <span className="mt-[9px] h-2.5 w-2.5 rounded-[2px] bg-[var(--fs-uv)]" aria-hidden="true" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="zen-card p-7">
              <p className="flex items-center gap-2.5 text-[16px] font-bold text-[var(--fs-ink-strong)]">
                <KeyRound className="h-5 w-5 text-[var(--fs-brand-ink)]" aria-hidden="true" />
                Xác thực phiên chuyên viên
              </p>

            {passcodeRequired && (
              <div className="mt-4 text-left">
                <label
                  htmlFor="ops-demo-passcode"
                  className="block text-xs font-medium text-[var(--fs-ink-muted)]"
                >
                  Mã truy cập trong Hướng dẫn sử dụng
                </label>
                <input
                  id="ops-demo-passcode"
                  type="password"
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder="Nhập mã xác thực..."
                  className="mt-1.5 h-10 w-full rounded-[var(--fs-radius-input)] border border-[var(--fs-border-subtle)] bg-[var(--fs-surface-subtle)] px-3.5 font-mono text-xs text-[var(--fs-ink-strong)] outline-none focus:border-[var(--fs-border-active)] focus:bg-[var(--fs-surface)]"
                />
              </div>
            )}

            {authError && (
              <div className="mt-3 rounded-xl border border-[var(--fs-danger-border)] bg-[var(--fs-danger-soft)] px-3 py-2 text-xs text-[var(--fs-danger-ink)]">
                {authError}
              </div>
            )}

            <button
              type="button"
              disabled={authBusy}
              onClick={() => void enterAnalystMode()}
              className="pressable zen-focus mt-5 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[var(--fs-radius-control)] bg-[var(--fs-brand)] px-5 text-[16px] font-bold text-[var(--fs-on-brand)] hover:bg-[var(--fs-brand-hover)] disabled:opacity-50"
            >
              {authBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <UserCheck className="h-4 w-4" aria-hidden="true" />
              )}
              Vào phiên chuyên viên (Analyst #01)
            </button>
            <p className="mt-3 text-[13px] text-[var(--fs-ink-muted)]">Phiên do server cấp và kiểm chứng; không lưu mã trên máy.</p>
            </div>
          </section>
        ) : (
          <>
            {children}
            {section === 'thong-ke' && (
              <div className="space-y-2">
                {latestEval?.runName.toLowerCase().includes('pre-run') && (
                  <p className="rounded-md border border-[var(--fs-warn-border)] bg-[var(--fs-warn-soft)] px-3 py-2 text-[0.875rem] text-[var(--fs-warn-ink)]">
                    Số liệu chất lượng AI đang lấy từ lượt chạy thử (SEED PRE-RUN), chưa phải số đo cuối.
                  </p>
                )}
                <MetricsTable
                  alertCount={alerts.length}
                  criticalCount={criticalCount}
                  activePolicies={activePoliciesCount}
                  stopRate={stopRateCard}
                  latestEval={latestEval}
                  community={communityCounts}
                  onOpenEval={() => setDrawerOpen(true)}
                />
              </div>
            )}

            {section === 'canh-bao' && (
              <div className="mx-auto max-w-4xl space-y-4">
                <AlertQueuePanel
                  alerts={alerts}
                  selectedAlertId={selectedAlert?.id ?? null}
                  realtimeConnected={realtimeConnected}
                  dbMode={dbMode}
                  onSelectAlert={handleSelectAlert}
                  onOpenBatchModal={() => setBatchOpen(true)}
                />
                <IncidentStressControls onDrillInjected={handleMergeNewAlerts} />
                {selectedAlert && <Link href="/ops/dieu-tra" className="zen-focus inline-flex min-h-12 items-center rounded-[var(--fs-radius-control)] border border-[var(--fs-border-strong)] px-4">Điều tra cảnh báo đã chọn →</Link>}
              </div>
            )}

            {section === 'dieu-tra' && (
              <div className="space-y-4">
                <CasePicker alerts={alerts} selected={selectedAlert} onSelect={handleSelectAlert} />
                <AgentTraceStream
                  selectedAlert={selectedAlert}
                  traces={traces}
                  investigation={investigation}
                  isInvestigating={isInvestigating}
                  error={investigateError}
                  onStartInvestigation={handleStartInvestigation}
                />
                {desktop ? <EntityMuleGraph graph={investigation?.graph ?? null} /> : <p className="zen-card p-5 text-[var(--fs-ink-muted)]">Bản đồ liên kết · Mở trên máy tính để xem</p>}
                <GraphGuide />
                <Link href="/ops/luat" className="zen-focus pressable inline-flex min-h-12 items-center rounded-[var(--fs-radius-control)] border-2 border-[var(--fs-border-strong)] px-4 font-semibold hover:bg-[var(--fs-ink-strong)] hover:text-[var(--fs-canvas)]">Xem và duyệt luật →</Link>
              </div>
            )}

            {section === 'luat' && (
              <div className="grid items-start gap-4 xl:grid-cols-2">
                <PolicyApprovalPanel
                  draftPolicy={investigation?.draftPolicy ?? policies.find((policy) => policy.status === 'DRAFT_BY_AI') ?? null}
                  analystName={analystName}
                  onRequireAnalyst={() => void enterAnalystMode()}
                  onPolicyApproved={handlePolicyUpdated}
                />
                <ActivePoliciesDrawer inline open policies={policies} latestEval={null} analystName={analystName} onClose={handleCloseDrawer} onRevoked={handlePolicyUpdated} />
              </div>
            )}
          </>
        )}
      </div>

      {desktop && <BatchUploadModal
        open={batchOpen}
        onClose={handleCloseBatch}
        onImported={handleMergeNewAlerts}
      />}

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
