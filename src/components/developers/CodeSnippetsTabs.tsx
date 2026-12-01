'use client';

import { toast } from '@/components/shared/Toaster';
import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { DEFAULT_SANDBOX_API_KEY } from '@/shared/constants';
import { maskSandboxKey } from './mask-key';
import { buildApiSnippets } from './snippets';

type SnippetTab = 'curl' | 'typescript' | 'python';

interface CodeSnippetsTabsProps {
  payloadJson: string;
}

export function CodeSnippetsTabs({ payloadJson }: CodeSnippetsTabsProps) {
  const [origin, setOrigin] = useState('https://finshield-ai.vercel.app');
  const [tab, setTab] = useState<SnippetTab>('curl');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.origin) {
      setOrigin(window.location.origin);
    }
  }, []);

  const snippets = useMemo(
    () => buildApiSnippets(origin, DEFAULT_SANDBOX_API_KEY, payloadJson),
    [origin, payloadJson],
  );

  const activeCode = snippets[tab];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeCode);
      toast('Đã sao chép');
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <section aria-labelledby="fs-snip-h">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="fs-snip-h" className="fs-heading text-[22px] text-[var(--fs-ink-strong)]">
            Tích hợp một chạm
          </h2>
          <p className="mt-1 text-[13.5px] text-[var(--fs-ink-muted)]">Đồng bộ theo payload đang soạn ở trên.</p>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="inline-flex rounded-[var(--fs-radius-control)] border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] p-0.5">
            {(
              [
                ['curl', 'cURL'],
                ['typescript', 'TypeScript'],
                ['python', 'Python'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                aria-pressed={tab === id}
                className={`pressable zen-focus min-h-[44px] rounded-[8px] px-3 font-mono text-[0.8125rem] font-semibold ${
                  tab === id
                    ? 'bg-[var(--fs-neutral-solid)] text-[var(--fs-on-neutral)]'
                    : 'text-[var(--fs-ink-muted)] hover:text-[var(--fs-ink-strong)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="pressable zen-focus inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--fs-radius-control)] border border-[var(--fs-border-subtle)] bg-[var(--fs-surface-subtle)] px-3 text-[13px] font-semibold text-[var(--fs-ink-strong)] hover:bg-[var(--fs-neutral-soft-hover)]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[var(--fs-safe)]" aria-hidden="true" />
                Đã chép
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[var(--fs-ink-muted)]" aria-hidden="true" />
                Sao chép
              </>
            )}
          </button>
        </div>
      </div>

      <pre className="mt-3 overflow-x-auto rounded-[var(--fs-radius-input)] border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] p-4 font-mono text-[13px] leading-[1.7] text-[var(--fs-ink-base)]">
        {/* Hiển thị khoá đã che; nút Sao chép vẫn lấy đoạn code chạy được ngay. */}
        {activeCode.split(DEFAULT_SANDBOX_API_KEY).join(maskSandboxKey(DEFAULT_SANDBOX_API_KEY))}
      </pre>
    </section>
  );
}
