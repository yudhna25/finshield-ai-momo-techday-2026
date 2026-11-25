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
      // Ignore clipboard failures in restricted contexts
    }
  };

  return (
    <section className="rounded-2xl border border-slate-800/90 bg-[#0F172A]/85 p-5 shadow-xl backdrop-blur">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
        <div className="flex items-center gap-2">
          <Code2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          <h2 className="text-sm font-bold text-white">
            Mẫu Tích hợp 1 Chạm (Tự điền URL đang chạy)
          </h2>
        </div>

        <div className="flex items-center gap-1.5">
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
              className={`rounded-lg px-3 py-1 font-mono text-xs font-semibold transition ${
                tab === id
                  ? 'bg-slate-700 text-white ring-1 ring-slate-600'
                  : 'bg-[#090D16] text-slate-400 hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}

          <button
            type="button"
            onClick={handleCopy}
            className="ml-2 inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1 text-xs font-semibold text-white hover:bg-slate-700"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                Đã sao chép
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
                Copy
              </>
            )}
          </button>
        </div>
      </div>

      <pre className="mt-3.5 overflow-x-auto rounded-xl border border-slate-800 bg-[#090D16] p-4 font-mono text-xs leading-relaxed text-slate-200">
        {activeCode}
      </pre>
    </section>
  );
}
