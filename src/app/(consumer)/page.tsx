'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { BookOpen, CheckCircle2, RotateCcw, ShieldCheck } from 'lucide-react';
import type { PreparedImage } from '@/components/consumer/ImageCompressor';
import { UniversalShieldBox } from '@/components/consumer/UniversalShieldBox';
import { QuickSampleStrip } from '@/components/consumer/QuickSampleStrip';
import { ShieldPulseHero } from '@/components/consumer/ShieldPulseHero';
import { loadSampleImage } from '@/components/consumer/sample-image';
import { useShieldAnalysis } from '@/components/consumer/useShieldAnalysis';
import {
  EMPTY_FORM,
  buildAnalyzeRequest,
  getOrCreateClientSessionId,
  presetToForm,
  type ShieldFormValues,
} from '@/components/consumer/build-request';
import { AnalysisStreamCard } from '@/components/shield/AnalysisStreamCard';
import { VerdictHeroCard } from '@/components/shield/VerdictHeroCard';
import { ReceiptForensicsOverlay } from '@/components/shield/ReceiptForensicsOverlay';
import {
  CognitiveCoolingOffModal,
  CoolingOffStatus,
  type CoolingOffOutcome,
} from '@/components/shield/CognitiveCoolingOffModal';
import { shouldOfferCoolingOff } from '@/components/shield/cooling-off';
import { ActiveSafetyLockBanner, SafetyLockCard, useSafetyLock } from '@/components/shield/SafetyLockCard';
import { shouldOfferSafetyLock } from '@/components/shield/safety-lock';
import { reportShieldDecision, type ConsumerDecision } from '@/components/shield/shield-decision';
import { RECEIPT_CHECK_PRIMARY_ACTION_VI, isReceiptCheckVerdict } from '@/components/shield/verdict-display';
import { describeMatchedPolicies } from '@/components/shield/policy-names';
import { useActivePolicies } from '@/components/shield/useActivePolicies';
import { ShieldStatusChip } from '@/components/consumer/ShieldStatusChip';
import { RealtimePolicyBanner } from '@/components/consumer/RealtimePolicyBanner';
import { GuardianCoSign } from '@/components/shield/GuardianCoSignDrawer';
import { ReportToOpsButton } from '@/components/shield/ReportToOpsButton';
import { useFinShieldTheme } from '@/components/shared/ThemeProvider';
import { RISK_AUTO_SIGNAL_THRESHOLD } from '@/shared/constants';
import type { DemoPreset } from '@/shared/types';

export default function ConsumerShieldPage() {
  const [form, setForm] = useState<ShieldFormValues>(EMPTY_FORM);
  const [formKey, setFormKey] = useState(0);
  const [inspectedImage, setInspectedImage] = useState<PreparedImage | null>(null);
  const analysis = useShieldAnalysis();
  const safetyLock = useSafetyLock();
  const { markTourStep } = useFinShieldTheme();
  const resultRef = useRef<HTMLDivElement>(null);
  const isRunning = analysis.status === 'running';
  const streamStatus = analysis.status === 'idle' ? null : analysis.status;
  const verdict = analysis.verdict;
  const isActiveStage = Boolean(streamStatus || verdict);

  useEffect(() => {
    if (verdict) {
      markTourStep('scan_consumer');
    }
  }, [verdict, markTourStep]);

  useEffect(() => {
    if (analysis.status === 'running' || analysis.status === 'done') {
      // On mobile where columns stack, smoothly bring results into view.
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, [analysis.status]);

  const submit = () => {
    setInspectedImage(form.image);
    void analysis.analyze(buildAnalyzeRequest(form, getOrCreateClientSessionId()));
  };

  const setImage = useCallback(
    (image: PreparedImage | null) => setForm((current) => ({ ...current, image })),
    [],
  );

  const startOver = () => {
    presetRun.current += 1;
    setLoadingPreset(false);
    analysis.reset();
    setInspectedImage(null);
    setForm(EMPTY_FORM);
    setFormKey((k) => k + 1);
  };

  const continueSafely = () => {
    startOver();
    requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'smooth' })));
  };

  // Phanh nhận thức 15s (ADR-007 §3): không tự mở khi verdict về; chỉ bật khi người dùng bấm "Tiếp tục chuyển".
  const requestChannel = analysis.lastRequest?.channel;
  const isPresetRun = Boolean(analysis.lastRequest?.presetId);
  const isReceiptCheck = Boolean(verdict && isReceiptCheckVerdict(verdict, requestChannel));
  const [receiptConfirmed, setReceiptConfirmed] = useState(false);
  const [coolingOff, setCoolingOff] = useState<{ verdictId: string; open: boolean; outcome?: CoolingOffOutcome } | null>(
    null,
  );
  useEffect(() => {
    setReceiptConfirmed(false);
    if (!verdict || !shouldOfferCoolingOff(verdict, requestChannel)) {
      setCoolingOff(null);
      return;
    }
    setCoolingOff({ verdictId: verdict.verdictId, open: false });
  }, [verdict, requestChannel]);

  const policies = useActivePolicies();
  const refreshPolicies = policies.refresh;
  const policyRules = policies.rules;
  const policiesReady = policies.status === 'ready';
  const refreshedFor = useRef<string | null>(null);
  useEffect(() => {
    if (!verdict || !policiesReady || refreshedFor.current === verdict.verdictId) return;
    const unknown = describeMatchedPolicies(verdict.matchedPolicyIds, policyRules).some((p) => !p.known);
    if (unknown) {
      refreshedFor.current = verdict.verdictId;
      void refreshPolicies();
    }
  }, [verdict, policyRules, policiesReady, refreshPolicies]);

  const reportedDecisionsRef = useRef<Set<string>>(new Set());
  const recordConsumerDecision = useCallback(
    (decision: ConsumerDecision) => {
      if (!verdict || verdict.riskLevel === 'SAFE') return;
      const dedupeKey = `${verdict.verdictId}:${decision}`;
      if (reportedDecisionsRef.current.has(dedupeKey)) return;
      reportedDecisionsRef.current.add(dedupeKey);
      void reportShieldDecision(verdict.verdictId, decision);
    },
    [verdict],
  );

  const closeCoolingOff = (outcome: CoolingOffOutcome) => {
    markTourStep('guardian_or_brake');
    setCoolingOff((c) => (c ? { ...c, open: false, outcome } : c));
    if (outcome === 'stopped') {
      recordConsumerDecision('STOPPED');
    } else if (outcome === 'continued') {
      recordConsumerDecision('PROCEEDED');
    }
  };

  const [loadingPreset, setLoadingPreset] = useState(false);
  const presetRun = useRef(0);

  const runPreset = async (preset: DemoPreset) => {
    const run = ++presetRun.current;
    setForm(presetToForm(preset.request));
    setFormKey((k) => k + 1);
    setInspectedImage(null);

    let image: PreparedImage | null = null;
    if (preset.sampleImagePath) {
      setLoadingPreset(true);
      image = await loadSampleImage(preset.sampleImagePath);
      setLoadingPreset(false);
      if (run !== presetRun.current) return;
      if (image) {
        setImage(image);
        setInspectedImage(image);
      }
    }
    void analysis.analyze({
      ...preset.request,
      ...(image ? { imageBase64: image.imageBase64, clientImageMeta: image.clientImageMeta } : {}),
      clientSessionId: getOrCreateClientSessionId(),
    });
  };

  return (
    <main
      className={`mx-auto w-full px-4 pb-20 pt-7 transition-[max-width] duration-300 sm:px-6 sm:pt-10 ${
        isActiveStage ? 'max-w-6xl' : 'max-w-3xl'
      }`}
    >
      <RealtimePolicyBanner status={policies.status} rules={policyRules} />
      {!(verdict && shouldOfferSafetyLock(verdict, Boolean(analysis.lastRequest?.isOnSuspiciousCall))) && (
        <ActiveSafetyLockBanner lock={safetyLock} />
      )}

      {/* Editorial Hero Header + B4 Shield Pulse + B1 /story link */}
      <header className={isActiveStage ? 'mb-6 flex flex-wrap items-end justify-between gap-4' : 'mb-7 text-left'}>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <ShieldStatusChip status={policies.status} count={policies.count} />
            <Link
              href="/story"
              className="pressable zen-focus inline-flex items-center gap-1.5 rounded-full border border-[var(--fs-brand-border)] bg-[var(--fs-brand-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--fs-brand-ink)] hover:border-[var(--fs-brand)]"
            >
              <BookOpen className="h-3.5 w-3.5 text-[var(--fs-brand)]" aria-hidden="true" />
              Câu chuyện 60s →
            </Link>
          </div>
          <h1
            className={`mt-3 font-semibold tracking-[-0.035em] text-[var(--fs-ink-strong)] ${
              isActiveStage ? 'text-2xl sm:text-[28px]' : 'text-[30px] leading-[1.14] sm:text-[42px]'
            }`}
          >
            Kiểm tra an toàn trước khi tiền rời ví.
          </h1>
          {!isActiveStage && (
            <p className="mt-3 max-w-2xl text-[15.5px] leading-relaxed text-[var(--fs-ink-muted)] sm:text-[16.5px]">
              Tải ảnh chat Zalo, bill chuyển khoản, mã VietQR hoặc dán đường link nghi ngờ — nhận bằng chứng kiểm định 4
              tầng và Phanh nhận thức chỉ trong vài giây.
            </p>
          )}
          <div className="mt-3.5">
            <ShieldPulseHero
              isRunning={isRunning}
              riskLevel={verdict?.riskLevel ?? null}
              isOnSuspiciousCall={
                isActiveStage ? Boolean(analysis.lastRequest?.isOnSuspiciousCall) : form.isOnSuspiciousCall
              }
              compact={isActiveStage}
            />
          </div>
        </div>

        {isActiveStage && (
          <button
            type="button"
            onClick={startOver}
            className="pressable zen-focus inline-flex min-h-[40px] items-center gap-1.5 rounded-[var(--fs-radius-control)] border border-[var(--fs-border-subtle)] bg-[var(--fs-surface)] px-4 py-2 text-xs font-semibold text-[var(--fs-ink-strong)] shadow-[var(--fs-shadow-1)] hover:border-[var(--fs-border-strong)]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Kiểm tra nội dung khác
          </button>
        )}
      </header>

      {/* Adaptive Forensic Stage: Idle 1-Col Serenity -> Active 12-Col Split Workbench */}
      {!isActiveStage ? (
        <>
          <UniversalShieldBox
            key={formKey}
            values={form}
            onChange={setForm}
            onImageChange={setImage}
            onSubmit={submit}
            onClear={startOver}
            isLoading={isRunning}
          />
          <QuickSampleStrip onSelectPreset={(p) => void runPreset(p)} disabled={isRunning || loadingPreset} />

          {/* Quiet Value Footnote */}
          <div className="mt-8 grid gap-3 border-t border-[var(--fs-border-pale)] pt-6 text-xs text-[var(--fs-ink-muted)] sm:grid-cols-3">
            <div className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--fs-safe)]" aria-hidden="true" />
              <span>
                <strong className="font-semibold text-[var(--fs-ink-strong)]">Giao dịch sạch &lt; 200ms:</strong> Không
                làm phiền hay chặn nhầm chi tiêu hằng ngày.
              </span>
            </div>
            <div className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--fs-brand)]" aria-hidden="true" />
              <span>
                <strong className="font-semibold text-[var(--fs-ink-strong)]">Con người làm trung tâm:</strong> Phanh
                15 giây + Người thân đồng duyệt Realtime 1 chạm.
              </span>
            </div>
            <div className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--fs-info)]" aria-hidden="true" />
              <span>
                <strong className="font-semibold text-[var(--fs-ink-strong)]">Vòng lặp phòng vệ:</strong> Luật do đội
                An ninh Ops duyệt phát ngược về bảo vệ tức thì.
              </span>
            </div>
          </div>
        </>
      ) : (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          {/* Left Sticky Inspector: Forensic X-Ray Viewport (if image) + Compact Composer */}
          <div className="space-y-4 lg:sticky lg:top-[80px] lg:col-span-5">
            {inspectedImage && (
              <ReceiptForensicsOverlay
                image={inspectedImage}
                isScanning={isRunning}
                signals={verdict?.signals}
              />
            )}

            <UniversalShieldBox
              key={formKey}
              values={form}
              onChange={setForm}
              onImageChange={setImage}
              onSubmit={submit}
              onClear={startOver}
              isLoading={isRunning}
              compact
            />

            <QuickSampleStrip
              onSelectPreset={(p) => void runPreset(p)}
              disabled={isRunning || loadingPreset}
              compact
            />
          </div>

          {/* Right Primary Stage: ZEN AIThinkingSteps + VerdictHeroCard */}
          <div ref={resultRef} className="scroll-mt-20 space-y-4 lg:col-span-7">
            {streamStatus && (
              <AnalysisStreamCard
                status={streamStatus}
                stages={analysis.stages}
                verdict={verdict}
                error={analysis.error}
                onRetry={analysis.retryable ? analysis.retry : undefined}
              />
            )}

            {verdict && (
              <VerdictHeroCard
                verdict={verdict}
                channel={requestChannel}
                onContinue={continueSafely}
                policyRules={policyRules}
              >
                {isReceiptCheck ? (
                  receiptConfirmed ? (
                    <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--fs-safe-border)] bg-[var(--fs-safe-soft)] p-3.5 text-[13.5px] font-medium text-[var(--fs-safe-ink)]">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--fs-safe)]" aria-hidden="true" />
                      <span>
                        Đã xác nhận: Không giao hàng và không hoàn tiền cho tới khi bạn tự thấy tiền thực sự cộng vào số
                        dư trong app ngân hàng.
                      </span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        markTourStep('guardian_or_brake');
                        setReceiptConfirmed(true);
                        recordConsumerDecision('STOPPED');
                      }}
                      className="pressable zen-focus inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[var(--fs-radius-control)] bg-[var(--fs-neutral-solid)] px-5 py-3 text-[14.5px] font-semibold text-[var(--fs-on-neutral)] shadow-[var(--fs-shadow-2)] hover:bg-[var(--fs-neutral-hover)]"
                    >
                      <ShieldCheck className="h-5 w-5 shrink-0 text-[var(--fs-safe)]" aria-hidden="true" />
                      {RECEIPT_CHECK_PRIMARY_ACTION_VI}
                    </button>
                  )
                ) : (
                  coolingOff && (
                    <CoolingOffStatus
                      outcome={coolingOff.outcome}
                      onOpen={() => setCoolingOff((c) => (c ? { ...c, open: true } : c))}
                      onStop={() => {
                        markTourStep('guardian_or_brake');
                        setCoolingOff((c) => (c ? { ...c, open: false, outcome: 'stopped' } : c));
                        recordConsumerDecision('STOPPED');
                      }}
                    />
                  )
                )}
                {verdict.riskScore >= RISK_AUTO_SIGNAL_THRESHOLD && (
                  <>
                    <SafetyLockCard
                      verdict={verdict}
                      isOnSuspiciousCall={Boolean(analysis.lastRequest?.isOnSuspiciousCall)}
                      lock={safetyLock}
                      onActivated={() => {
                        markTourStep('guardian_or_brake');
                        recordConsumerDecision('STOPPED');
                      }}
                    />
                    {!isReceiptCheck && (
                      <GuardianCoSign
                        key={verdict.verdictId}
                        verdict={verdict}
                        senderOnCall={Boolean(analysis.lastRequest?.isOnSuspiciousCall)}
                        presetDemo={isPresetRun}
                        onEngaged={() => markTourStep('guardian_or_brake')}
                        onRequested={() => recordConsumerDecision('GUARDIAN_REQUESTED')}
                      />
                    )}
                    <ReportToOpsButton key={`report-${verdict.verdictId}`} verdict={verdict} />
                  </>
                )}
              </VerdictHeroCard>
            )}
          </div>
        </div>
      )}

      {verdict && coolingOff && (
        <CognitiveCoolingOffModal verdict={verdict} open={coolingOff.open} onClose={closeCoolingOff} />
      )}
    </main>
  );
}
