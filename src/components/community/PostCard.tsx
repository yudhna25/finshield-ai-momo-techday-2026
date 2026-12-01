'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { BadgeCheck, Bookmark, Check, Flag, Hand, MessageCircle, Repeat2, Send } from 'lucide-react';
import { plainTypology } from '@/components/shared/plain-copy';
import { BURST_VECTORS, haptic } from '@/components/shared/motion';
import { toast } from '@/components/shared/Toaster';
import { SCAM_TYPOLOGY_LABELS_VI } from '@/shared/constants';
import type { CommunityFeedPost } from './community-client';
import { recordInterest } from './device-profile';
import { FlagPostSheet, hasFlagged } from './FlagPostSheet';
import { usePostReaction } from './post-reaction';
import {
  AGREED_LABEL,
  AGREE_LABEL,
  PENDING_NOTE,
  REJECT_REASON_LABEL,
  SEED_LABEL,
  SEVERITY_LABEL,
  SEVERITY_TONE,
  STATUS_LABEL,
} from './community-copy';

/** "3 giờ", "2 ngày" như Threads; quá 7 ngày thì ghi ngày. */
export function formatRelative(iso: string, now = Date.now()): string {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return '';
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 60) return 'vừa xong';
  if (s < 3600) return `${Math.floor(s / 60)} phút`;
  if (s < 86400) return `${Math.floor(s / 3600)} giờ`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)} ngày`;
  return new Date(t).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
}

const SAVED_KEY = 'finshield.savedPosts.v1';
function readSaved(): Set<string> {
  try { return new Set(JSON.parse(window.localStorage.getItem(SAVED_KEY) ?? '[]') as string[]); } catch { return new Set(); }
}

export interface PostCardProps {
  post: CommunityFeedPost;
  /** false: chỉ hiện số đồng tình, không có nút (mặc định true). */
  interactive?: boolean;
  /** Bài của chính máy này đang chờ duyệt — hiện ghi chú riêng. */
  ownPending?: boolean;
  detail?: boolean;
  /** Thứ tự trong bảng tin, để bài hiện lần lượt. */
  index?: number;
}

/** Thẻ bài kiểu Threads (redesign 30/11): avatar ẩn danh · ✓ xác minh · chữ phụ xám · hàng nút có hiệu ứng. */
export function PostCard({ post, interactive = true, ownPending = false, detail = false, index = 0 }: PostCardProps) {
  const typologyLabel = plainTypology(SCAM_TYPOLOGY_LABELS_VI[post.typology]);
  const Heading = detail ? 'h1' : 'h3';
  const publicPost = post.status === 'UNVERIFIED' || post.status === 'VERIFIED';
  const verified = post.status === 'VERIFIED';
  const author = post.isSeed ? 'FinShield' : post.authorTag ? `Ẩn danh #${post.authorTag}` : 'Người dùng ẩn danh';
  const { reaction, count, busy, toggleAgree, toggleRepost } = usePostReaction(post.id, post.reportCount, toast);
  const agreed = reaction !== 'none';
  const reposted = reaction === 'reposted';
  const [burst, setBurst] = useState(0);
  const [repostBurst, setRepostBurst] = useState(0);
  const [saved, setSaved] = useState(false);
  const [shared, setShared] = useState(false);
  const [flagOpen, setFlagOpen] = useState(false);
  const [flagged, setFlagged] = useState(false);
  const severity = post.severity ?? 'WARNING';
  const imageCount = post.imageCount ?? 0;

  React.useEffect(() => { setSaved(readSaved().has(post.id)); setFlagged(hasFlagged(post.id)); }, [post.id]);

  const canReact = interactive && publicPost && !ownPending;
  const agree = () => {
    if (!canReact || busy) return;
    if (agreed) { haptic(6); toggleAgree(); return; }
    haptic([12, 30, 12]);
    setBurst((n) => n + 1);
    recordInterest(post.typology);
    toggleAgree();
  };
  const repost = () => {
    if (!canReact || busy) return;
    if (reposted) { haptic(6); toggleRepost(); toast('Đã huỷ đăng lại'); return; }
    haptic([10, 40, 10, 40, 16]);
    setRepostBurst((n) => n + 1);
    recordInterest(post.typology);
    toggleRepost();
    toast('Đã đăng lại. Tính 1 lượt đồng tình');
  };
  const toggleSave = () => {
    haptic(saved ? 6 : [8, 24, 8]);
    const next = readSaved();
    if (next.has(post.id)) next.delete(post.id); else next.add(post.id);
    try { window.localStorage.setItem(SAVED_KEY, JSON.stringify([...next])); } catch { /* bộ nhớ bị chặn */ }
    setSaved(next.has(post.id));
  };
  const share = async () => {
    haptic(8);
    const url = `${window.location.origin}/bai/${post.id}`;
    try {
      if (navigator.share) await navigator.share({ title: post.title, url });
      else await navigator.clipboard.writeText(url);
      setShared(true);
      if (!navigator.share) toast('Đã sao chép liên kết');
      window.setTimeout(() => setShared(false), 1600);
    } catch { /* người dùng huỷ chia sẻ */ }
  };

  // Hẹp hơn trên điện thoại để cả 6 nút (kể cả Báo cáo) nằm một hàng ở màn 375px.
  const action = 'pressable zen-focus group relative inline-flex min-h-[44px] min-w-[40px] items-center justify-center gap-1.5 rounded-full px-1.5 sm:min-w-[44px] sm:px-2.5 text-[0.9375rem] text-[var(--fs-ink-base)] hover:bg-[var(--fs-neutral-soft)] hover:text-[var(--fs-ink-strong)]';

  return (
    <article
      data-post-id={post.id}
      className={`fs-rise flex min-w-0 flex-wrap gap-3 border-b border-[var(--fs-border-pale)] px-4 py-4 [overflow-wrap:anywhere] ${detail ? '' : 'transition-colors hover:bg-[var(--fs-neutral-soft)]'}`}
      style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}
    >
      {reposted && (
        <p key={repostBurst} className="fs-rise -mb-1 -mt-1 flex basis-full items-center gap-1.5 pl-[3.25rem] text-[0.8125rem] font-semibold text-[var(--fs-ink-subtle)]">
          <Repeat2 className="h-3.5 w-3.5" aria-hidden="true" /> Bạn đã đăng lại
        </p>
      )}
      <span aria-hidden="true" className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[0.9375rem] font-bold ${post.isSeed ? 'bg-[var(--fs-ink-strong)] text-[var(--fs-canvas)]' : 'bg-[var(--fs-surface-elevated)] text-[var(--fs-ink-strong)]'}`}>
        {post.isSeed ? 'F' : typologyLabel.trim().charAt(0).toUpperCase() || '?'}
      </span>

      <div className="min-w-0 flex-1 basis-0">
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[0.9375rem]">
          <span className="font-bold text-[var(--fs-ink-strong)]">{author}</span>
          {verified && (
            <span className="inline-flex items-center gap-1 text-[var(--fs-ink-strong)]" title={STATUS_LABEL.VERIFIED}>
              <BadgeCheck className="h-[17px] w-[17px]" fill="currentColor" stroke="var(--fs-canvas)" aria-hidden="true" />
              <span className="sr-only">{STATUS_LABEL.VERIFIED}</span>
            </span>
          )}
          {post.createdAt && (
            <time dateTime={post.createdAt} className="text-[var(--fs-ink-subtle)]">{formatRelative(post.createdAt)}</time>
          )}
        </div>
        <p className="text-[0.8125rem] text-[var(--fs-ink-subtle)]">
          <span className={`mr-1.5 inline-block rounded-full border px-2 py-px align-[1px] text-[0.75rem] font-semibold ${SEVERITY_TONE[severity]}`}>
            {SEVERITY_LABEL[severity]}
          </span>
          {post.isSeed && <>{SEED_LABEL}, số liệu mô phỏng · </>}
          {typologyLabel}
          {!publicPost && <> · {STATUS_LABEL[post.status]}</>}
          {post.status === 'UNVERIFIED' && <> · {STATUS_LABEL.UNVERIFIED}</>}
        </p>

        <Heading className="mt-1.5 text-base font-semibold leading-snug text-[var(--fs-ink-strong)]">
          {detail ? post.title : <Link href={`/bai/${post.id}`} className="zen-focus hover:underline hover:underline-offset-4">{post.title}</Link>}
        </Heading>
        <p className="mt-1 whitespace-pre-line text-[0.9375rem] leading-relaxed text-[var(--fs-ink-base)]">
          {!detail && post.body.length > 240 ? `${post.body.slice(0, 240)}…` : post.body}
        </p>

        {(post.maskedAccount || post.domainNormalized) && (
          <div className="mt-3 grid gap-1 rounded-[var(--fs-radius-card-sm)] border border-[var(--fs-border-subtle)] px-3 py-2.5 text-[0.875rem] text-[var(--fs-ink-muted)]">
            {post.maskedAccount && <span>Số tài khoản nhận tiền: <span className="font-mono text-[var(--fs-ink-strong)]">{post.maskedAccount}</span></span>}
            {post.domainNormalized && <span>Trang web: <span className="font-mono text-[var(--fs-ink-strong)]">{post.domainNormalized}</span></span>}
          </div>
        )}

        {/* Ảnh hiện đủ khung ngay (không cắt): 1 ảnh theo tỉ lệ gốc; nhiều ảnh thì một dải vuốt ngang cùng chiều cao, như Threads. */}
        {imageCount === 1 && publicPost && (
          <a href={`/api/community/posts/${post.id}/images/0`} target="_blank" rel="noopener noreferrer"
            className="zen-focus mt-3 block w-fit max-w-full overflow-hidden rounded-[var(--fs-radius-card-sm)] border border-[var(--fs-border-subtle)]">
            <img src={`/api/community/posts/${post.id}/images/0`} alt="Ảnh của bài" loading="lazy"
              className="block h-auto max-h-[min(75vh,640px)] w-auto max-w-full" />
          </a>
        )}
        {imageCount > 1 && publicPost && (
          <div className="mt-3 flex snap-x snap-mandatory gap-1.5 overflow-x-auto overscroll-x-contain pb-1" aria-label={`${imageCount} ảnh, vuốt ngang để xem`}>
            {Array.from({ length: imageCount }, (_, i) => (
              <a key={i} href={`/api/community/posts/${post.id}/images/${i}`} target="_blank" rel="noopener noreferrer"
                className="zen-focus block h-[min(56vh,380px)] min-w-[96px] shrink-0 snap-start overflow-hidden rounded-[var(--fs-radius-card-sm)] border border-[var(--fs-border-subtle)] bg-[var(--fs-surface-subtle)]">
                <img src={`/api/community/posts/${post.id}/images/${i}`} alt={`Ảnh ${i + 1}/${imageCount} của bài`} loading="lazy"
                  className="block h-full w-auto max-w-[80vw] object-contain" />
              </a>
            ))}
          </div>
        )}
        {imageCount > 0 && !publicPost && (
          <p className="mt-3 text-[0.875rem] text-[var(--fs-ink-muted)]">{imageCount} ảnh đính kèm, chỉ hiện sau khi chuyên viên duyệt.</p>
        )}

        {ownPending && (
          <p className="mt-3 rounded-[var(--fs-radius-card-sm)] border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] p-3 text-[0.9375rem] text-[var(--fs-ink-muted)]">{PENDING_NOTE}</p>
        )}
        {post.status === 'REJECTED' && post.rejectReason && (
          <p className="mt-3 text-[0.9375rem] text-[var(--fs-ink-muted)]">Lý do: {REJECT_REASON_LABEL[post.rejectReason]}</p>
        )}

        <div className="-ml-1.5 mt-2 flex items-center gap-0.5 sm:-ml-2.5 sm:gap-1">
          {canReact && (
            <button
              type="button"
              onClick={agree}
              aria-pressed={agreed}
              aria-label={`${agreed ? AGREED_LABEL : AGREE_LABEL}, ${count} lượt${agreed ? '. Bấm để huỷ' : ''}`}
              className={`${action} ${agreed ? 'font-bold text-[var(--fs-ink-strong)]' : ''}`}
            >
              <span className={`relative -m-1 inline-flex rounded-full p-1 transition-colors ${agreed ? 'bg-[var(--fs-neutral-soft-hover)]' : ''}`}>
                {/* Không tô đặc: icon Hand vẽ bằng nét, tô đặc sẽ lấp khe ngón thành "nắm đấm". */}
                <Hand key={`${burst}-${agreed}`} className={`h-[20px] w-[20px] ${burst && agreed ? 'fs-wave' : agreed ? '' : burst ? 'fs-drop' : ''}`} strokeWidth={agreed ? 2.6 : 2} aria-hidden="true" />
                {burst > 0 && agreed && <span key={`r${burst}`} className="fs-ripple" aria-hidden="true" />}
                {burst > 0 && agreed && BURST_VECTORS.map(([dx, dy], i) => (
                  <span key={`${burst}-${i}`} className="fs-burst-dot" style={{ ['--dx' as string]: `${dx}px`, ['--dy' as string]: `${dy}px` } as React.CSSProperties} />
                ))}
              </span>
              <span key={count} className="fs-count-up font-mono text-[0.875rem]">{count}</span>
            </button>
          )}
          <Link href={detail ? '#binh-luan' : `/bai/${post.id}#binh-luan`} aria-label={`Bình luận, ${post.commentCount}`} className={action}>
            <MessageCircle className="h-[20px] w-[20px] transition-transform group-hover:-rotate-6" aria-hidden="true" />
            <span className="font-mono text-[0.875rem]">{post.commentCount}</span>
          </Link>
          {canReact && (
            <button
              type="button"
              onClick={repost}
              aria-pressed={reposted}
              aria-label={reposted ? 'Huỷ đăng lại' : 'Đăng lại (tính 1 lượt đồng tình)'}
              className={`${action} ${reposted ? 'text-[var(--fs-ink-strong)]' : ''}`}
            >
              <span className={`relative -m-1 inline-flex rounded-full p-1 transition-colors ${reposted ? 'bg-[var(--fs-neutral-soft-hover)]' : ''}`}>
                <Repeat2 key={`${repostBurst}-${reposted}`} className={`h-[20px] w-[20px] ${repostBurst && reposted ? 'fs-spin-once' : ''}`} strokeWidth={reposted ? 2.6 : 2} aria-hidden="true" />
                {repostBurst > 0 && reposted && <span key={`r${repostBurst}`} className="fs-ripple" aria-hidden="true" />}
              </span>
            </button>
          )}
          {publicPost && (
            <button type="button" onClick={() => void share()} aria-label={shared ? 'Đã sao chép liên kết' : 'Chia sẻ bài này'} className={action}>
              {shared ? <Check className="h-[20px] w-[20px] fs-pop" aria-hidden="true" /> : <Send className="h-[19px] w-[19px] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />}
            </button>
          )}
          <button type="button" onClick={toggleSave} aria-pressed={saved} aria-label={saved ? 'Bỏ lưu bài' : 'Lưu bài'} className={action}>
            <Bookmark key={saved ? 'on' : 'off'} className={`h-[19px] w-[19px] ${saved ? 'fs-bookmark-drop' : ''}`} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
          </button>
          {canReact && (
            <button type="button" onClick={() => { if (!flagged) setFlagOpen(true); else toast('Bạn đã báo cáo bài này rồi'); }}
              aria-label={flagged ? 'Đã báo cáo bài này' : 'Báo cáo vi phạm'} title={flagged ? 'Đã báo cáo' : 'Báo cáo vi phạm'}
              className={`${action} ml-auto ${flagged ? 'text-[var(--fs-danger-ink)]' : 'hover:text-[var(--fs-danger-ink)]'}`}>
              <Flag className="h-[18px] w-[18px]" fill={flagged ? 'currentColor' : 'none'} aria-hidden="true" />
            </button>
          )}
        </div>
        {flagOpen && <FlagPostSheet postId={post.id} onClose={() => setFlagOpen(false)} onFlagged={() => setFlagged(true)} />}
        {!canReact && <p className="mt-1 text-[0.875rem] text-[var(--fs-ink-muted)]">{count} lượt đồng tình</p>}
      </div>
    </article>
  );
}
