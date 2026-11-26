'use client';

import React, { useEffect, useRef, useState } from 'react';
import { UniversalShieldBox } from '@/components/consumer/UniversalShieldBox';
import { QuickSampleStrip } from '@/components/consumer/QuickSampleStrip';
import { useShieldAnalysis } from '@/components/consumer/useShieldAnalysis';
import {
  EMPTY_FORM,
  buildAnalyzeRequest,
  getOrCreateClientSessionId,
  type ShieldFormValues,
} from '@/components/consumer/build-request';
import { AnalysisStreamCard } from '@/components/shield/AnalysisStreamCard';
import { VerdictHeroCard } from '@/components/shield/VerdictHeroCard';
import type { DemoPreset } from '@/shared/types';

function presetToForm(preset: DemoPreset): ShieldFormValues {
  const r = preset.request;
  return {
    content: r.text ?? r.qrPayload ?? r.url ?? '',
    amountVnd: r.amountVnd ? r.amountVnd.toLocaleString('vi-VN') : '',
    recipientName: r.recipientName ?? '',
    recipientAccount: r.recipientAccount ?? '',
    isOnSuspiciousCall: Boolean(r.isOnSuspiciousCall),
  };
}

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

  const runPreset = (preset: DemoPreset) => {
    setForm(presetToForm(preset));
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
          Dán tin nhắn, đường link hoặc mã QR nghi ngờ — nhận cảnh báo kèm bằng chứng trong vài giây.
        </p>
      </header>

      <UniversalShieldBox
        key={formKey}
        values={form}
        onChange={setForm}
        onSubmit={submit}
        onClear={() => {
          setForm(EMPTY_FORM);
          setFormKey((k) => k + 1);
        }}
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
        {analysis.verdict && <VerdictHeroCard verdict={analysis.verdict} />}
      </div>
    </main>
  );
}
