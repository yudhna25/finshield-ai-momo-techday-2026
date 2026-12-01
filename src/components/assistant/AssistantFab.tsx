'use client';

import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { Sparkles, X } from 'lucide-react';
import type { CommunityDraft } from '@/components/community/draft-from-verdict';
import { NUDGES, nudgeSchedule } from './nudges';
import { ASSISTANT_OPEN_EVENT } from '@/components/shared/AppShell';

const AssistantPanel = dynamic(() => import('./AssistantPanel'), { ssr: false });
const NUDGE_SESSION_KEY = 'finshield.assistantNudges.v1';
let session = { shownCount: 0, dismissed: false };

export default function AssistantFab({ disabled = false, onDraftToCommunity }: {
  disabled?: boolean; onDraftToCommunity: (draft: CommunityDraft) => void;
}) {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(true);
  const [ready, setReady] = useState(false);
  const [nudgeState, setNudgeState] = useState(session);
  const [bubble, setBubble] = useState<number | null>(null);
  const [retry, setRetry] = useState(0);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(media.matches);
    sync();
    media.addEventListener('change', sync);
    try {
      const raw = JSON.parse(window.sessionStorage.getItem(NUDGE_SESSION_KEY) ?? 'null') as unknown;
      if (raw && typeof raw === 'object' && 'shownCount' in raw && 'dismissed' in raw
        && Number.isInteger(raw.shownCount) && Number(raw.shownCount) >= 0 && typeof raw.dismissed === 'boolean') {
        session = { shownCount: Math.min(3, Number(raw.shownCount)), dismissed: raw.dismissed };
      }
    } catch { /* module memory retains session limits if storage is blocked */ }
    setNudgeState(session);
    setReady(true);
    return () => media.removeEventListener('change', sync);
  }, []);

  const save = (next: typeof session) => {
    session = next;
    setNudgeState(next);
    try { window.sessionStorage.setItem(NUDGE_SESSION_KEY, JSON.stringify(next)); } catch { /* no storage required */ }
  };

  useEffect(() => {
    if (!ready || disabled || open || reducedMotion || nudgeState.dismissed || bubble !== null) return;
    const schedule = nudgeSchedule({ reducedMotion, ...nudgeState });
    if (!schedule) return;
    const timer = window.setTimeout(() => {
      // Hidden tab or another dialog: wait another round instead of stalling the schedule for good.
      if (document.visibilityState !== 'visible' || document.querySelector('[aria-modal="true"]')) { setRetry((n) => n + 1); return; }
      setBubble(schedule.index);
      save({ ...nudgeState, shownCount: nudgeState.shownCount + 1 });
    }, schedule.delayMs);
    return () => window.clearTimeout(timer);
  }, [ready, disabled, open, reducedMotion, nudgeState, bubble, retry]);

  // Thanh trên (điện thoại) phát sự kiện mở trợ lý; `?tro-ly=1` mở ngay khi tới từ trang khác.
  useEffect(() => {
    if (disabled) return;
    const onOpen = (event: Event) => {
      event.preventDefault();
      setBubble(null);
      setLoaded(true);
      setOpen(true);
    };
    window.addEventListener(ASSISTANT_OPEN_EVENT, onOpen);
    const url = new URL(window.location.href);
    if (url.searchParams.get('tro-ly') === '1') {
      url.searchParams.delete('tro-ly');
      window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
      setLoaded(true);
      setOpen(true);
    }
    return () => window.removeEventListener(ASSISTANT_OPEN_EVENT, onOpen);
  }, [disabled]);

  useEffect(() => {
    if (bubble === null) return;
    const timer = window.setTimeout(() => setBubble(null), 6000);
    return () => window.clearTimeout(timer);
  }, [bubble]);

  if (disabled) return null;
  return <>
    <div className={`${open ? 'hidden' : 'flex'} fixed right-3 top-[calc(64px+env(safe-area-inset-top))] z-50 max-w-[calc(100vw-1.5rem)] flex-col items-end gap-3 lg:bottom-6 lg:right-6 lg:top-auto lg:flex-col-reverse`}>
      {bubble !== null && !reducedMotion && <div className="flex max-w-[320px] items-start rounded-[var(--fs-radius-card)] border border-[var(--fs-border-strong)] bg-[var(--fs-surface)] p-2 text-base text-[var(--fs-ink-strong)] shadow-lg">
        <button type="button" onClick={() => { setBubble(null); save({ ...nudgeState, dismissed: true }); setLoaded(true); setOpen(true); }} className="zen-focus min-h-[48px] rounded-[var(--fs-radius-control)] px-3 py-2 text-left text-base">{NUDGES[bubble]}</button>
        <button type="button" aria-label="Tắt gợi ý trợ lý trong phiên này" onClick={() => { setBubble(null); save({ ...nudgeState, dismissed: true }); }} className="zen-focus flex min-h-[48px] min-w-[48px] items-center justify-center rounded-[var(--fs-radius-control)]"><X className="h-5 w-5" aria-hidden="true" /></button>
      </div>}
      <button ref={triggerRef} type="button" aria-label="Mở trợ lý FinShield" aria-haspopup="dialog" aria-expanded={open} aria-controls={loaded ? 'assistant-panel' : undefined}
        onClick={() => { setBubble(null); save({ ...nudgeState, dismissed: true }); setLoaded(true); setOpen(true); }}
        className="pressable zen-focus hidden h-12 items-center justify-center gap-2 rounded-full bg-[var(--fs-brand)] px-4 text-[15px] font-bold text-[var(--fs-on-brand)] shadow-lg hover:bg-[var(--fs-brand-hover)] lg:inline-flex">
        <Sparkles className="h-5 w-5 shrink-0" aria-hidden="true" />
        <span aria-hidden="true">Trợ lý AI</span>
      </button>
    </div>
    {loaded && <AssistantPanel open={open} onClose={() => setOpen(false)} onDraftToCommunity={onDraftToCommunity} returnFocusRef={triggerRef} />}
  </>;
}
