'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Boxes, CheckCircle2, Lock, Zap } from 'lucide-react';
import { ApiKeyCard } from '@/components/developers/ApiKeyCard';
import { CodeSnippetsTabs } from '@/components/developers/CodeSnippetsTabs';
import { LiveApiPlayground } from '@/components/developers/LiveApiPlayground';
import { DEVELOPER_PLAYGROUND_PRESETS } from '@/components/developers/snippets';
import { API_V1_RATE_LIMIT_PER_MIN } from '@/shared/constants';

export default function DevelopersPortalPage() {
  const [payloadJson, setPayloadJson] = useState(
    DEVELOPER_PLAYGROUND_PRESETS[0].payloadJson,
  );
  const [requestCount, setRequestCount] = useState(0);
  const [rateLimitPerMin, setRateLimitPerMin] = useState(API_V1_RATE_LIMIT_PER_MIN);

  const loadKeyStats = useCallback(async () => {
    try {
      const res = await fetch('/api/ops/alerts', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.sandboxKeyStats) {
        setRequestCount(Number(data.sandboxKeyStats.requestCount ?? 0));
        setRateLimitPerMin(
          Number(data.sandboxKeyStats.rateLimitPerMin ?? API_V1_RATE_LIMIT_PER_MIN),
        );
      }
    } catch {
      // Non-blocking stats refresh
    }
  }, []);

  useEffect(() => {
    void loadKeyStats();
  }, [loadKeyStats]);

  return (
    <main className="min-h-[calc(100vh-3.75rem)] bg-[#090D16] text-slate-100">
      <div className="mx-auto max-w-6xl space-y-6 px-3 py-6 sm:px-6">
        {/* Hero Header */}
        <header className="rounded-2xl border border-slate-800/90 bg-gradient-to-br from-[#0F172A] via-[#101B30] to-[#090D16] p-6 shadow-xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] font-semibold text-emerald-300">
              <Boxes className="h-3.5 w-3.5" aria-hidden="true" />
              FinShield Public Shield API v1
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 font-mono text-[11px] text-cyan-300">
              <Zap className="h-3 w-3" aria-hidden="true" />
              Layer 1 Fast-Path &lt; 200ms
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-900 px-3 py-1 font-mono text-[11px] text-slate-300">
              <Lock className="h-3 w-3 text-amber-400" aria-hidden="true" />
              Zero-PII Audit Trail
            </span>
          </div>

          <h1 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Nhúng Lá chắn Chống Lừa đảo vào Ví Điện tử &amp; Ngân hàng chỉ với 1 REST Call
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-300">
            Endpoint <code className="font-mono text-emerald-300">POST /api/v1/shield/check</code> chia
            sẻ chung lõi 5 tầng với ứng dụng B2C <code className="font-mono text-cyan-300">/</code> và tự
            động thực thi mọi chính sách vừa được chuyên viên phê duyệt trên{' '}
            <code className="font-mono text-pink-300">/ops</code> mà không cần deploy lại hệ thống đối tác.
          </p>
        </header>

        {/* Sandbox API Key Card */}
        <ApiKeyCard requestCount={requestCount} rateLimitPerMin={rateLimitPerMin} />

        {/* Interactive Live Playground */}
        <LiveApiPlayground
          payloadJson={payloadJson}
          onPayloadChange={setPayloadJson}
          onRequestCompleted={() => void loadKeyStats()}
        />

        {/* Copy-paste Code Snippets */}
        <CodeSnippetsTabs payloadJson={payloadJson} />

        {/* Response Contract Reference */}
        <section className="rounded-2xl border border-slate-800/90 bg-[#0F172A]/85 p-5 shadow-xl">
          <h2 className="text-sm font-bold text-white">
            Hợp đồng Dữ liệu Phản hồi (<code className="font-mono text-cyan-300">ApiCheckResponse</code>)
          </h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 font-mono text-[11px] uppercase text-slate-400">
                <tr>
                  <th className="py-2 pr-4">Trường</th>
                  <th className="py-2 pr-4">Kiểu</th>
                  <th className="py-2">Ý nghĩa vận hành cho đối tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-slate-300">
                <tr>
                  <td className="py-2.5 pr-4 font-mono text-cyan-300">riskScore / riskLevel</td>
                  <td className="py-2.5 pr-4 font-mono text-slate-400">0..100 | SAFE..CRITICAL</td>
                  <td className="py-2.5">Điểm rủi ro tổng hợp từ Layer 1 xác định, Threat KB &amp; Vision AI.</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-mono text-cyan-300">recommendedAction</td>
                  <td className="py-2.5 pr-4 font-mono text-slate-400">PROCEED | COOLING_OFF_15S | REQUIRE_GUARDIAN_COSIGN | BLOCK_RECOMMENDED</td>
                  <td className="py-2.5">Hành động UI đề xuất ngay trước màn hình xác nhận OTP/sinh trắc học.</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-mono text-cyan-300">matchedPolicyIds</td>
                  <td className="py-2.5 pr-4 font-mono text-slate-400">string[]</td>
                  <td className="py-2.5">Danh sách luật nền hoặc luật vừa được chuyên viên duyệt trên <code className="font-mono">/ops</code> khớp giao dịch.</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-mono text-cyan-300">X-FinShield-Latency-Ms</td>
                  <td className="py-2.5 pr-4 font-mono text-slate-400">HTTP Header (ms)</td>
                  <td className="py-2.5">Độ trễ xử lý thực tế trên server để đo SLA tích hợp ví điện tử.</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex items-center gap-2 text-[11px] text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Mọi lượt gọi API v1 chỉ ghi log kiểm toán (audit_logs), không làm nhiễu hàng đợi cảnh báo B2C của /ops.
          </div>
        </section>
      </div>
    </main>
  );
}
