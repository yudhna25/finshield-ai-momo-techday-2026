'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import { ApiKeyCard } from '@/components/developers/ApiKeyCard';
import { CodeSnippetsTabs } from '@/components/developers/CodeSnippetsTabs';
import { LiveApiPlayground } from '@/components/developers/LiveApiPlayground';
import { SimoInterbankCard } from '@/components/developers/SimoInterbankCard';
import { DEVELOPER_PLAYGROUND_PRESETS } from '@/components/developers/snippets';
import { useFinShieldTheme } from '@/components/shared/ThemeProvider';
import { API_V1_RATE_LIMIT_PER_MIN } from '@/shared/constants';

const CONTRACT_ROWS: Array<{ field: string; type: string; meaning: React.ReactNode }> = [
  {
    field: 'riskScore / riskLevel',
    type: '0..100 · SAFE..CRITICAL',
    meaning: 'Điểm rủi ro tổng hợp từ lọc nhanh xác định, kho mẫu lừa đảo và Vision AI.',
  },
  {
    field: 'recommendedAction',
    type: 'PROCEED · COOLING_OFF_15S · REQUIRE_GUARDIAN_COSIGN · BLOCK_RECOMMENDED',
    meaning: 'Hành động giao diện đề xuất ngay trước màn xác nhận OTP / sinh trắc học.',
  },
  {
    field: 'matchedPolicyIds',
    type: 'string[]',
    meaning: (
      <>
        Luật nền hoặc luật vừa được chuyên viên duyệt trên <code className="font-mono">/ops</code> đã khớp giao dịch.
      </>
    ),
  },
  {
    field: 'X-FinShield-Latency-Ms',
    type: 'HTTP header',
    meaning: 'Độ trễ xử lý thực tế trên máy chủ để giám sát SLA tích hợp.',
  },
];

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
    <main className="min-h-[calc(100dvh-60px)] bg-[var(--fs-canvas)] text-[var(--fs-ink-strong)]">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <header className="grid gap-8 pb-8 pt-10 sm:pt-14 lg:grid-cols-[1.3fr_1fr] lg:items-end lg:gap-10 lg:pt-[72px]">
          <div>
            <h1 className="fs-display text-[clamp(36px,4.8vw,72px)] text-[var(--fs-ink-strong)]">
              Nhúng lá chắn vào ví và ngân hàng bằng một REST call.
            </h1>
            <p className="mt-4 max-w-[62ch] text-[16px] leading-relaxed text-[var(--fs-ink-muted)]">
              <code className="font-mono text-[0.92em] font-medium text-[var(--fs-brand-ink)]">POST /api/v1/shield/check</code>{' '}
              dùng chung lõi phân tích với ứng dụng người dùng; luật vừa được chuyên viên duyệt trên{' '}
              <code className="font-mono text-[0.92em] text-[var(--fs-ink-strong)]">/ops</code> tự áp dụng mà đối tác không
              cần deploy lại.
            </p>
            <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[13.5px] text-[var(--fs-ink-base)]">
              <li>
                Lọc nhanh tầng 1 <span className="fs-num text-[var(--fs-ink-strong)]">&lt; 200 ms</span>
              </li>
              <li>Nhật ký kiểm toán không chứa PII</li>
              <li>
                <Link
                  href="/trust"
                  className="zen-focus font-semibold text-[var(--fs-ink-strong)] underline decoration-[var(--fs-brand)] decoration-2 underline-offset-4 hover:decoration-[var(--fs-ink-strong)]"
                >
                  Trang minh bạch &amp; thông tin mô hình AI →
                </Link>
              </li>
            </ul>
          </div>

          <ApiKeyCard requestCount={requestCount} rateLimitPerMin={rateLimitPerMin} />
        </header>

        {/* Bàn thử API: soạn JSON → gửi request thật → xem phản hồi / giao diện đối tác */}
        <LiveApiPlayground
          payloadJson={payloadJson}
          onPayloadChange={setPayloadJson}
          onRequestCompleted={() => {
            markTourStep('api_v1_test');
            void loadKeyStats();
          }}
        />

        <div className="grid grid-cols-1 gap-12 pt-16 xl:grid-cols-12 xl:gap-10">
          <div className="min-w-0 xl:col-span-6">
            <CodeSnippetsTabs payloadJson={payloadJson} />
          </div>

          <section aria-labelledby="fs-contract-h" className="min-w-0 xl:col-span-6">
            <h2 id="fs-contract-h" className="fs-heading text-[22px] text-[var(--fs-ink-strong)]">
              Hợp đồng phản hồi <code className="font-mono text-[0.72em] font-medium text-[var(--fs-uv-ink)]">ApiCheckResponse</code>
            </h2>
            <p className="mt-1 text-[13.5px] text-[var(--fs-ink-muted)]">Các trường đối tác cần đọc để quyết định giao diện.</p>
            <table className="mt-4 w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[var(--fs-border-strong)]">
                  <th scope="col" className="fs-measure py-2.5 pr-3 font-medium">Trường</th>
                  <th scope="col" className="fs-measure hidden py-2.5 pr-3 font-medium sm:table-cell">Kiểu</th>
                  <th scope="col" className="fs-measure py-2.5 font-medium">Ý nghĩa với đối tác</th>
                </tr>
              </thead>
              <tbody>
                {CONTRACT_ROWS.map((row) => (
                  <tr key={row.field} className="border-b border-[var(--fs-border-pale)] align-top">
                    <td className="py-3.5 pr-3 font-mono text-[13.5px] font-semibold text-[var(--fs-ink-strong)] [overflow-wrap:anywhere] sm:whitespace-nowrap">
                      {row.field}
                    </td>
                    <td className="hidden py-3.5 pr-3 font-mono text-[12.5px] leading-relaxed text-[var(--fs-uv-ink)] break-words sm:table-cell">
                      {/* Mỗi giá trị enum một dòng để không gãy giữa từ. */}
                      {row.type.split(' · ').map((v) => (
                        <span key={v} className="block">{v}</span>
                      ))}
                    </td>
                    <td className="py-3.5 text-[14px] leading-relaxed text-[var(--fs-ink-base)]">{row.meaning}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-4 flex items-start gap-2 text-[13.5px] leading-relaxed text-[var(--fs-ink-muted)]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--fs-brand-ink)]" aria-hidden="true" />
              Mọi lượt gọi API v1 chỉ ghi nhật ký kiểm toán (audit_logs), không làm nhiễu hàng đợi cảnh báo của /ops.
            </p>
          </section>
        </div>

        {/* Định dạng tín hiệu liên ngân hàng đề xuất (SIMO-ready, chưa tích hợp — ADR-008 Tier B) */}
        <div className="pb-20 pt-16">
          <SimoInterbankCard />
        </div>
      </div>
    </main>
  );
}
