'use client';

import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { usePathname, useSearchParams } from 'next/navigation';
import { CheckCircle2, RotateCcw, ShieldCheck } from 'lucide-react';
import type { PreparedImage } from '@/components/consumer/ImageCompressor';
import { UniversalShieldBox } from '@/components/consumer/UniversalShieldBox';
import { CharityChecklist, CharityResult } from '@/components/consumer/CharityResult';
import { getCharityAccounts } from '@/lib/official-data';
import { QuickSampleStrip } from '@/components/consumer/QuickSampleStrip';
import { loadSampleImage } from '@/components/consumer/sample-image';
import { useShieldAnalysis } from '@/components/consumer/useShieldAnalysis';
import {
  EMPTY_FORM,
  buildAnalyzeRequest,
  getOrCreateClientSessionId,
  presetToForm,
  withCharityCheck,
  type ShieldFormValues,
} from '@/components/consumer/build-request';
import {
  consumeQrQueryParam,
  createQrIntakeTracker,
  resetQrIntakeTracker,
  stripQrQueryFromUrl,
} from '@/components/consumer/qr-intake';
import { ReliefStage, type ReliefHandle } from '@/components/shield/ReliefStage';
import type { CoolingOffOutcome } from '@/components/shield/CognitiveCoolingOffModal';
import { shouldOfferCoolingOff } from '@/components/shield/cooling-off';
import { ActiveSafetyLockBanner, SafetyLockCard, useSafetyLock } from '@/components/shield/SafetyLockCard';
import { OnCallCheck } from '@/components/shield/OnCallCheck';
import { shouldOfferSafetyLock } from '@/components/shield/safety-lock';
import { reportShieldDecision, type ConsumerDecision } from '@/components/shield/shield-decision';
import { RECEIPT_CHECK_PRIMARY_ACTION_VI, isReceiptCheckVerdict } from '@/components/shield/verdict-display';
import { describeMatchedPolicies } from '@/components/shield/policy-names';
import { useActivePolicies } from '@/components/shield/useActivePolicies';
import { RealtimePolicyBanner } from '@/components/consumer/RealtimePolicyBanner';
import { ShieldPulseHero } from '@/components/consumer/ShieldPulseHero';
import { useFinShieldTheme } from '@/components/shared/ThemeProvider';
import { prefersReducedMotion } from '@/components/shared/motion';
import { recordInterest } from '@/components/community/device-profile';
import { buildCommunityDraft } from '@/components/community/draft-from-verdict';
import { COMPOSER_PREFILL_KEY } from '@/components/community/community-copy';
import { RISK_AUTO_SIGNAL_THRESHOLD } from '@/shared/constants';
import type { DemoPreset, RiskLevel } from '@/shared/types';

/*
 * Hiệu năng: phần chỉ dùng ở màn kết quả (GSAP, thẻ phán quyết, phân tích ảnh, phanh, người thân, báo Ops)
 * tải tách riêng — màn chờ nhẹ hơn; các phần này được nạp sẵn ngầm khi trình duyệt rảnh (xem preloadResultUi).
 */
const loadVerdictHero = () => import('@/components/shield/VerdictHeroCard');
const loadStreamCard = () => import('@/components/shield/AnalysisStreamCard');
const loadForensics = () => import('@/components/shield/ReceiptForensicsOverlay');
const loadCoolingOff = () => import('@/components/shield/CognitiveCoolingOffModal');
const loadGuardian = () => import('@/components/shield/GuardianCoSignDrawer');
const loadReportOps = () => import('@/components/shield/ReportToOpsButton');
const VerdictHeroCard = dynamic(() => loadVerdictHero().then((m) => m.VerdictHeroCard));
const AnalysisStreamCard = dynamic(() => loadStreamCard().then((m) => m.AnalysisStreamCard));
const ReceiptForensicsOverlay = dynamic(() => loadForensics().then((m) => m.ReceiptForensicsOverlay));
const CognitiveCoolingOffModal = dynamic(() => loadCoolingOff().then((m) => m.CognitiveCoolingOffModal));
const CoolingOffStatus = dynamic(() => loadCoolingOff().then((m) => m.CoolingOffStatus));
const GuardianCoSign = dynamic(() => loadGuardian().then((m) => m.GuardianCoSign));
const ReportToOpsButton = dynamic(() => loadReportOps().then((m) => m.ReportToOpsButton));

const LOCAL_HISTORY_KEY = 'finshield.recentChecks.v1';
const CHARITY_BANKS = [...new Map(getCharityAccounts().map(account => [account.bankBin, account.bankName])).entries()];

interface LocalCheckRecord {
  id: string;
  riskLevel: RiskLevel;
  riskScore: number;
  checkedAt: string;
}

function recordLocalCheck(entry: LocalCheckRecord) {
  try {
    const raw = window.localStorage.getItem(LOCAL_HISTORY_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    const list = Array.isArray(parsed) ? (parsed as LocalCheckRecord[]) : [];
    const next = [entry, ...list.filter((item) => item?.id !== entry.id)].slice(0, 10);
    window.localStorage.setItem(LOCAL_HISTORY_KEY, JSON.stringify(next));
  } catch {
    // Bỏ qua khi trình duyệt hạn chế lưu trữ cục bộ.
  }
}

function preloadResultUi() {
  void Promise.all([loadVerdictHero(), loadStreamCard(), loadForensics(), loadCoolingOff(), loadGuardian(), loadReportOps()]);
}

function ConsumerShieldCheckInner() {
  const pathname = usePathname() || '/kiem-tra';
  const searchParams = useSearchParams();
  const qrParam = searchParams.get('qr');
  const searchParamsString = searchParams.toString();
  const [form, setForm] = useState<ShieldFormValues>(EMPTY_FORM);
  const [charityMode, setCharityMode] = useState(false);
  const [charityBank, setCharityBank] = useState('');
  const formRef = useRef<ShieldFormValues>(form);
  formRef.current = form;
  const [formKey, setFormKey] = useState(0);
  const [inspectedImage, setInspectedImage] = useState<PreparedImage | null>(null);
  const analysis = useShieldAnalysis();
  const analyzeFn = analysis.analyze;
  const safetyLock = useSafetyLock();
  const { markTourStep } = useFinShieldTheme();
  const resultRef = useRef<HTMLDivElement>(null);
  const reliefRef = useRef<ReliefHandle>(null);
  const qrIntakeTrackerRef = useRef(createQrIntakeTracker());
  const isRunning = analysis.status === 'running';
  const streamStatus = analysis.status === 'idle' ? null : analysis.status;
  const verdict = analysis.verdict;
  const isActiveStage = Boolean(streamStatus || verdict);

  // Tự chạy kiểm tra khi được chuyển từ nút Quét QR (?qr=<payload>), giữ cờ cuộc gọi hiện tại (I1)
  // và tiêu thụ ngay `?qr=` bằng history.replaceState (đồng bộ tức thì với useSearchParams của Next.js 15,
  // không gọi thêm RSC) để quét lại cùng mã sau "Kiểm tra nội dung khác" luôn chạy lại (I2).
  useEffect(() => {
    const intake = consumeQrQueryParam(
      qrIntakeTrackerRef.current,
      qrParam,
      formRef.current,
      getOrCreateClientSessionId(),
    );
    if (!intake) return;
    formRef.current = intake.nextForm;
    setForm(intake.nextForm);
    setFormKey((k) => k + 1);
    setInspectedImage(null);
    if (intake.shouldStripQuery && typeof window !== 'undefined') {
      // Truyền `null` (không truyền `window.history.state` vốn chứa cờ nội bộ `__NA` của Next.js)
      // để Next.js 15 đồng bộ ngay `useSearchParams()` về rỗng mà không tốn vòng gọi RSC.
      window.history.replaceState(null, '', stripQrQueryFromUrl(pathname, searchParamsString));
    }
    void analyzeFn(charityMode ? withCharityCheck(intake.request, charityBank) : intake.request);
  }, [qrParam, pathname, searchParamsString, analyzeFn, charityMode, charityBank]);

  // Nạp sẵn giao diện màn kết quả ngay khi người dùng bắt đầu thao tác (chạm, gõ, chọn mẫu) — không làm nặng lúc
  // mở trang; thời gian chờ AI trả lời đủ để phần này tải xong.
  useEffect(() => {
    const events = ['pointerdown', 'keydown', 'focusin'] as const;
    const once = () => {
      events.forEach((e) => window.removeEventListener(e, once, true));
      preloadResultUi();
    };
    events.forEach((e) => window.addEventListener(e, once, { capture: true, passive: true }));
    return () => events.forEach((e) => window.removeEventListener(e, once, true));
  }, []);

  useEffect(() => {
    if (verdict) {
      markTourStep('scan_consumer');
      recordInterest(verdict.typology);
      recordLocalCheck({
        id: verdict.verdictId,
        riskLevel: verdict.riskLevel,
        riskScore: verdict.riskScore,
        checkedAt: new Date().toISOString(),
      });
    }
  }, [verdict, markTourStep]);

  useEffect(() => {
    if (analysis.status === 'running' || analysis.status === 'done') {
      resultRef.current?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
    }
  }, [analysis.status]);

  const submit = () => {
    setInspectedImage(form.additionalImages?.length ? null : form.image);
    const request = buildAnalyzeRequest(form, getOrCreateClientSessionId());
    void analysis.analyze(charityMode ? withCharityCheck(request, charityBank) : request);
  };

  const setImage = useCallback(
    (image: PreparedImage | null) => setForm((current) => ({ ...current, image, additionalImages: undefined })),
    [],
  );

  const setImages = useCallback((images: PreparedImage[]) => {
    const [image, ...additionalImages] = images;
    setForm(current => ({ ...current, image: image ?? null, additionalImages }));
  }, []);

  const startOver = () => {
    presetRun.current += 1;
    setLoadingPreset(false);
    analysis.reset();
    setInspectedImage(null);
    formRef.current = EMPTY_FORM;
    setForm(EMPTY_FORM);
    setFormKey((k) => k + 1);
    if (qrParam && typeof window !== 'undefined') {
      window.history.replaceState(null, '', stripQrQueryFromUrl(pathname, searchParamsString));
    } else {
      resetQrIntakeTracker(qrIntakeTrackerRef.current);
    }
  };

  const continueSafely = () => {
    startOver();
    requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })));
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

  // Hỏi lại "đang nghe điện thoại?" cho kết quả rủi ro cao nếu người dùng chưa tích ô đó lúc nhập.
  const [onCallAnswer, setOnCallAnswer] = useState<{ verdictId: string; onCall: boolean } | null>(null);
  const askedOnCall = Boolean(analysis.lastRequest?.isOnSuspiciousCall);
  const confirmedOnCall =
    onCallAnswer && verdict && onCallAnswer.verdictId === verdict.verdictId ? onCallAnswer.onCall : null;
  const senderOnCall = askedOnCall || confirmedOnCall === true;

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
    setCharityMode(false);
    setCharityBank('');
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
    <div className="space-y-3 sm:space-y-4">
      <div role="group" aria-label="Chế độ kiểm tra" className="flex flex-wrap gap-2">
        {[false, true].map(isCharity => (
          <button key={String(isCharity)} type="button" aria-pressed={charityMode === isCharity}
            disabled={isRunning} onClick={() => setCharityMode(isCharity)}
            className={`zen-focus min-h-[48px] rounded-full border px-4 text-[1rem] disabled:opacity-55 ${charityMode === isCharity ? 'border-[var(--fs-border-active)] bg-[var(--fs-uv-soft)] text-[var(--fs-uv-ink)]' : 'border-[var(--fs-border-strong)] text-[var(--fs-ink-base)] hover:bg-[var(--fs-surface)]'}`}>
            {isCharity ? 'Quyên góp' : 'Tất cả nội dung'}
          </button>
        ))}
      </div>
      {charityMode && (
        <label className="grid gap-2 text-[1rem] text-[var(--fs-ink-base)]">
          Ngân hàng nhận quyên góp (nếu biết)
          <select value={charityBank} onChange={event => setCharityBank(event.target.value)}
            className="zen-focus min-h-[48px] w-full rounded-[var(--fs-radius-input)] border border-[var(--fs-border-strong)] bg-[var(--fs-surface)] px-3 text-[1rem]">
            <option value="">Chưa biết ngân hàng · đọc từ mã QR nếu có</option>
            {CHARITY_BANKS.map(([bin, name]) => <option key={bin} value={bin}>{name}</option>)}
            <option value="OTHER">Ngân hàng khác</option>
          </select>
        </label>
      )}
      <UniversalShieldBox
        key={`${formKey}:${charityMode}`}
        values={form}
        onChange={setForm}
        onImagesChange={setImages}
        onSubmit={submit}
        onClear={startOver}
        isLoading={isRunning}
        compact={compact}
        charity={charityMode}
      />
      {charityMode && <CharityChecklist />}
    </div>
  );

  return (
    <main className="mx-auto w-full max-w-[1360px] px-4 pb-32 pt-2.5 sm:px-6 sm:pb-24 sm:pt-6 lg:px-10">
      <RealtimePolicyBanner status={policies.status} rules={policyRules} />
      {!(verdict && shouldOfferSafetyLock(verdict, Boolean(analysis.lastRequest?.isOnSuspiciousCall))) && (
        <ActiveSafetyLockBanner lock={safetyLock} />
      )}

      {!isActiveStage ? (
        <>
          {/* Màn chờ: bàn nhập + bàn soi mẫu */}
          <section className="mx-auto grid max-w-[720px] grid-cols-1 gap-6 pb-10 pt-1 sm:pt-4 lg:pt-8">
            <div>
              <h1 className="fs-display fs-rise text-[clamp(28px,5vw,60px)] text-[var(--fs-ink-strong)]">
                Kiểm tra trước <span className="text-[var(--fs-ink-muted)]">khi chuyển tiền.</span>
              </h1>
              <p className="fs-rise mt-2 max-w-[46ch] text-[clamp(16px,1.35vw,20px)] leading-relaxed text-[var(--fs-ink-muted)] sm:mt-4" style={{ animationDelay: '60ms' }}>
                Dán tin nhắn, link hoặc ảnh. FinShield chỉ ra chỗ đáng ngờ.
              </p>
              <div className="fs-rise mt-3 sm:mt-7" style={{ animationDelay: '120ms' }}>{composer(false)}</div>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <ShieldPulseHero isRunning={false} riskLevel={null} isOnSuspiciousCall={form.isOnSuspiciousCall} compact />
                <p className="text-[15px] text-[var(--fs-ink-muted)]">
                  <Link href="/story" className="font-semibold text-[var(--fs-ink-strong)] underline underline-offset-4">
                    Vì sao nên kiểm tra?
                  </Link>
                </p>
              </div>
            </div>
          </section>

          <QuickSampleStrip onSelectPreset={(p) => void runPreset(p)} disabled={isRunning || loadingPreset} />

        </>
      ) : (
        <div ref={resultRef} className="scroll-mt-20">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--fs-border-pale)] pb-4">
            <button
              type="button"
              onClick={startOver}
              className="pressable zen-focus inline-flex min-h-[48px] items-center gap-2 rounded-[var(--fs-radius-control)] px-2 text-base font-medium text-[var(--fs-ink-base)] hover:text-[var(--fs-ink-strong)]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Kiểm tra nội dung khác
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
              <div
                role="img"
                aria-label="Đang kiểm tra qua 4 bước"
                className="relative min-h-[320px] overflow-hidden rounded-[var(--fs-radius-card)] border border-[var(--fs-border-subtle)] p-6 lg:col-span-7 lg:min-h-[460px]"
              >
                {/* Tia quét đen trắng thay cho bàn soi voxel (redesign 30/11). */}
                <div className="grid gap-3" aria-hidden="true">
                  {[92, 78, 85, 60, 88, 70, 95, 52].map((w, i) => (
                    <span key={i} className="fs-skeleton h-3 rounded-full" style={{ width: `${w}%`, animationDelay: `${i * 90}ms` }} />
                  ))}
                </div>
                <span aria-hidden="true" className="animate-zen-scan pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-transparent via-[var(--fs-ink-strong)]/15 to-transparent" />
                <span aria-hidden="true" className="animate-zen-scan pointer-events-none absolute inset-x-0 top-14 h-px bg-[var(--fs-ink-strong)] opacity-70 shadow-[0_0_18px_var(--fs-ink-strong)]" />
                <p className="fs-measure absolute bottom-5 left-6">Đang soi qua 4 bước…</p>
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
            <div className="fs-stagger pt-6">
              {(requestChannel === 'CHARITY_CHECK' || verdict.signals.some(signal => signal.id.startsWith('charity-'))) && (
                <CharityResult signals={verdict.signals} />
              )}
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
                        ariaLabel={`Những điểm đáng ngờ: mỗi cột là một dấu hiệu, càng cao càng nguy hiểm (${verdict.signals.length} dấu hiệu)`}
                      />
                      <div className="pointer-events-none absolute inset-x-5 top-5 flex justify-between gap-3">
                        <span className="text-base font-medium text-[var(--fs-ink-muted)]">Điểm đáng ngờ · {verdict.signals.length}</span>
                      </div>
                    </div>
                    {inspectedImage && (
                      <ReceiptForensicsOverlay image={inspectedImage} isScanning={false} signals={verdict.signals} />
                    )}
                  </>
                }
              >
                {/* Người kiểm tra bill là bên NHẬN tiền nên không hỏi chuyện đang nghe điện thoại để chuyển tiền. */}
                {!isReceiptCheck && verdict.riskScore >= RISK_AUTO_SIGNAL_THRESHOLD && !askedOnCall && (
                  <OnCallCheck
                    answer={confirmedOnCall}
                    onAnswer={(onCall) => setOnCallAnswer({ verdictId: verdict.verdictId, onCall })}
                  />
                )}
                {isReceiptCheck ? (
                  receiptConfirmed ? (
                    <div className="flex items-start gap-2.5 rounded-[var(--fs-radius-card)] border border-[var(--fs-safe-border)] bg-[var(--fs-safe-soft)] p-4 text-base font-medium text-[var(--fs-safe-ink)]">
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
                        setReceiptConfirmed(true);
                        recordConsumerDecision('STOPPED');
                      }}
                      className="pressable zen-focus inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[var(--fs-radius-control)] bg-[var(--fs-brand)] px-5 py-3 text-base font-bold text-[var(--fs-on-brand)] hover:bg-[var(--fs-brand-hover)]"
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
                        recordConsumerDecision('STOPPED');
                      }}
                    />
                    {!isReceiptCheck && (
                      <div id="fs-guardian" className="scroll-mt-24">
                        <GuardianCoSign
                          key={verdict.verdictId}
                          verdict={verdict}
                          senderOnCall={senderOnCall}
                          presetDemo={isPresetRun}
                          onRequested={() => recordConsumerDecision('GUARDIAN_REQUESTED')}
                        />
                      </div>
                    )}
                    <div id="fs-report-ops" className="scroll-mt-24">
                      <ReportToOpsButton key={`report-${verdict.verdictId}`} verdict={verdict} />
                    </div>
                  </>
                )}
                {/* Kết quả "chưa thấy bất thường" thì không có gì để cảnh báo cộng đồng. */}
                {verdict.riskLevel !== 'SAFE' && (
                  <Link
                    href="/?soan-canh-bao=1"
                    onClick={() => {
                      try {
                        sessionStorage.setItem(COMPOSER_PREFILL_KEY, JSON.stringify(buildCommunityDraft(verdict)));
                      } catch {
                        // Khi trình duyệt chặn lưu trữ, vẫn mở được khung soạn trống.
                      }
                    }}
                    className="zen-focus mt-4 inline-flex min-h-[48px] w-full items-center justify-center rounded-[var(--fs-radius-control)] border border-[var(--fs-border-strong)] px-4 text-center text-base font-semibold text-[var(--fs-ink-strong)] hover:bg-[var(--fs-surface-subtle)]"
                  >
                    Đăng cảnh báo cho cộng đồng
                  </Link>
                )}
              </VerdictHeroCard>

              {/* Thanh hành động dính đáy: Dừng chuyển là nút chính; phanh 15 giây chỉ bật từ "Tiếp tục chuyển". */}
              {!isReceiptCheck && coolingOff && !coolingOff.open && (
                <CoolingOffStatus
                  outcome={coolingOff.outcome}
                  onOpen={() => setCoolingOff((c) => (c ? { ...c, open: true } : c))}
                  onStop={() => {
                    setCoolingOff((c) => (c ? { ...c, open: false, outcome: 'stopped' } : c));
                    recordConsumerDecision('STOPPED');
                  }}
                />
              )}

              <section aria-label="Kiểm tra nội dung khác" className="mx-auto mt-14 max-w-[720px] border-t border-[var(--fs-border-pale)] pt-8">
                <h2 className="mb-4 text-[1.1875rem] font-bold text-[var(--fs-ink-strong)]">Kiểm tra nội dung khác</h2>
                {composer(true)}
              </section>
            </div>
          )}
        </div>
      )}

      {verdict && coolingOff && (
        <CognitiveCoolingOffModal
          verdict={verdict}
          open={coolingOff.open}
          onClose={closeCoolingOff}
          fastForward={isPresetRun}
        />
      )}
    </main>
  );
}

export default function KiemTraPage() {
  return (
    <Suspense fallback={<main className="mx-auto w-full max-w-[1360px] px-4 py-10 text-[16px] text-[var(--fs-ink-muted)]">Đang tải màn kiểm tra…</main>}>
      <ConsumerShieldCheckInner />
    </Suspense>
  );
}
