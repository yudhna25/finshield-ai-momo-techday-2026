'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, ImagePlus, X } from 'lucide-react';
import { haptic } from '@/components/shared/motion';
import { toast } from '@/components/shared/Toaster';
import { useDialogA11y } from '@/components/ops/useDialogA11y';
import { plainTypology } from '@/components/shared/plain-copy';
import {
  COMMUNITY_BODY_MAX, COMMUNITY_IMAGE_MAX_CHARS, COMMUNITY_IMAGES_MAX, COMMUNITY_IMAGES_TOTAL_CHARS, COMMUNITY_TITLE_MAX, SCAM_TYPOLOGY_LABELS_VI,
} from '@/shared/constants';
import type { PostSeverity, ScamTypology } from '@/shared/types';
import {
  CommunityApiError,
  createCommunityPost,
  type CommunityFeedPost,
} from './community-client';
import { COMPOSER_PLACEHOLDER, SEVERITY_HINT, SEVERITY_LABEL, SEVERITY_TONE } from './community-copy';
import type { CommunityDraft } from './draft-from-verdict';

const PICKABLE_TYPOLOGIES: ScamTypology[] = (
  Object.keys(SCAM_TYPOLOGY_LABELS_VI) as ScamTypology[]
).filter((t) => t !== 'LEGITIMATE');

const SEVERITIES: PostSeverity[] = ['DISCUSSION', 'WARNING', 'SERIOUS'];

/** Nén về JPEG ≤1280px ngay trên máy; vẽ lại qua canvas cũng xoá EXIF (vị trí GPS, máy chụp). */
async function toJpegDataUrl(source: ImageBitmapSource, maxChars = COMMUNITY_IMAGE_MAX_CHARS): Promise<string> {
  const bitmap = await createImageBitmap(source);
  try {
    for (const side of [1280, 960, 720, 540]) {
      const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('canvas');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.82, 0.68, 0.52, 0.4]) {
        const url = canvas.toDataURL('image/jpeg', quality);
        if (url.length <= maxChars) return url;
      }
    }
  } finally {
    bitmap.close();
  }
  throw new Error('too large');
}

/** Nhiều ảnh thì mỗi ảnh nhỏ lại cho tổng vừa một yêu cầu; ảnh đã đủ nhỏ giữ nguyên. */
async function fitImagesToBudget(urls: string[]): Promise<string[]> {
  const each = Math.min(COMMUNITY_IMAGE_MAX_CHARS, Math.floor(COMMUNITY_IMAGES_TOTAL_CHARS / Math.max(urls.length, 1)));
  return Promise.all(urls.map(async (url) => {
    if (url.length <= each) return url;
    const img = new Image();
    img.src = url;
    await img.decode();
    return toJpegDataUrl(img, each);
  }));
}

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
  const [severity, setSeverity] = useState<PostSeverity>('WARNING');
  const [images, setImages] = useState<string[]>([]);
  const [imageBusy, setImageBusy] = useState(false);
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
      setSeverity('WARNING');
      setImages([]);
      setError(null);
    }
  }, [open, prefill]);

  const addImages = async (files: FileList | null) => {
    const picked = Array.from(files ?? []).slice(0, COMMUNITY_IMAGES_MAX - images.length);
    if (!picked.length) return;
    setImageBusy(true);
    setError(null);
    try {
      const next = await Promise.all(picked.map((file) => toJpegDataUrl(file)));
      setImages((prev) => [...prev, ...next].slice(0, COMMUNITY_IMAGES_MAX));
    } catch {
      setError('Không đọc được ảnh này. Hãy thử ảnh JPG, PNG hoặc WebP khác.');
    } finally {
      setImageBusy(false);
    }
  };

  if (!open) return null;

  const canSubmit = title.trim().length > 0 && title.length <= COMMUNITY_TITLE_MAX
    && body.trim().length > 0 && body.length <= COMMUNITY_BODY_MAX && typology !== null && !submitting && !imageBusy;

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
        severity,
        images: await fitImagesToBudget(images),
      });
      // Hiệu ứng: nút thành ✓ "Đã đăng", rồi bài bay vào đầu bảng tin.
      haptic([12, 40, 20]);
      setDone(true);
      toast(post.status === 'PENDING_REVIEW' ? 'Đã gửi bài, chuyên viên sẽ xem trước khi hiện công khai' : 'Đã đăng bài');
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
          <div className="grid gap-2">
            <span className="text-base font-semibold text-[var(--fs-ink-strong)]">Mức độ</span>
            <div role="radiogroup" aria-label="Chọn mức độ" className="grid grid-cols-3 gap-2">
              {SEVERITIES.map((level) => (
                <button
                  key={level}
                  type="button"
                  role="radio"
                  aria-checked={severity === level}
                  onClick={() => setSeverity(level)}
                  className={`pressable zen-focus grid min-h-[60px] content-center gap-0.5 rounded-[var(--fs-radius-control)] border-2 px-2 py-2 text-left transition-colors ${
                    severity === level
                      ? SEVERITY_TONE[level].replace(/border-\[[^\]]+\]/, '') + ' border-current'
                      : 'border-[var(--fs-border-subtle)] text-[var(--fs-ink-base)] hover:border-[var(--fs-border-strong)] hover:bg-[var(--fs-surface-subtle)]'
                  }`}
                >
                  <span className="text-[0.9375rem] font-bold">{SEVERITY_LABEL[level]}</span>
                  <span className="text-[0.75rem] leading-snug opacity-80">{SEVERITY_HINT[level]}</span>
                </button>
              ))}
            </div>
          </div>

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
              Số tài khoản nhận tiền <span className="font-normal text-[var(--fs-ink-muted)]">(không bắt buộc, hệ thống tự che)</span>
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

          <div className="grid gap-2">
            <span className="text-base font-semibold text-[var(--fs-ink-strong)]">
              Ảnh chụp màn hình <span className="font-normal text-[var(--fs-ink-muted)]">(không bắt buộc, tối đa {COMMUNITY_IMAGES_MAX} ảnh)</span>
            </span>
            <div className="flex flex-wrap gap-2">
              {images.map((src, i) => (
                <div key={i} className="relative h-20 w-20 overflow-hidden rounded-[var(--fs-radius-card-sm)] border border-[var(--fs-border-subtle)]">
                  <img src={src} alt={`Ảnh ${i + 1}`} className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setImages((prev) => prev.filter((_, k) => k !== i))}
                    aria-label={`Bỏ ảnh ${i + 1}`}
                    className="pressable zen-focus absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white hover:bg-black"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
              {images.length < COMMUNITY_IMAGES_MAX && (
                <label className={`pressable flex h-20 w-20 focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--fs-ink-strong)] cursor-pointer flex-col items-center justify-center gap-1 rounded-[var(--fs-radius-card-sm)] border-2 border-dashed border-[var(--fs-border-strong)] text-[0.75rem] text-[var(--fs-ink-muted)] hover:border-[var(--fs-ink-strong)] hover:text-[var(--fs-ink-strong)] ${imageBusy ? 'opacity-50' : ''}`}>
                  <ImagePlus className="h-5 w-5" aria-hidden="true" />
                  {imageBusy ? 'Đang nén…' : 'Thêm ảnh'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    disabled={imageBusy}
                    className="sr-only"
                    onChange={(event) => { void addImages(event.target.files); event.target.value = ''; }}
                  />
                </label>
              )}
            </div>
            {images.length > 0 && (
              <p className="text-[0.875rem] text-[var(--fs-ink-muted)]">
                Bài có ảnh sẽ được chuyên viên xem trước khi hiện công khai, để tránh lộ tên, số điện thoại hay số tài khoản trong ảnh.
              </p>
            )}
          </div>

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
