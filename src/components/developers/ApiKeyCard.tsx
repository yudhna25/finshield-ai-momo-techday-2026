'use client';

import { toast } from '@/components/shared/Toaster';
import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import {
  API_V1_RATE_LIMIT_PER_MIN,
  DEFAULT_SANDBOX_API_KEY,
} from '@/shared/constants';
import { maskSandboxKey } from './mask-key';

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
      toast('Đã sao chép');
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in restricted environments
    }
  };

  return (
    <section
      aria-labelledby="fs-key-h"
      className="rounded-[var(--fs-radius-card)] border border-[var(--fs-border-pale)] bg-[var(--fs-surface)] p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="fs-key-h" className="fs-measure">
            Khoá dùng thử (demo)
          </h2>
          {/* Hiển thị bản đã che; nút sao chép lấy khoá đầy đủ để chạy thử ngay. */}
          <code className="mt-2 block break-all font-mono text-[15px] font-semibold text-[var(--fs-ink-strong)]">
            {maskSandboxKey(DEFAULT_SANDBOX_API_KEY)}
          </code>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="pressable zen-focus inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-[var(--fs-radius-control)] border border-[var(--fs-border-strong)] px-3.5 text-[0.875rem] font-semibold text-[var(--fs-ink-strong)] hover:bg-[var(--fs-neutral-soft)]"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4 text-[var(--fs-brand-ink)]" aria-hidden="true" />
              Đã chép khoá
            </>
          ) : (
            <>
              <Copy className="h-4 w-4 text-[var(--fs-ink-muted)]" aria-hidden="true" />
              Sao chép khoá
            </>
          )}
        </button>
      </div>

      <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-[var(--fs-border-pale)] pt-3.5">
        <div>
          <dt className="text-[12.5px] text-[var(--fs-ink-muted)]">Header</dt>
          <dd className="mt-0.5 font-mono text-[13.5px] text-[var(--fs-ink-strong)]">x-api-key</dd>
        </div>
        <div>
          <dt className="text-[12.5px] text-[var(--fs-ink-muted)]">Hạn mức</dt>
          <dd className="fs-num mt-0.5 text-[13.5px] text-[var(--fs-ink-strong)]">{rateLimitPerMin} req/phút</dd>
        </div>
        <div>
          <dt className="text-[12.5px] text-[var(--fs-ink-muted)]">Đã gọi</dt>
          <dd className="fs-num mt-0.5 text-[13.5px] font-semibold text-[var(--fs-brand-ink)]" aria-live="polite">
            {requestCount}
          </dd>
        </div>
      </dl>
    </section>
  );
}
