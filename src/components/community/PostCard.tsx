'use client';

import React from 'react';
import Link from 'next/link';
import { MessageSquare, ThumbsUp } from 'lucide-react';
import { plainTypology } from '@/components/shared/plain-copy';
import { SCAM_TYPOLOGY_LABELS_VI } from '@/shared/constants';
import type { CommunityFeedPost } from './community-client';
import {
  AGREED_LABEL,
  AGREE_LABEL,
  PENDING_NOTE,
  REJECT_REASON_LABEL,
  SEED_LABEL,
  STATUS_LABEL,
} from './community-copy';

function formatPostTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

const STATUS_CHIP_CLASS: Record<string, string> = {
  UNVERIFIED: 'border-[var(--fs-warn-border)] bg-[var(--fs-warn-soft)] text-[var(--fs-warn-ink)]',
  VERIFIED: 'border-[var(--fs-safe-border)] bg-[var(--fs-safe-soft)] text-[var(--fs-safe-ink)]',
  PENDING_REVIEW: 'border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] text-[var(--fs-ink-muted)]',
  REJECTED: 'border-[var(--fs-danger-border,var(--fs-warn-border))] text-[var(--fs-danger,var(--fs-warn-ink))]',
  HIDDEN: 'border-[var(--fs-border-strong)] text-[var(--fs-ink-muted)]',
};

export interface PostCardProps {
  post: CommunityFeedPost;
  /** Máy này đã bấm Đồng tình bài này. */
  agreed: boolean;
  /** Đang chờ máy chủ xác nhận lượt đồng tình. */
  agreeing?: boolean;
  onAgree?: () => void;
  /** Bài của chính máy này đang chờ duyệt — hiện ghi chú riêng. */
  ownPending?: boolean;
  detail?: boolean;
}

export function PostCard({ post, agreed, agreeing = false, onAgree, ownPending = false, detail = false }: PostCardProps) {
  const typologyLabel = plainTypology(SCAM_TYPOLOGY_LABELS_VI[post.typology]);
  const Heading = detail ? 'h1' : 'h3';
  const publicPost = post.status === 'UNVERIFIED' || post.status === 'VERIFIED';
  return (
    <article data-post-id={post.id} className="zen-card min-w-0 p-4 [overflow-wrap:anywhere] sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`inline-flex min-h-[32px] items-center rounded-full border px-3 text-[13px] font-semibold ${STATUS_CHIP_CLASS[post.status] ?? STATUS_CHIP_CLASS.UNVERIFIED}`}
        >
          {STATUS_LABEL[post.status]}
        </span>
        {post.isSeed && (
          <span className="inline-flex min-h-[32px] items-center rounded-full border border-[var(--fs-border-strong)] px-3 text-[13px] font-semibold text-[var(--fs-ink-muted)]">
            {SEED_LABEL}
          </span>
        )}
        <span className="text-[13.5px] font-medium text-[var(--fs-ink-muted)]">{typologyLabel}</span>
        {post.createdAt && (
          <time dateTime={post.createdAt} className="ml-auto text-[13px] text-[var(--fs-ink-muted)]">
            {formatPostTime(post.createdAt)}
          </time>
        )}
      </div>

      <Heading className="fs-heading mt-3 text-[1.125rem] leading-snug text-[var(--fs-ink-strong)]">
        {detail ? post.title : <Link href={`/bai/${post.id}`} className="zen-focus inline-flex min-h-[48px] items-center hover:underline hover:underline-offset-4">
          {post.title}
        </Link>}
      </Heading>
      <p className="mt-2 whitespace-pre-line text-base leading-relaxed text-[var(--fs-ink-base)]">
        {!detail && post.body.length > 240 ? `${post.body.slice(0, 240)}…` : post.body}
      </p>

      {(post.maskedAccount || post.domainNormalized) && (
        <div className="mt-3 grid gap-1 text-base text-[var(--fs-ink-muted)]">
          {post.maskedAccount && (
            <span>
              Số tài khoản nhận tiền: <span className="font-mono">{post.maskedAccount}</span>
            </span>
          )}
          {post.domainNormalized && (
            <span>
              Trang web: <span className="font-mono">{post.domainNormalized}</span>
            </span>
          )}
        </div>
      )}

      {ownPending && (
        <p className="mt-3 rounded-[var(--fs-radius-card)] border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] p-3 text-base text-[var(--fs-ink-muted)]">
          {PENDING_NOTE}
        </p>
      )}

      {post.status === 'REJECTED' && post.rejectReason && (
        <p className="mt-3 text-base text-[var(--fs-ink-muted)]">Lý do: {REJECT_REASON_LABEL[post.rejectReason]}</p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {onAgree && publicPost && (
          <button
            type="button"
            onClick={onAgree}
            disabled={agreed || agreeing || ownPending}
            aria-pressed={agreed}
            aria-label={agreed ? AGREED_LABEL : `${AGREE_LABEL} — ${post.reportCount} lượt`}
            className={`pressable zen-focus inline-flex min-h-[48px] items-center gap-2 rounded-[var(--fs-radius-control)] border px-4 text-base font-semibold disabled:opacity-60 ${
              agreed
                ? 'border-[var(--fs-border-active)] bg-[var(--fs-uv-soft)] text-[var(--fs-uv-ink)]'
                : 'border-[var(--fs-border-strong)] bg-[var(--fs-surface)] text-[var(--fs-ink-strong)] hover:bg-[var(--fs-surface-subtle)]'
            }`}
          >
            <ThumbsUp className="h-[18px] w-[18px]" aria-hidden="true" />
            <span>{agreed ? AGREED_LABEL : AGREE_LABEL}</span>
            <span className="font-mono text-[14px]">{post.reportCount}</span>
          </button>
        )}
        <Link
          href={detail ? '#binh-luan' : `/bai/${post.id}`}
          className="zen-focus inline-flex min-h-[48px] items-center gap-2 rounded-[var(--fs-radius-control)] px-3 text-base font-medium text-[var(--fs-brand-ink)] hover:underline hover:underline-offset-4"
        >
          <MessageSquare className="h-[18px] w-[18px]" aria-hidden="true" />
          <span>Bình luận</span>
          <span className="font-mono text-[14px]">{post.commentCount}</span>
        </Link>
      </div>
      {!onAgree && <p className="mt-2 text-base text-[var(--fs-ink-muted)]">{post.reportCount} lượt đồng tình</p>}
    </article>
  );
}
