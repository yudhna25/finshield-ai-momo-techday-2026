'use client';

import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { toast } from '@/components/shared/Toaster';
import { useDialogA11y } from '@/components/ops/useDialogA11y';
import type { FlagReason } from '@/shared/types';
import { CommunityApiError, flagPost } from './community-client';
import { FLAG_REASON_LABEL } from './community-copy';

const FLAGGED_KEY = 'finshield.flaggedPosts.v1';

export function hasFlagged(postId: string): boolean {
  try { return (JSON.parse(window.localStorage.getItem(FLAGGED_KEY) ?? '[]') as string[]).includes(postId); } catch { return false; }
}

function rememberFlag(postId: string) {
  try {
    const ids = JSON.parse(window.localStorage.getItem(FLAGGED_KEY) ?? '[]') as string[];
    window.localStorage.setItem(FLAGGED_KEY, JSON.stringify([...new Set([...ids, postId])].slice(-500)));
  } catch { /* bộ nhớ bị chặn */ }
}

/** Báo cáo vi phạm: chọn một lý do. Đủ 5 máy báo cáo thì bài tạm ẩn chờ chuyên viên. */
export function FlagPostSheet({ postId, onClose, onFlagged }: { postId: string; onClose: () => void; onFlagged: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [reason, setReason] = useState<FlagReason | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useDialogA11y(true, () => { if (!busy) onClose(); }, ref);

  const submit = async () => {
    if (!reason || busy) return;
    setBusy(true);
    setError(null);
    try {
      const { held } = await flagPost(postId, reason);
      rememberFlag(postId);
      toast(held ? 'Đã báo cáo. Bài tạm ẩn để chuyên viên xem lại' : 'Đã gửi báo cáo. Chuyên viên sẽ xem xét');
      onFlagged();
      onClose();
    } catch (err) {
      if (err instanceof CommunityApiError && err.status === 409) { rememberFlag(postId); onFlagged(); }
      setError(err instanceof CommunityApiError ? err.message : 'Chưa gửi được báo cáo. Vui lòng thử lại.');
    } finally {
      setBusy(false);
    }
  };

  // Portal: thẻ bài có transform (hiệu ứng hiện lên) nên `fixed` bên trong sẽ bị kẹt và bị bài sau đè lên.
  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/40 sm:items-center" onClick={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}>
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby="flag-title" tabIndex={-1}
        className="w-full max-w-[440px] rounded-t-[var(--fs-radius-card,16px)] bg-[var(--fs-surface)] p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-xl sm:rounded-[var(--fs-radius-card,16px)]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="flag-title" className="fs-heading text-[1.25rem] text-[var(--fs-ink-strong)]">Báo cáo bài viết</h2>
            <p className="mt-1 text-[0.9375rem] text-[var(--fs-ink-muted)]">Chuyên viên sẽ xem lại. Người đăng không biết ai báo cáo.</p>
          </div>
          <button type="button" onClick={onClose} disabled={busy} aria-label="Đóng"
            className="pressable zen-focus inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[var(--fs-ink-muted)] hover:bg-[var(--fs-neutral-soft)] hover:text-[var(--fs-ink-strong)]">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div role="radiogroup" aria-label="Lý do báo cáo" className="mt-4 grid gap-2">
          {(Object.keys(FLAG_REASON_LABEL) as FlagReason[]).map((key) => (
            <button key={key} type="button" role="radio" aria-checked={reason === key} onClick={() => setReason(key)}
              className={`pressable zen-focus min-h-[48px] rounded-[var(--fs-radius-control)] border-2 px-4 text-left text-base transition-colors ${
                reason === key
                  ? 'border-[var(--fs-ink-strong)] bg-[var(--fs-ink-strong)] font-semibold text-[var(--fs-canvas)]'
                  : 'border-[var(--fs-border-subtle)] text-[var(--fs-ink-base)] hover:border-[var(--fs-ink-strong)] hover:bg-[var(--fs-surface-subtle)]'
              }`}>
              {FLAG_REASON_LABEL[key]}
            </button>
          ))}
        </div>
        {error && <p role="alert" className="mt-3 text-[0.9375rem] text-[var(--fs-danger-ink)]">{error}</p>}
        <button type="button" onClick={() => void submit()} disabled={!reason || busy}
          className="pressable zen-focus mt-4 inline-flex min-h-[52px] w-full items-center justify-center rounded-[var(--fs-radius-control)] bg-[var(--fs-danger)] px-5 text-base font-bold text-[var(--fs-canvas)] hover:bg-[var(--fs-danger-hover)] disabled:opacity-40">
          {busy ? 'Đang gửi…' : 'Gửi báo cáo'}
        </button>
      </div>
    </div>,
    document.body,
  );
}
