'use client';

import React, { useEffect, useRef, useState } from 'react';
import { CornerDownRight, MessageCircle, SmilePlus } from 'lucide-react';
import { BURST_VECTORS, haptic } from '@/components/shared/motion';
import { toast } from '@/components/shared/Toaster';
import { COMMENT_MAX } from '@/shared/constants';
import type { CommentReaction } from '@/shared/types';
import { addComment, toggleReaction, type CommunityCommentView } from './community-client';
import { QUICK_REPLY_LABEL } from './community-copy';

const EMOJI: Record<CommentReaction, { char: string; label: string }> = {
  LIKE: { char: '👍', label: 'Thích' },
  LOVE: { char: '❤️', label: 'Thương' },
  WOW: { char: '😮', label: 'Bất ngờ' },
  SAD: { char: '😢', label: 'Buồn' },
  ANGRY: { char: '😡', label: 'Phẫn nộ' },
  PRAY: { char: '🙏', label: 'Cảm ơn' },
};
const EMOJI_KEYS = Object.keys(EMOJI) as CommentReaction[];

function formatCommentTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

/** Màu ổn định theo mã ẩn danh, để nhận ra cùng một người trong một chuỗi trả lời. */
function Avatar({ tag, small }: { tag?: string; small?: boolean }) {
  const hue = tag ? Number.parseInt(tag, 16) % 360 : 0;
  return (
    <span aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-mono font-bold text-white ${small ? 'h-7 w-7 text-[0.625rem]' : 'h-9 w-9 text-[0.6875rem]'}`}
      style={{ background: tag ? `hsl(${hue} 55% 42%)` : 'var(--fs-ink-muted)' }}>
      {tag?.slice(0, 2) ?? '?'}
    </span>
  );
}

function authorName(comment: CommunityCommentView) {
  return comment.authorTag ? `Ẩn danh #${comment.authorTag}` : 'Người dùng ẩn danh';
}

function CommentItem({ comment, canInteract, reply, flash, onReply }: {
  comment: CommunityCommentView;
  canInteract: boolean;
  reply?: boolean;
  flash?: boolean;
  onReply?: () => void;
}) {
  const [counts, setCounts] = useState(comment.reactions ?? {});
  const [mine, setMine] = useState<Set<CommentReaction>>(() => new Set(comment.myReactions ?? []));
  const [fx, setFx] = useState<{ emoji: CommentReaction; key: number } | null>(null);
  const [picker, setPicker] = useState(false);
  const pending = useRef(false);
  const pickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!picker) return;
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent ? event.key === 'Escape' : !pickerRef.current?.contains(event.target as Node)) setPicker(false);
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', close); };
  }, [picker]);

  const react = async (emoji: CommentReaction) => {
    setPicker(false);
    if (!canInteract || pending.current) return;
    pending.current = true;
    const on = !mine.has(emoji);
    const before = { counts, mine };
    const nextMine = new Set(mine);
    if (on) nextMine.add(emoji); else nextMine.delete(emoji);
    setMine(nextMine);
    setCounts({ ...counts, [emoji]: Math.max(0, (counts[emoji] ?? 0) + (on ? 1 : -1)) });
    if (on) { setFx({ emoji, key: Date.now() }); haptic([8, 30, 14]); } else haptic(6);
    try {
      setCounts(await toggleReaction(comment.id, emoji));
    } catch (err) {
      setCounts(before.counts);
      setMine(before.mine);
      toast(err instanceof Error ? err.message : 'Chưa thả được cảm xúc. Vui lòng thử lại.');
    } finally {
      pending.current = false;
    }
  };

  const shown = EMOJI_KEYS.filter((key) => (counts[key] ?? 0) > 0);
  const text = comment.quickReply ? QUICK_REPLY_LABEL[comment.quickReply] : comment.body;

  return (
    <div className="flex gap-2.5">
      <Avatar tag={comment.authorTag} small={reply} />
      <div className="min-w-0 flex-1">
        <div
          onDoubleClick={() => { if (canInteract && !mine.has('LOVE')) void react('LOVE'); }}
          title={canInteract ? 'Bấm đúp để thả ❤️' : undefined}
          className={`relative rounded-[var(--fs-radius-card)] border border-[var(--fs-border-pale)] bg-[var(--fs-surface)] px-3.5 py-2.5 ${flash ? 'fs-flash-new' : ''}`}>
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-[0.9375rem] font-semibold text-[var(--fs-ink-strong)]">{authorName(comment)}</span>
            {comment.createdAt && (
              <time dateTime={comment.createdAt} className="text-[0.8125rem] text-[var(--fs-ink-muted)]">{formatCommentTime(comment.createdAt)}</time>
            )}
          </div>
          <p className="mt-1 whitespace-pre-line break-words text-base leading-relaxed text-[var(--fs-ink-base)]">{text}</p>
          {fx && (
            <span key={fx.key} className="fs-float-up" aria-hidden="true" onAnimationEnd={() => setFx(null)}>{EMOJI[fx.emoji].char}</span>
          )}
        </div>

        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          {shown.map((key) => {
            const active = mine.has(key);
            return (
              <button key={key} type="button" disabled={!canInteract} onClick={() => void react(key)}
                aria-pressed={active} aria-label={`${EMOJI[key].label}, ${counts[key]} lượt`}
                className={`pressable zen-focus relative inline-flex min-h-8 items-center gap-1 rounded-full border px-2.5 text-[0.875rem] transition-colors ${
                  active
                    ? 'border-[var(--fs-ink-strong)] bg-[var(--fs-surface-elevated)] font-semibold text-[var(--fs-ink-strong)]'
                    : 'border-[var(--fs-border-subtle)] text-[var(--fs-ink-base)] hover:border-[var(--fs-ink-strong)] hover:bg-[var(--fs-surface-subtle)]'
                }`}>
                <span key={fx?.emoji === key ? fx.key : 'still'} className={fx?.emoji === key ? 'fs-pop inline-block' : 'inline-block'}>{EMOJI[key].char}</span>
                <span key={counts[key]} className="fs-count-up font-mono">{counts[key]}</span>
                {fx?.emoji === key && BURST_VECTORS.map(([dx, dy], i) => (
                  <span key={`${fx.key}-${i}`} className="fs-burst-dot text-[var(--fs-warn-solid)]"
                    style={{ ['--dx' as string]: `${dx}px`, ['--dy' as string]: `${dy}px` } as React.CSSProperties} />
                ))}
              </button>
            );
          })}

          {canInteract && (
            <div ref={pickerRef} className="relative">
              <button type="button" onClick={() => setPicker((v) => !v)} aria-expanded={picker} aria-label="Thả cảm xúc"
                className="pressable zen-focus group inline-flex min-h-8 items-center gap-1 rounded-full px-2.5 text-[0.875rem] font-semibold text-[var(--fs-ink-muted)] transition-colors hover:bg-[var(--fs-surface-subtle)] hover:text-[var(--fs-ink-strong)]">
                <SmilePlus className="h-4 w-4 transition-transform duration-200 group-hover:rotate-12 group-hover:scale-110" aria-hidden="true" />
                {shown.length === 0 && 'Cảm xúc'}
              </button>
              {picker && (
                <div role="menu" aria-label="Chọn cảm xúc"
                  className="fs-picker-in absolute bottom-full left-0 z-20 mb-2 flex gap-0.5 rounded-full border border-[var(--fs-border-subtle)] bg-[var(--fs-surface)] p-1.5 shadow-lg">
                  {EMOJI_KEYS.map((key, i) => (
                    <span key={key} className="fs-emoji-in" style={{ animationDelay: `${i * 35}ms` }}>
                      <button type="button" role="menuitem" onClick={() => void react(key)} aria-label={EMOJI[key].label} title={EMOJI[key].label}
                        className={`zen-focus group relative flex h-10 w-10 items-center justify-center rounded-full ${mine.has(key) ? 'bg-[var(--fs-surface-elevated)]' : ''}`}>
                        <span className="text-[1.5rem] leading-none transition-transform duration-200 [transition-timing-function:var(--fs-ease-spring)] group-hover:-translate-y-1.5 group-hover:scale-[1.45] group-active:scale-90">
                          {EMOJI[key].char}
                        </span>
                        <span className="pointer-events-none absolute -top-7 whitespace-nowrap rounded-md bg-[var(--fs-ink-strong)] px-1.5 py-0.5 text-[0.6875rem] font-semibold text-[var(--fs-canvas)] opacity-0 transition-opacity group-hover:opacity-100">
                          {EMOJI[key].label}
                        </span>
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {canInteract && onReply && (
            <button type="button" onClick={onReply}
              className="pressable zen-focus group inline-flex min-h-8 items-center gap-1 rounded-full px-2.5 text-[0.875rem] font-semibold text-[var(--fs-ink-muted)] transition-colors hover:bg-[var(--fs-surface-subtle)] hover:text-[var(--fs-ink-strong)]">
              <MessageCircle className="h-4 w-4 transition-transform duration-200 group-hover:-rotate-12" aria-hidden="true" /> Trả lời
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function ReplyBox({ postId, parent, onCancel, onPosted }: {
  postId: string;
  parent: CommunityCommentView;
  onCancel: () => void;
  onPosted: (id: string) => void;
}) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const send = async () => {
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setError(null);
    try {
      const created = await addComment(postId, { body, parentId: parent.parentId ?? parent.id });
      haptic(12);
      toast('Đã gửi trả lời');
      onPosted(created.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Chưa gửi được trả lời. Vui lòng thử lại.');
      setSending(false);
    }
  };
  return (
    <div className="fs-rise mt-2 grid gap-2 rounded-[var(--fs-radius-card)] border-2 border-[var(--fs-ink-strong)] bg-[var(--fs-surface)] p-3">
      <span className="inline-flex items-center gap-1.5 text-[0.875rem] font-semibold text-[var(--fs-ink-muted)]">
        <CornerDownRight className="h-4 w-4" aria-hidden="true" /> Trả lời {authorName(parent)}
      </span>
      <label className="sr-only" htmlFor={`reply-${parent.id}`}>Nội dung trả lời</label>
      <textarea id={`reply-${parent.id}`} autoFocus value={text} maxLength={COMMENT_MAX} rows={2}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => { if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) void send(); if (event.key === 'Escape') onCancel(); }}
        placeholder="Viết trả lời…"
        className="zen-focus w-full rounded-[var(--fs-radius-input)] border border-[var(--fs-border-strong)] bg-[var(--fs-surface)] p-2.5 text-base leading-relaxed" />
      {error && <p role="alert" className="text-[0.9375rem] text-[var(--fs-danger-ink)]">{error}</p>}
      <div className="flex items-center justify-end gap-2">
        <span className="mr-auto font-mono text-[12px] text-[var(--fs-ink-muted)]">{text.length}/{COMMENT_MAX}</span>
        <button type="button" onClick={onCancel} disabled={sending}
          className="pressable zen-focus min-h-10 rounded-[var(--fs-radius-control)] px-3 text-[0.9375rem] font-semibold text-[var(--fs-ink-muted)] hover:bg-[var(--fs-surface-subtle)] hover:text-[var(--fs-ink-strong)]">Hủy</button>
        <button type="button" onClick={() => void send()} disabled={!text.trim() || sending}
          className="pressable zen-focus min-h-10 rounded-[var(--fs-radius-control)] bg-[var(--fs-ink-strong)] px-4 text-[0.9375rem] font-semibold text-[var(--fs-canvas)] hover:opacity-90 disabled:opacity-40">
          {sending ? 'AI đang kiểm tra…' : 'Gửi'}
        </button>
      </div>
    </div>
  );
}

export interface CommentListProps {
  comments: CommunityCommentView[];
  postId?: string;
  /** Bài đang công khai: cho thả cảm xúc và trả lời. */
  canInteract?: boolean;
  /** Gọi sau khi gửi trả lời để tải lại danh sách. */
  onReplied?: () => void;
}

/** Bình luận kèm trả lời một cấp và cảm xúc. Bình luận đã qua lớp lọc AI lúc gửi. */
export function CommentList({ comments, postId, canInteract = false, onReplied }: CommentListProps) {
  const [replyTo, setReplyTo] = useState<CommunityCommentView | null>(null);
  const [flashId, setFlashId] = useState<string | null>(null);
  if (comments.length === 0) {
    return <p className="text-base text-[var(--fs-ink-muted)]">Chưa có bình luận nào. Hãy là người đầu tiên chia sẻ.</p>;
  }
  const ids = new Set(comments.map((c) => c.id));
  const roots = comments.filter((c) => !c.parentId || !ids.has(c.parentId));
  const repliesOf = (id: string) => comments.filter((c) => c.parentId === id);
  const interact = canInteract && Boolean(postId);

  return (
    <ol className="grid grid-cols-1 gap-3">
      {roots.map((root) => {
        const replies = repliesOf(root.id);
        const replyingHere = replyTo && (replyTo.id === root.id || replyTo.parentId === root.id);
        return (
          <li key={root.id} className="fs-rise">
            <CommentItem comment={root} canInteract={interact} flash={flashId === root.id} onReply={() => setReplyTo(root)} />
            {(replies.length > 0 || replyingHere) && (
              <ol className="ml-[18px] mt-2 grid gap-2 border-l-2 border-[var(--fs-border-pale)] pl-3">
                {replies.map((reply) => (
                  <li key={reply.id} className="fs-rise">
                    <CommentItem comment={reply} canInteract={interact} reply flash={flashId === reply.id} onReply={() => setReplyTo(reply)} />
                  </li>
                ))}
                {replyingHere && postId && (
                  <li>
                    <ReplyBox key={replyTo.id} postId={postId} parent={replyTo} onCancel={() => setReplyTo(null)}
                      onPosted={(id) => { setReplyTo(null); setFlashId(id); onReplied?.(); }} />
                  </li>
                )}
              </ol>
            )}
          </li>
        );
      })}
    </ol>
  );
}
