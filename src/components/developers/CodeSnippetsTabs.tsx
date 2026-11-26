'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Check, Code2, Copy } from 'lucide-react';
import { DEFAULT_SANDBOX_API_KEY } from '@/shared/constants';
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
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <section className="zen-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--fs-border-pale)] pb-3">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[var(--fs-safe-soft)] text-[var(--fs-safe)]">
            <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <h2 className="text-[13px] font-semibold tracking-[-0.015em] text-[var(--fs-ink-strong)]">
            Snippet Tích hợp 1 Chạm (Đồng bộ theo Payload)
          </h2>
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
                className={`pressable zen-focus rounded-[8px] px-2.5 py-1 font-mono text-[11px] font-semibold ${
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
            className="pressable zen-focus inline-flex h-7 items-center gap-1.5 rounded-[var(--fs-radius-control)] border border-[var(--fs-border-subtle)] bg-[var(--fs-surface-subtle)] px-2.5 text-[11px] font-semibold text-[var(--fs-ink-strong)] hover:bg-[var(--fs-neutral-soft-hover)]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[var(--fs-safe)]" aria-hidden="true" />
                Đã chép
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[var(--fs-ink-muted)]" aria-hidden="true" />
                Copy
              </>
            )}
          </button>
        </div>
      </div>

      <pre className="mt-3 overflow-x-auto rounded-[var(--fs-radius-input)] border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] p-3.5 font-mono text-[11.5px] leading-[1.65] text-[var(--fs-ink-base)]">
        {activeCode}
      </pre>
    </section>
  );
}
