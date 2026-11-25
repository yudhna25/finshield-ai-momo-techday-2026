'use client';

import React, { useState } from 'react';
import { Check, Copy, Gauge, KeyRound, ShieldCheck } from 'lucide-react';
import {
  API_V1_RATE_LIMIT_PER_MIN,
  DEFAULT_SANDBOX_API_KEY,
} from '@/shared/constants';

interface ApiKeyCardProps {
  requestCount: number;
  rateLimitPerMin?: number;
}

export function ApiKeyCard({
  requestCount,
  rateLimitPerMin = API_V1_RATE_LIMIT_PER_MIN,
}: ApiKeyCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(DEFAULT_SANDBOX_API_KEY);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in restricted environments
    }
  };

  return (
    <section className="rounded-2xl border border-slate-800/90 bg-[#0F172A]/85 p-5 shadow-xl backdrop-blur">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10">
            <KeyRound className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white">Sandbox API Key (Dùng thử ngay)</h2>
            <p className="text-xs text-slate-400">
              Cấp sẵn cho Ban Giám khảo &amp; đối tác Fintech — chỉ cần gửi header{' '}
              <code className="font-mono text-cyan-300">x-api-key</code>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#090D16] px-2.5 py-1 text-slate-300">
            <Gauge className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            Hạn mức: <strong className="text-white">{rateLimitPerMin} req/phút</strong>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Đã gọi thật: <strong>{requestCount}</strong> lượt
          </span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#090D16] px-3.5 py-2.5">
        <code className="break-all font-mono text-xs text-emerald-300 sm:text-sm">
          {DEFAULT_SANDBOX_API_KEY}
        </code>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-700"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              Đã chép Key
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
              Sao chép Key
            </>
          )}
        </button>
      </div>
    </section>
  );
}
