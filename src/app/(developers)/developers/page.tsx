'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Boxes, CheckCircle2, Lock, Zap } from 'lucide-react';
import { ApiKeyCard } from '@/components/developers/ApiKeyCard';
import { CodeSnippetsTabs } from '@/components/developers/CodeSnippetsTabs';
import { LiveApiPlayground } from '@/components/developers/LiveApiPlayground';
import { SimoInterbankCard } from '@/components/developers/SimoInterbankCard';
import { DEVELOPER_PLAYGROUND_PRESETS } from '@/components/developers/snippets';
import { useFinShieldTheme } from '@/components/shared/ThemeProvider';
import { API_V1_RATE_LIMIT_PER_MIN } from '@/shared/constants';

export default function DevelopersPortalPage() {
  const { markTourStep } = useFinShieldTheme();
  const [payloadJson, setPayloadJson] = useState(
    DEVELOPER_PLAYGROUND_PRESETS[0].payloadJson,
  );
  const [requestCount, setRequestCount] = useState(0);
  const [rateLimitPerMin, setRateLimitPerMin] = useState(API_V1_RATE_LIMIT_PER_MIN);

  const loadKeyStats = useCallback(async () => {
    try {
      const res = await fetch('/api/ops/sandbox-stats', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      setRequestCount(Number(data?.requestCount ?? 0));
      setRateLimitPerMin(
        Number(data?.rateLimitPerMin ?? API_V1_RATE_LIMIT_PER_MIN),
      );
    } catch {
      // Non-blocking stats refresh
    }
  }, []);

  useEffect(() => {
    void loadKeyStats();
  }, [loadKeyStats]);

  return (
    <main className="min-h-[calc(100dvh-62px)] bg-[var(--fs-canvas)] text-[var(--fs-ink-strong)]">
      <div className="mx-auto max-w-[1440px] space-y-5 px-3 py-6 sm:px-6">
        {/* Precision Hero Header */}
        <header className="zen-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--fs-safe-border)] bg-[var(--fs-safe-soft)] px-3 py-1 font-mono text-[11px] font-semibold text-[var(--fs-safe-ink)]">
              <Boxes className="h-3.5 w-3.5 text-[var(--fs-safe)]" aria-hidden="true" />
              FinShield Public Shield API v1
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--fs-info-border)] bg-[var(--fs-info-soft)] px-3 py-1 font-mono text-[11px] font-medium text-[var(--fs-info-ink)]">
              <Zap className="h-3 w-3 text-[var(--fs-info)]" aria-hidden="true" />
              Layer 1 Fast-Path &lt; 200ms
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] px-3 py-1 font-mono text-[11px] text-[var(--fs-ink-muted)]">
              <Lock className="h-3 w-3 text-[var(--fs-warn)]" aria-hidden="true" />
              Zero-PII Audit Trail
            </span>
            <a
              href="/trust"
              className="zen-focus inline-flex items-center gap-1 rounded-full border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] px-3 py-1 font-mono text-[11px] text-[var(--fs-ink-strong)] underline-offset-2 hover:underline"
            >
              <CheckCircle2 className="h-3 w-3 text-[var(--fs-safe)]" aria-hidden="true" />
              Trust Center &amp; AI Model Card →
            </a>
          </div>

          <h1 className="mt-3.5 text-2xl font-semibold tracking-[-0.03em] text-[var(--fs-ink-strong)] sm:text-[30px]">
            Nhúng Lá chắn Chống Lừa đảo vào Ví Điện tử &amp; Ngân hàng chỉ với 1 REST Call
          </h1>
          <p className="mt-2 max-w-3xl text-[14px] leading-relaxed text-[var(--fs-ink-muted)]">
            Endpoint{' '}
            <code className="rounded bg-[var(--fs-safe-soft)] px-1.5 py-0.5 font-mono text-xs text-[var(--fs-safe-ink)]">
              POST /api/v1/shield/check
            </code>{' '}
            chia sẻ chung lõi 5 tầng với ứng dụng B2C <code className="font-mono text-[var(--fs-info-ink)]">/</code> và
            tự động áp dụng mọi luật vừa được chuyên viên duyệt trên{' '}
            <code className="font-mono text-[var(--fs-brand-ink)]">/ops</code> mà không cần deploy lại hệ thống đối tác.
          </p>
        </header>

        {/* Inline Sandbox API Key Strip */}
        <ApiKeyCard requestCount={requestCount} rateLimitPerMin={rateLimitPerMin} />

        {/* Interactive Split Workbench (JSON Editor + Dual-Tab Live Response & Partner Preview) */}
        <LiveApiPlayground
          payloadJson={payloadJson}
          onPayloadChange={setPayloadJson}
          onRequestCompleted={() => {
            markTourStep('api_v1_test');
            void loadKeyStats();
          }}
        />

        {/* Synchronized Copy-Ready Snippets + Contract Reference Side-by-Side on XL */}
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div className="xl:col-span-6">
            <CodeSnippetsTabs payloadJson={payloadJson} />
          </div>

          <section className="zen-card p-4 sm:p-5 xl:col-span-6">
            <h2 className="text-[13.5px] font-semibold tracking-[-0.015em] text-[var(--fs-ink-strong)]">
              Hợp đồng Dữ liệu Phản hồi (<code className="font-mono text-[var(--fs-info-ink)]">ApiCheckResponse</code>)
            </h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--fs-border-pale)] font-mono text-[10.5px] uppercase tracking-[0.04em] text-[var(--fs-ink-muted)]">
                  <tr>
                    <th className="py-2 pr-3">Trường</th>
                    <th className="py-2 pr-3">Kiểu</th>
                    <th className="py-2">Ý nghĩa vận hành cho đối tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--fs-border-pale)] text-[var(--fs-ink-base)]">
                  <tr>
                    <td className="py-2.5 pr-3 font-mono text-[11.5px] font-medium text-[var(--fs-info-ink)]">
                      riskScore / riskLevel
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-[11px] text-[var(--fs-ink-muted)]">
                      0..100 | SAFE..CRITICAL
                    </td>
                    <td className="py-2.5 leading-relaxed">
                      Điểm rủi ro tổng hợp từ Layer 1 xác định, Threat KB &amp; Vision AI.
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-mono text-[11.5px] font-medium text-[var(--fs-info-ink)]">
                      recommendedAction
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-[11px] text-[var(--fs-ink-muted)]">
                      PROCEED | COOLING_OFF_15S | REQUIRE_GUARDIAN_COSIGN | BLOCK_RECOMMENDED
                    </td>
                    <td className="py-2.5 leading-relaxed">
                      Hành động UI đề xuất ngay trước màn hình xác nhận OTP / sinh trắc học.
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-mono text-[11.5px] font-medium text-[var(--fs-info-ink)]">
                      matchedPolicyIds
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-[11px] text-[var(--fs-ink-muted)]">string[]</td>
                    <td className="py-2.5 leading-relaxed">
                      Danh sách luật nền hoặc luật vừa được chuyên viên duyệt trên{' '}
                      <code className="font-mono">/ops</code> khớp giao dịch.
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-mono text-[11.5px] font-medium text-[var(--fs-info-ink)]">
                      X-FinShield-Latency-Ms
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-[11px] text-[var(--fs-ink-muted)]">HTTP Header</td>
                    <td className="py-2.5 leading-relaxed">
                      Độ trễ xử lý thực tế trên server để giám sát SLA tích hợp ví điện tử.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="mt-3.5 flex items-center gap-2 rounded-xl border border-[var(--fs-safe-border)] bg-[var(--fs-safe-soft)] px-3 py-2 text-[11.5px] text-[var(--fs-safe-ink)]">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--fs-safe)]" aria-hidden="true" />
              Mọi lượt gọi API v1 chỉ ghi log kiểm toán (audit_logs), không làm nhiễu hàng đợi cảnh báo B2C của /ops.
            </div>
          </section>
        </div>

        {/* SIMO-ready Proposed Interbank Signal Format (ADR-008 Tier B) */}
        <SimoInterbankCard />
      </div>
    </main>
  );
}
