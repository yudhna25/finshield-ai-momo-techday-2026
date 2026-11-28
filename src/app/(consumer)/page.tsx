'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, RotateCcw, ShieldCheck } from 'lucide-react';
import type { PreparedImage } from '@/components/consumer/ImageCompressor';
import { UniversalShieldBox } from '@/components/consumer/UniversalShieldBox';
import { QuickSampleStrip } from '@/components/consumer/QuickSampleStrip';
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
import { ReliefStage, type ReliefHandle } from '@/components/shield/ReliefStage';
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
import { RealtimePolicyBanner } from '@/components/consumer/RealtimePolicyBanner';
import { ShieldPulseHero } from '@/components/consumer/ShieldPulseHero';
import { GuardianCoSign } from '@/components/shield/GuardianCoSignDrawer';
import { ReportToOpsButton } from '@/components/shield/ReportToOpsButton';
import { useFinShieldTheme } from '@/components/shared/ThemeProvider';
import { RISK_AUTO_SIGNAL_THRESHOLD } from '@/shared/constants';
import type { DemoPreset } from '@/shared/types';

/* Bốn tầng soi — số đo lấy từ đánh giá đã công bố (Trust Center / holdout 27/11). */
const LAYERS = [
  { tag: 'L1', name: 'Lọc nhanh', body: 'Luật xác định đọc VietQR, link, cụm từ thao túng. Giao dịch sạch dừng ở đây.', measure: '< 1 ms · 0đ' },
  { tag: 'L2', name: 'Kho mối đe doạ', body: 'Đối chiếu tài khoản, tên miền với cụm cảnh báo ẩn danh từ cộng đồng (băm HMAC).', measure: 'băm · không lộ STK' },
  { tag: 'L3', name: 'Vision AI', body: 'Chỉ gọi khi cần: đọc ảnh chat, bill và giải thích bằng tiếng Việt dễ hiểu.', measure: '~11đ / ca' },
  { tag: 'L4', name: 'Luật phòng vệ', body: 'Luật do chuyên viên Ops duyệt, áp dụng ngay cho ứng dụng và API đối tác.', measure: 'người duyệt · realtime' },
] as const;

const HOLDOUT = [
  { value: '6/6', label: 'CRITICAL bắt đúng', lime: true },
  { value: '0/17', label: 'Chặn nhầm giao dịch sạch' },
  { value: '15/20', label: 'HIGH bắt đúng (75%)' },
  { value: '4/4', label: 'Prompt injection bị chặn' },
  { value: '~11đ', label: 'Chi phí AI mỗi ca' },
] as const;

export default function ConsumerShieldPage() {
  const [form, setForm] = useState<ShieldFormValues>(EMPTY_FORM);
  const [formKey, setFormKey] = useState(0);
  const [inspectedImage, setInspectedImage] = useState<PreparedImage | null>(null);
  const analysis = useShieldAnalysis();
  const safetyLock = useSafetyLock();
  const { markTourStep } = useFinShieldTheme();
  const resultRef = useRef<HTMLDivElement>(null);
  const reliefRef = useRef<ReliefHandle>(null);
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
      resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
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

  /** Cuộn tới một khối hành động trong cột phải và đặt focus vào nút đầu tiên của nó. */
  const focusSection = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    window.setTimeout(() => el.querySelector<HTMLElement>('button, a[href], input')?.focus({ preventScroll: true }), 450);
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

  // Khối bằng chứng "nguội" dần trong 15 giây phanh; đóng phanh thì trả nhiệt (ADR-009).
  const brakeOpen = Boolean(coolingOff?.open);
  useEffect(() => {
    if (brakeOpen) reliefRef.current?.cool(15000);
    else reliefRef.current?.warm();
  }, [brakeOpen]);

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

  const composer = (compact: boolean) => (
    <UniversalShieldBox
      key={formKey}
      values={form}
      onChange={setForm}
      onImageChange={setImage}
      onSubmit={submit}
      onClear={startOver}
      isLoading={isRunning}
      compact={compact}
    />
  );

  return (
    <main className="mx-auto w-full max-w-[1360px] px-4 pb-24 pt-6 sm:px-6 lg:px-10">
      <RealtimePolicyBanner status={policies.status} rules={policyRules} />
      {!(verdict && shouldOfferSafetyLock(verdict, Boolean(analysis.lastRequest?.isOnSuspiciousCall))) && (
        <ActiveSafetyLockBanner lock={safetyLock} />
      )}

      {!isActiveStage ? (
        <>
          {/* Màn chờ: bàn nhập + bàn soi mẫu */}
          <section className="grid grid-cols-1 items-stretch gap-6 pb-10 pt-4 lg:grid-cols-12 lg:gap-10 lg:pt-8">
            <div className="lg:col-span-5">
              <h1 className="fs-display text-[clamp(42px,5.6vw,84px)] text-[var(--fs-ink-strong)]">
                Chỗ bị sửa sẽ <span className="text-[var(--fs-brand-ink)]">tự nổi lên.</span>
              </h1>
              <p className="mt-5 max-w-[52ch] text-[clamp(17px,1.35vw,20px)] leading-relaxed text-[var(--fs-ink-muted)]">
                Dán tin nhắn, thả ảnh bill hay mã VietQR. FinShield soi qua 4 tầng; vùng có dấu hiệu lừa đảo dựng thành
                khối — càng cao càng nguy hiểm.
              </p>
              <div className="mt-7">{composer(false)}</div>
              <p className="mt-4 text-[15px] text-[var(--fs-ink-muted)]">
                Vì sao cần soi bằng chứng?{' '}
                <Link href="/story" className="font-semibold text-[var(--fs-brand-ink)] underline underline-offset-4">
                  Đọc câu chuyện 80 giây →
                </Link>
              </p>
            </div>
            <div className="relative h-[400px] sm:h-[440px] lg:col-span-7 lg:h-[min(680px,calc(100dvh-140px))] lg:self-start">
              <ReliefStage
                loop
                labelTop={64}
                className="absolute inset-0"
                ariaLabel="Minh hoạ bàn soi: bill mẫu 8,5 triệu (hư cấu), vùng số tiền bị sửa nổi khối"
              />
              <div className="pointer-events-none absolute inset-x-5 top-5 flex items-start justify-between gap-3 whitespace-nowrap">
                <span className="fs-measure">
                  <span className="sm:hidden">Bàn soi</span>
                  <span className="hidden sm:inline">Bàn soi · bill mẫu 8,5 triệu</span>
                </span>
                <span className="fs-measure rounded-md border border-[var(--fs-warn-border)] px-2.5 py-1 text-[var(--fs-warn-ink)]">
                  <span className="sm:hidden">Minh hoạ · hư cấu</span>
                  <span className="hidden sm:inline">Minh hoạ · ảnh hư cấu</span>
                </span>
              </div>
              <div className="absolute bottom-12 left-5 right-5 sm:right-auto">
                <ShieldPulseHero isRunning={false} riskLevel={null} isOnSuspiciousCall={form.isOnSuspiciousCall} compact />
              </div>
              <div className="fs-ruler pointer-events-none" aria-hidden="true">
                <span>0</span>
                <span>L1 &lt; 1 ms</span>
                <span className="hidden sm:inline">Kho mối đe doạ</span>
                <span>Vision AI</span>
                <span>Luật</span>
              </div>
            </div>
          </section>

          <QuickSampleStrip onSelectPreset={(p) => void runPreset(p)} disabled={isRunning || loadingPreset} />

          <section aria-labelledby="layers-h" className="pt-20">
            <h2 id="layers-h" className="fs-display max-w-[24ch] text-[clamp(30px,3.4vw,50px)] text-[var(--fs-ink-strong)]">
              Bốn tầng soi, mỗi tầng để lại một bằng chứng.
            </h2>
            <ol className="relative mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0">
              <span className="absolute left-0 right-0 top-[11px] hidden h-px bg-[var(--fs-border-strong)] lg:block" aria-hidden="true" />
              {LAYERS.map((l) => (
                <li key={l.tag} className="relative lg:pr-6">
                  <span className="fs-num relative z-[1] grid h-[23px] w-[23px] place-items-center rounded-md bg-[var(--fs-brand)] text-[11px] font-bold text-[var(--fs-on-brand)]">
                    {l.tag}
                  </span>
                  <h3 className="fs-heading mt-4 text-[21px] text-[var(--fs-ink-strong)]">{l.name}</h3>
                  <p className="mt-2 max-w-[32ch] text-[15px] leading-relaxed text-[var(--fs-ink-muted)]">{l.body}</p>
                  <p className="fs-num mt-3 text-[14px] font-semibold text-[var(--fs-uv-ink)]">{l.measure}</p>
                </li>
              ))}
            </ol>
          </section>

          <section
            aria-labelledby="proof-h"
            className="mt-16 grid gap-8 border-y border-[var(--fs-border-strong)] py-8 lg:grid-cols-[1.1fr_2fr]"
          >
            <div>
              <h2 id="proof-h" className="fs-heading text-[clamp(21px,1.9vw,27px)] text-[var(--fs-ink-strong)]">
                Đo trên tập holdout độc lập, chạy live.
              </h2>
              <p className="mt-2 text-[14px] text-[var(--fs-ink-muted)]">
                27/11/2026 · số liệu chỉ lấy từ holdout, không chỉnh theo tập dev.{' '}
                <Link href="/trust" className="underline underline-offset-4">Trust Center</Link>
              </p>
            </div>
            <dl className="grid grid-cols-2 gap-y-5 sm:grid-cols-5">
              {HOLDOUT.map((m) => (
                <div key={m.label} className="flex flex-col-reverse border-l border-[var(--fs-border-pale)] px-4">
                  <dt className="mt-1.5 text-[14px] text-[var(--fs-ink-muted)]">{m.label}</dt>
                  <dd
                    className={`fs-num text-[clamp(26px,2.4vw,36px)] font-bold leading-tight ${
                      'lime' in m ? 'text-[var(--fs-brand-ink)]' : 'text-[var(--fs-ink-strong)]'
                    }`}
                  >
                    {m.value}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <section
            aria-label="Con người trong vòng quyết định"
            className="mt-16 grid overflow-hidden rounded-[var(--fs-radius-card)] border border-[var(--fs-border-pale)] bg-[var(--fs-border-pale)] [gap:1px] md:grid-cols-3"
          >
            {[
              { title: 'Phanh 15 giây', body: 'Chỉ bật khi bạn bấm “Tiếp tục chuyển” — bằng chứng vẫn hiện nguyên, khối nguội dần trong lúc bạn suy nghĩ.', href: '/story#gia-dinh', cta: 'Xem câu chuyện' },
              { title: 'Người thân đồng duyệt', body: 'Gửi một đường link; người thân thấy đúng bằng chứng và bấm khuyên dừng hoặc xác nhận đã gọi.', href: '/story#gia-dinh', cta: 'Xem cách hoạt động' },
              { title: 'Chuyên viên duyệt luật', body: '3 AI agent điều tra cụm tài khoản; con người giữ quyền ký duyệt luật mới.', href: '/ops', cta: 'Vào Ops' },
            ].map((h) => (
              <Link key={h.title} href={h.href} className="zen-focus grid gap-2.5 bg-[var(--fs-canvas)] p-6 hover:bg-[var(--fs-surface)]">
                <b className="fs-heading text-[20px] text-[var(--fs-ink-strong)]">{h.title}</b>
                <span className="text-[15px] leading-relaxed text-[var(--fs-ink-muted)]">{h.body}</span>
                <span className="text-[15px] font-semibold text-[var(--fs-brand-ink)]">{h.cta} →</span>
              </Link>
            ))}
          </section>
        </>
      ) : (
        <div ref={resultRef} className="scroll-mt-20">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--fs-border-pale)] pb-4">
            <button
              type="button"
              onClick={startOver}
              className="pressable zen-focus inline-flex min-h-[40px] items-center gap-2 rounded-[var(--fs-radius-control)] px-1 text-[15px] font-medium text-[var(--fs-ink-base)] hover:text-[var(--fs-ink-strong)]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Soi nội dung khác
            </button>
            <ShieldPulseHero
              isRunning={isRunning}
              riskLevel={verdict?.riskLevel ?? null}
              isOnSuspiciousCall={Boolean(analysis.lastRequest?.isOnSuspiciousCall)}
              compact
            />
          </div>

          {!verdict ? (
            <div className="grid grid-cols-1 gap-6 pt-6 lg:grid-cols-12">
              <div className="relative min-h-[320px] lg:col-span-7 lg:min-h-[460px]">
                <ReliefStage scanning className="absolute inset-0" ariaLabel="Đang soi bằng chứng qua 4 tầng" />
              </div>
              <div className="space-y-4 lg:col-span-5">
                {streamStatus && (
                  <AnalysisStreamCard
                    status={streamStatus}
                    stages={analysis.stages}
                    verdict={verdict}
                    error={analysis.error}
                    onRetry={analysis.retryable ? analysis.retry : undefined}
                  />
                )}
                {analysis.status === 'error' && composer(true)}
              </div>
            </div>
          ) : (
            <div className="pt-6">
              <VerdictHeroCard
                verdict={verdict}
                channel={requestChannel}
                onContinue={continueSafely}
                policyRules={policyRules}
                stage={
                  <>
                    <div className="relative h-[400px] sm:h-[420px] lg:h-[460px]">
                      <ReliefStage
                        ref={reliefRef}
                        verdict={verdict}
                        className="absolute inset-0"
                        ariaLabel={`Bản đồ bằng chứng: mỗi cụm khối là một tín hiệu, chiều cao theo mức nghiêm trọng (${verdict.signals.length} tín hiệu)`}
                      />
                      <div className="pointer-events-none absolute inset-x-5 top-5 flex justify-between gap-3">
                        <span className="fs-measure">Bản đồ bằng chứng · {verdict.signals.length} tín hiệu</span>
                      </div>
                    </div>
                    {inspectedImage && (
                      <ReceiptForensicsOverlay image={inspectedImage} isScanning={false} signals={verdict.signals} />
                    )}
                  </>
                }
              >
                {isReceiptCheck ? (
                  receiptConfirmed ? (
                    <div className="flex items-start gap-2.5 rounded-[var(--fs-radius-card)] border border-[var(--fs-safe-border)] bg-[var(--fs-safe-soft)] p-4 text-[14.5px] font-medium text-[var(--fs-safe-ink)]">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--fs-safe)]" aria-hidden="true" />
                      <span>
                        Đã xác nhận: Không giao hàng và không hoàn tiền cho tới khi bạn tự thấy tiền thực sự cộng vào số dư
                        trong app ngân hàng.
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
                      className="pressable zen-focus inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[var(--fs-radius-control)] bg-[var(--fs-brand)] px-5 py-3 text-[15.5px] font-bold text-[var(--fs-on-brand)] hover:bg-[var(--fs-brand-hover)]"
                    >
                      <ShieldCheck className="h-5 w-5 shrink-0" aria-hidden="true" />
                      {RECEIPT_CHECK_PRIMARY_ACTION_VI}
                    </button>
                  )
                ) : null}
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
                      <div id="fs-guardian" className="scroll-mt-24">
                        <GuardianCoSign
                          key={verdict.verdictId}
                          verdict={verdict}
                          senderOnCall={Boolean(analysis.lastRequest?.isOnSuspiciousCall)}
                          presetDemo={isPresetRun}
                          onEngaged={() => markTourStep('guardian_or_brake')}
                          onRequested={() => recordConsumerDecision('GUARDIAN_REQUESTED')}
                        />
                      </div>
                    )}
                    <div id="fs-report-ops" className="scroll-mt-24">
                      <ReportToOpsButton key={`report-${verdict.verdictId}`} verdict={verdict} />
                    </div>
                  </>
                )}
              </VerdictHeroCard>

              {/* Thanh hành động dính đáy: Dừng chuyển là nút chính; phanh 15 giây chỉ bật từ "Tiếp tục chuyển". */}
              {!isReceiptCheck && coolingOff && !coolingOff.open && (
                <CoolingOffStatus
                  outcome={coolingOff.outcome}
                  onOpen={() => setCoolingOff((c) => (c ? { ...c, open: true } : c))}
                  onStop={() => {
                    markTourStep('guardian_or_brake');
                    setCoolingOff((c) => (c ? { ...c, open: false, outcome: 'stopped' } : c));
                    recordConsumerDecision('STOPPED');
                  }}
                  onAskGuardian={
                    verdict.riskScore >= RISK_AUTO_SIGNAL_THRESHOLD ? () => focusSection('fs-guardian') : undefined
                  }
                  onReportOps={
                    verdict.riskScore >= RISK_AUTO_SIGNAL_THRESHOLD ? () => focusSection('fs-report-ops') : undefined
                  }
                />
              )}

              <section aria-label="Soi nội dung khác" className="mt-14 grid gap-6 border-t border-[var(--fs-border-pale)] pt-8 lg:grid-cols-12">
                <div className="lg:col-span-5">{composer(true)}</div>
                <div className="lg:col-span-7">
                  <QuickSampleStrip onSelectPreset={(p) => void runPreset(p)} disabled={isRunning || loadingPreset} compact />
                </div>
              </section>
            </div>
          )}
        </div>
      )}

      {verdict && coolingOff && (
        <CognitiveCoolingOffModal verdict={verdict} open={coolingOff.open} onClose={closeCoolingOff} />
      )}
    </main>
  );
}
