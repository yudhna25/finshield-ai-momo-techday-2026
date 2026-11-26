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
    <section className="zen-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--fs-safe-soft)] text-[var(--fs-safe)]">
            <KeyRound className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-[13.5px] font-semibold tracking-[-0.015em] text-[var(--fs-ink-strong)]">
              Sandbox API Key (Dùng thử trực tiếp)
            </h2>
            <p className="text-xs text-[var(--fs-ink-muted)]">
              Gửi qua header <code className="font-mono text-[var(--fs-info-ink)]">x-api-key</code> cho mọi request kiểm định
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-[var(--fs-radius-input)] border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] px-3 py-1.5">
            <code className="break-all font-mono text-xs font-medium text-[var(--fs-safe-ink)]">
              {DEFAULT_SANDBOX_API_KEY}
            </code>
            <button
              type="button"
              onClick={handleCopy}
              className="pressable zen-focus inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-[var(--fs-border-subtle)] bg-[var(--fs-surface)] px-2.5 text-[11px] font-semibold text-[var(--fs-ink-strong)] hover:border-[var(--fs-border-strong)]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[var(--fs-safe)]" aria-hidden="true" />
                  Đã chép
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[var(--fs-ink-muted)]" aria-hidden="true" />
                  Copy Key
                </>
              )}
            </button>
          </div>

          <span className="inline-flex h-8 items-center gap-1.5 rounded-[var(--fs-radius-control)] border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] px-2.5 font-mono text-[11px] tabular-nums text-[var(--fs-ink-base)]">
            <Gauge className="h-3.5 w-3.5 text-[var(--fs-warn)]" aria-hidden="true" />
            {rateLimitPerMin} req/p
          </span>

          <span className="inline-flex h-8 items-center gap-1.5 rounded-[var(--fs-radius-control)] border border-[var(--fs-safe-border)] bg-[var(--fs-safe-soft)] px-2.5 font-mono text-[11px] font-semibold tabular-nums text-[var(--fs-safe-ink)]">
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--fs-safe)]" aria-hidden="true" />
            Đã gọi: {requestCount}
          </span>
        </div>
      </div>
    </section>
  );
}
