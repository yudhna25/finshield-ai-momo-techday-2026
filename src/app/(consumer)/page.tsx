'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { PreparedImage } from '@/components/consumer/ImageCompressor';
import { UniversalShieldBox } from '@/components/consumer/UniversalShieldBox';
import { QuickSampleStrip } from '@/components/consumer/QuickSampleStrip';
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
import type { DemoPreset } from '@/shared/types';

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
    analysis.reset();
    setForm(EMPTY_FORM);
    setFormKey((k) => k + 1);
  };

  const continueSafely = () => {
    startOver();
    // Đợi thẻ kết quả biến mất rồi mới cuộn, nếu không trình duyệt cắt ngang cú cuộn.
    requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'smooth' })));
  };

  const runPreset = (preset: DemoPreset) => {
    setForm(presetToForm(preset.request));
    setFormKey((k) => k + 1); // mở lại khối "Sắp chuyển tiền?" nếu mẫu có thông tin giao dịch
    void analysis.analyze({ ...preset.request, clientSessionId: getOrCreateClientSessionId() });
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
      </header>

      <UniversalShieldBox
        key={formKey}
        values={form}
        onChange={setForm}
        onImageChange={setImage}
        onSubmit={submit}
        onClear={startOver}
        isLoading={isRunning}
      />
      <QuickSampleStrip onSelectPreset={runPreset} disabled={isRunning} />

      <div ref={resultRef} className="mt-8 scroll-mt-20 space-y-4">
        {streamStatus && (
          <AnalysisStreamCard
            status={streamStatus}
            stages={analysis.stages}
            error={analysis.error}
            onRetry={analysis.retry}
          />
        )}
        {analysis.verdict && <VerdictHeroCard verdict={analysis.verdict} onContinue={continueSafely} />}
      </div>
    </main>
  );
}
