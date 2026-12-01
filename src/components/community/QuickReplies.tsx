'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { QuickReplyCode } from '@/shared/types';
import { addComment, CommunityApiError } from './community-client';
import { haptic } from '@/components/shared/motion';
import { toast } from '@/components/shared/Toaster';
import { QUICK_REPLY_LABEL } from './community-copy';

const QUICK_REPLY_ORDER: QuickReplyCode[] = ['SAME_CALL', 'SAME_MESSAGE', 'ALMOST_LOST', 'LOST_MONEY', 'THANKS'];

export interface QuickRepliesProps {
  postId: string;
  /** Gọi sau khi gửi thành công (trang chi tiết tải lại bài và bình luận). */
  onSent?: (code: QuickReplyCode) => void;
  onUnavailable?: () => void;
  onError?: () => void;
  disabled?: boolean;
}

/**
 * Trả lời nhanh một chạm — câu có sẵn, không cần AI lọc; các câu kiểu "cũng gặp"
 * đồng thời được máy chủ tính là một lượt Đồng tình nếu máy này chưa đồng tình.
 */
export function QuickReplies({ postId, onSent, onUnavailable, onError, disabled = false }: QuickRepliesProps) {
  const sendingRef = useRef(false);
  const [sending, setSending] = useState<QuickReplyCode | null>(null);
  const [error, setError] = useState<string | null>(null);
  const revision = useRef(0);
  useEffect(() => {
    revision.current++;
    sendingRef.current = false;
    setSending(null); setError(null);
    return () => { revision.current++; };
  }, [postId]);

  const send = async (code: QuickReplyCode) => {
    if (sendingRef.current || disabled) return;
    sendingRef.current = true;
    const id = revision.current;
    setSending(code);
    setError(null);
    try {
      await addComment(postId, { quickReply: code });
      if (id !== revision.current) return;
      haptic(12);
      toast('Đã gửi phản hồi');
      onSent?.(code);
    } catch (err) {
      if (id !== revision.current) return;
      if (err instanceof CommunityApiError && err.status === 404) { onUnavailable?.(); return; }
      onError?.();
      setError(err instanceof Error ? err.message : 'Chưa gửi được. Vui lòng thử lại.');
    } finally {
      if (id === revision.current) { sendingRef.current = false; setSending(null); }
    }
  };

  return (
    <div className="grid gap-2">
      <div role="group" aria-label="Trả lời nhanh" className="flex flex-wrap gap-2">
        {QUICK_REPLY_ORDER.map((code) => (
          <button
            key={code}
            type="button"
            onClick={() => void send(code)}
            disabled={disabled || sending !== null}
            className="pressable zen-focus inline-flex min-h-[48px] items-center rounded-[var(--fs-radius-control)] border border-[var(--fs-border-strong)] bg-[var(--fs-surface)] px-4 py-2 text-base font-medium text-[var(--fs-ink-strong)] hover:bg-[var(--fs-surface-subtle)] disabled:opacity-55"
          >
            {sending === code ? 'Đang gửi…' : QUICK_REPLY_LABEL[code]}
          </button>
        ))}
      </div>
      {error && (
        <p role="alert" className="text-base text-[var(--fs-ink-base)]">{error}</p>
      )}
    </div>
  );
}
