'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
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
import {
  CognitiveCoolingOffModal,
  CoolingOffStatus,
  type CoolingOffOutcome,
} from '@/components/shield/CognitiveCoolingOffModal';
import { shouldOfferCoolingOff } from '@/components/shield/cooling-off';
import { describeMatchedPolicies } from '@/components/shield/policy-names';
import { useActivePolicies } from '@/components/shield/useActivePolicies';
import { ShieldStatusChip } from '@/components/consumer/ShieldStatusChip';
import { RealtimePolicyBanner } from '@/components/consumer/RealtimePolicyBanner';
import { GuardianCoSign } from '@/components/shield/GuardianCoSignDrawer';
import { ReportToOpsButton } from '@/components/shield/ReportToOpsButton';
import { RISK_AUTO_SIGNAL_THRESHOLD } from '@/shared/constants';
import type { DemoPreset } from '@/shared/types';

/** Chờ chút cho thẻ kết quả hiện ra và cuộn tới trước khi mở phanh 15 giây. */
const COOLING_OFF_AUTO_OPEN_DELAY_MS = 700;

export default function ConsumerShieldPage() {
  const [form, setForm] = useState<ShieldFormValues>(EMPTY_FORM);
  const [formKey, setFormKey] = useState(0);
  const analysis = useShieldAnalysis();
  const resultRef = useRef<HTMLDivElement>(null);
  const isRunning = analysis.status === 'running';
  const streamStatus = analysis.status === 'idle' ? null : analysis.status;

  useEffect(() => {
    if (analysis.status === 'running' || analysis.status === 'done') {
      resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [analysis.status]);

  const submit = () => {
    void analysis.analyze(buildAnalyzeRequest(form, getOrCreateClientSessionId()));
  };

  const setImage = useCallback(
    (image: PreparedImage | null) => setForm((current) => ({ ...current, image })),
    [],
  );

  /** Xóa ô nhập và kết quả cũ để bắt đầu kiểm tra nội dung khác. */
  const startOver = () => {
    presetRun.current += 1; // bỏ tình huống mẫu đang tải ảnh dở (nếu có)
    setLoadingPreset(false);
    analysis.reset();
    setForm(EMPTY_FORM);
    setFormKey((k) => k + 1);
  };

  const continueSafely = () => {
    startOver();
    // Đợi thẻ kết quả biến mất rồi mới cuộn, nếu không trình duyệt cắt ngang cú cuộn.
    requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'smooth' })));
  };

  // Phanh nhận thức: tự mở 1 lần cho mỗi kết quả cần dừng lại, sau khi người dùng kịp thấy thẻ kết quả.
  const verdict = analysis.verdict;
  const [coolingOff, setCoolingOff] = useState<{ verdictId: string; open: boolean; outcome?: CoolingOffOutcome } | null>(
    null,
  );
  useEffect(() => {
    if (!verdict || !shouldOfferCoolingOff(verdict)) {
      setCoolingOff(null);
      return;
    }
    setCoolingOff({ verdictId: verdict.verdictId, open: false });
    const timer = window.setTimeout(
      () => setCoolingOff((c) => (c?.verdictId === verdict.verdictId ? { ...c, open: true } : c)),
      COOLING_OFF_AUTO_OPEN_DELAY_MS,
    );
    return () => window.clearTimeout(timer);
  }, [verdict]);

  // Kết quả khớp luật chưa biết tên (Ops vừa duyệt luật mới) -> tải lại danh sách 1 lần cho kết quả đó.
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

  const closeCoolingOff = (outcome: CoolingOffOutcome) =>
    setCoolingOff((c) => (c ? { ...c, open: false, outcome } : c));

  const [loadingPreset, setLoadingPreset] = useState(false);
  const presetRun = useRef(0);

  const runPreset = async (preset: DemoPreset) => {
    const run = ++presetRun.current;
    setForm(presetToForm(preset.request));
    setFormKey((k) => k + 1); // mở lại khối "Sắp chuyển tiền?" nếu mẫu có thông tin giao dịch

    // Tình huống có ảnh mẫu: gửi kèm ảnh thật đã qua xử lý (EXIF, QR, SHA-256) như ảnh người dùng tải.
    let image: PreparedImage | null = null;
    if (preset.sampleImagePath) {
      setLoadingPreset(true);
      image = await loadSampleImage(preset.sampleImagePath);
      setLoadingPreset(false);
      if (run !== presetRun.current) return; // người dùng đã bấm mẫu khác
      if (image) setImage(image);
    }
    void analysis.analyze({
      ...preset.request,
      ...(image ? { imageBase64: image.imageBase64, clientImageMeta: image.clientImageMeta } : {}),
      clientSessionId: getOrCreateClientSessionId(),
    });
  };

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-16 pt-8 sm:px-6 sm:pt-12">
      <header className="mb-6 sm:mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Kiểm tra an toàn trước khi tiền rời ví.
        </h1>
        <p className="mt-2 text-[15px] text-slate-600 sm:text-base">
          Tải ảnh chat, bill chuyển khoản, mã QR hoặc dán link nghi ngờ — nhận cảnh báo kèm bằng chứng trong vài giây.
        </p>
        <ShieldStatusChip status={policies.status} count={policies.count} />
      </header>
      <RealtimePolicyBanner status={policies.status} rules={policyRules} />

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

      <div ref={resultRef} className="mt-8 scroll-mt-20 space-y-4">
        {streamStatus && (
          <AnalysisStreamCard
            status={streamStatus}
            stages={analysis.stages}
            error={analysis.error}
            onRetry={analysis.retryable ? analysis.retry : undefined}
          />
        )}
        {verdict && (
          <VerdictHeroCard verdict={verdict} onContinue={continueSafely} policyRules={policyRules}>
            {coolingOff && (
              <CoolingOffStatus
                outcome={coolingOff.outcome}
                onOpen={() => setCoolingOff((c) => (c ? { ...c, open: true } : c))}
              />
            )}
            {/* Chỉ khi máy chủ đã lưu cảnh báo (điểm >= 50) thì mới tạo được link người thân. */}
            {verdict.riskScore >= RISK_AUTO_SIGNAL_THRESHOLD && (
              <>
                <GuardianCoSign
                  key={verdict.verdictId}
                  verdict={verdict}
                  senderOnCall={Boolean(analysis.lastRequest?.isOnSuspiciousCall)}
                />
                <ReportToOpsButton key={`report-${verdict.verdictId}`} verdict={verdict} />
              </>
            )}
          </VerdictHeroCard>
        )}
      </div>

      {verdict && coolingOff && (
        <CognitiveCoolingOffModal verdict={verdict} open={coolingOff.open} onClose={closeCoolingOff} />
      )}
    </main>
  );
}
