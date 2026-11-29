import React from 'react';
import { AI_SUMMARY_LABEL, AI_SUMMARY_NOTE, validateSummaryCopy } from './community-copy';

export function AISummarySlot({ summary }: { summary?: string }) {
  const text = validateSummaryCopy(summary);
  if (!text) return null;
  return (
    <section aria-label={AI_SUMMARY_LABEL} className="zen-card mt-5 p-4 sm:p-5">
      <p className="text-base font-semibold text-[var(--fs-ink-muted)]">{AI_SUMMARY_LABEL} · {AI_SUMMARY_NOTE}</p>
      <p className="mt-2 whitespace-pre-line text-base leading-relaxed text-[var(--fs-ink-base)]">{text}</p>
    </section>
  );
}
