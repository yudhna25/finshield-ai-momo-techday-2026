'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import { haptic } from '@/components/shared/motion';
import { toast } from '@/components/shared/Toaster';
import { useDialogA11y } from '@/components/ops/useDialogA11y';
import { plainTypology } from '@/components/shared/plain-copy';
import { COMMUNITY_BODY_MAX, COMMUNITY_TITLE_MAX, SCAM_TYPOLOGY_LABELS_VI } from '@/shared/constants';
import type { ScamTypology } from '@/shared/types';
import {
  CommunityApiError,
  createCommunityPost,
  type CommunityFeedPost,
} from './community-client';
import { COMPOSER_PLACEHOLDER } from './community-copy';
import type { CommunityDraft } from './draft-from-verdict';

const PICKABLE_TYPOLOGIES: ScamTypology[] = (
  Object.keys(SCAM_TYPOLOGY_LABELS_VI) as ScamTypology[]
).filter((t) => t !== 'LEGITIMATE');

export interface PostComposerSheetProps {
  open: boolean;
  onClose: () => void;
  /** Nội dung điền sẵn (ví dụ từ màn kết quả kiểm tra). */
  prefill?: CommunityDraft | null;
  /** Bài vừa đăng thành công (UNVERIFIED hoặc PENDING_REVIEW). */
  onCreated?: (post: CommunityFeedPost) => void;
  /** verdictId của lần kiểm tra gốc, khi đăng từ màn kết quả. */
  sourceVerdictId?: string;
}

/**
 * Khung soạn bài cảnh báo: tiêu đề (120), kiểu lừa đảo bằng lời thường, số tài khoản / đường
 * link (không bắt buộc), lời kể (1000). Số tài khoản và số điện thoại được che trước khi đăng.
 */
export function PostComposerSheet({ open, onClose, prefill, onCreated, sourceVerdictId }: PostComposerSheetProps) {
  const ref = useRef<HTMLDivElement>(null);
  const submittingRef = useRef(false);

  const [title, setTitle] = useState('');
  const [typology, setTypology] = useState<ScamTypology | null>(null);
  const [account, setAccount] = useState('');
  const [url, setUrl] = useState('');
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  useDialogA11y(open, () => { if (!submittingRef.current) onClose(); }, ref);

  useEffect(() => {
    if (open) {
      setTitle((prefill?.title ?? '').slice(0, COMMUNITY_TITLE_MAX));
      setBody((prefill?.body ?? '').slice(0, COMMUNITY_BODY_MAX));
      setTypology(null);
      setAccount('');
      setUrl('');
      setError(null);
    }
  }, [open, prefill]);

  if (!open) return null;

  const canSubmit = title.trim().length > 0 && title.length <= COMMUNITY_TITLE_MAX
    && body.trim().length > 0 && body.length <= COMMUNITY_BODY_MAX && typology !== null && !submitting;

  const submit = async () => {
    if (!canSubmit || !typology || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setError(null);
    try {
      const post = await createCommunityPost({
        title: title.trim(),
        body: body.trim(),
        typology,
        ...(account.trim() ? { account: account.trim() } : {}),
        ...(url.trim() ? { url: url.trim() } : {}),
        ...(sourceVerdictId ? { sourceVerdictId } : {}),
      });
      // Hiệu ứng: nút thành ✓ "Đã đăng", rồi bài bay vào đầu bảng tin.
      haptic([12, 40, 20]);
      setDone(true);
      toast('Đã đăng cảnh báo');
      await new Promise((r) => setTimeout(r, 650));
      setDone(false);
      onCreated?.(post);
      onClose();
    } catch (err) {
      setError(err instanceof CommunityApiError ? err.message : 'Chưa đăng được bài. Vui lòng thử lại.');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/40 sm:items-center">
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="composer-title"
        tabIndex={-1}
        className="max-h-[92dvh] w-full max-w-[560px] overflow-y-auto rounded-t-[var(--fs-radius-card,16px)] bg-[var(--fs-surface)] p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-xl sm:rounded-[var(--fs-radius-card,16px)]"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="composer-title" className="fs-heading text-[1.25rem] text-[var(--fs-ink-strong)]">
              Đăng cảnh báo cho cộng đồng
            </h2>
            <p className="mt-1 text-base leading-relaxed text-[var(--fs-ink-muted)]">
              Bài được kiểm tra và che thông tin cá nhân trước khi đăng. Bài cần xem thêm sẽ mang nhãn “Chờ duyệt”, chỉ bạn thấy.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Đóng khung soạn bài"
            className="pressable zen-focus inline-flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center rounded-[var(--fs-radius-control)] text-[var(--fs-ink-muted)] hover:text-[var(--fs-ink-strong)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 grid gap-4">
          <label className="grid gap-2 text-base text-[var(--fs-ink-base)]">
            <span className="flex items-center justify-between">
              <span className="font-semibold text-[var(--fs-ink-strong)]">Tiêu đề</span>
              <span className="font-mono text-[12px] text-[var(--fs-ink-muted)]">
                {title.length}/{COMMUNITY_TITLE_MAX}
              </span>
            </span>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={COMMUNITY_TITLE_MAX}
              placeholder="Tóm tắt một câu, ví dụ: “Shipper” hỏi tiền cọc rồi biến mất"
              className="zen-focus min-h-[48px] w-full rounded-[var(--fs-radius-input)] border border-[var(--fs-border-strong)] bg-[var(--fs-surface)] px-3 text-base"
            />
          </label>

          <div className="grid gap-2">
            <span className="text-base font-semibold text-[var(--fs-ink-strong)]">Kiểu lừa đảo</span>
            <div role="group" aria-label="Chọn kiểu lừa đảo" className="flex flex-wrap gap-2">
              {PICKABLE_TYPOLOGIES.map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={typology === t}
                  onClick={() => setTypology(t)}
                  className={`pressable zen-focus min-h-[48px] rounded-[var(--fs-radius-control)] border px-4 py-2 text-base font-medium ${
                    typology === t
                      ? 'border-[var(--fs-border-active)] bg-[var(--fs-uv-soft)] text-[var(--fs-uv-ink)]'
                      : 'border-[var(--fs-border-strong)] bg-[var(--fs-surface)] text-[var(--fs-ink-base)] hover:bg-[var(--fs-surface-subtle)]'
                  }`}
                >
                  {plainTypology(SCAM_TYPOLOGY_LABELS_VI[t])}
                </button>
              ))}
            </div>
          </div>

          <label className="grid gap-2 text-base text-[var(--fs-ink-base)]">
            <span className="font-semibold text-[var(--fs-ink-strong)]">
              Số tài khoản nhận tiền <span className="font-normal text-[var(--fs-ink-muted)]">(không bắt buộc — hệ thống tự che)</span>
            </span>
            <input
              value={account}
              onChange={(event) => setAccount(event.target.value)}
              maxLength={64}
              inputMode="numeric"
              placeholder="Số tài khoản sẽ chỉ hiện bốn số cuối"
              className="zen-focus min-h-[48px] w-full rounded-[var(--fs-radius-input)] border border-[var(--fs-border-strong)] bg-[var(--fs-surface)] px-3 font-mono text-base"
            />
          </label>

          <label className="grid gap-2 text-base text-[var(--fs-ink-base)]">
            <span className="font-semibold text-[var(--fs-ink-strong)]">
              Đường link lừa đảo <span className="font-normal text-[var(--fs-ink-muted)]">(không bắt buộc)</span>
            </span>
            <input
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              maxLength={2048}
              inputMode="url"
              placeholder="Ví dụ: https://trang-la.vidu"
              className="zen-focus min-h-[48px] w-full rounded-[var(--fs-radius-input)] border border-[var(--fs-border-strong)] bg-[var(--fs-surface)] px-3 text-base"
            />
          </label>

          <label className="grid gap-2 text-base text-[var(--fs-ink-base)]">
            <span className="flex items-center justify-between">
              <span className="font-semibold text-[var(--fs-ink-strong)]">Lời kể của bạn</span>
              <span className="font-mono text-[12px] text-[var(--fs-ink-muted)]">
                {body.length}/{COMMUNITY_BODY_MAX}
              </span>
            </span>
            <textarea
              value={body}
              onChange={(event) => setBody(event.target.value)}
              maxLength={COMMUNITY_BODY_MAX}
              rows={6}
              placeholder={COMPOSER_PLACEHOLDER}
              className="zen-focus w-full rounded-[var(--fs-radius-input)] border border-[var(--fs-border-strong)] bg-[var(--fs-surface)] p-3 text-base leading-relaxed"
            />
          </label>

          {error && (
            <p role="alert" className="rounded-[var(--fs-radius-card)] border border-[var(--fs-warn-border)] bg-[var(--fs-warn-soft)] p-3 text-base text-[var(--fs-warn-ink)]">
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={() => void submit()}
            disabled={!canSubmit && !done}
            aria-busy={submitting}
            className="pressable zen-focus relative inline-flex min-h-[52px] items-center justify-center gap-2 overflow-hidden rounded-[var(--fs-radius-control)] bg-[var(--fs-brand)] px-5 py-3 text-base font-bold text-[var(--fs-on-brand)] hover:bg-[var(--fs-brand-hover)] disabled:opacity-50"
          >
            {submitting && !done && <span aria-hidden="true" className="fs-progress-fill absolute inset-y-0 left-0 w-full bg-[var(--fs-on-brand)] opacity-15" />}
            {done ? <Check className="fs-pop h-5 w-5" aria-hidden="true" /> : submitting ? <span aria-hidden="true" className="fs-spinner h-4 w-4 rounded-full border-2 border-current border-t-transparent" /> : null}
            <span className="relative">{done ? 'Đã đăng' : submitting ? 'Đang đăng…' : 'Đăng cảnh báo'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
