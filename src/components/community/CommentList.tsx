'use client';

import React from 'react';
import type { CommunityCommentView } from './community-client';
import { PENDING_COMMENT_LABEL, QUICK_REPLY_LABEL } from './community-copy';

function formatCommentTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export interface CommentListProps {
  comments: CommunityCommentView[];
}

/**
 * Danh sách bình luận phẳng (không trả lời lồng). Bình luận "Chờ duyệt" chỉ máy của
 * người viết thấy được (máy chủ đã lọc), nên hiện kèm nhãn chờ.
 */
export function CommentList({ comments }: CommentListProps) {
  if (comments.length === 0) {
    return <p className="text-base text-[var(--fs-ink-muted)]">Chưa có bình luận nào.</p>;
  }
  return (
    <ol className="grid grid-cols-1 gap-3">
      {comments.map((comment) => (
        <li key={comment.id} className="fs-rise rounded-[var(--fs-radius-card)] border border-[var(--fs-border-pale)] bg-[var(--fs-surface)] p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-base font-semibold text-[var(--fs-ink-muted)]">Khách</span>
            {comment.createdAt && (
              <time dateTime={comment.createdAt} className="text-base text-[var(--fs-ink-muted)]">
                {formatCommentTime(comment.createdAt)}
              </time>
            )}
            {comment.status === 'PENDING_REVIEW' && (
              <span className="inline-flex items-center rounded-full border border-[var(--fs-warn-border)] bg-[var(--fs-warn-soft)] px-2.5 py-1 text-base font-semibold text-[var(--fs-warn-ink)]">
                {PENDING_COMMENT_LABEL}
              </span>
            )}
          </div>
          <p className="mt-2 whitespace-pre-line text-base leading-relaxed text-[var(--fs-ink-base)]">
            {comment.quickReply ? QUICK_REPLY_LABEL[comment.quickReply] : comment.body}
          </p>
        </li>
      ))}
    </ol>
  );
}
