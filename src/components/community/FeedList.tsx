'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { CommunityFeedPost } from './community-client';
import { EMPTY_FEED_TEXT } from './community-copy';
import { markSeen } from './device-profile';
import { PostCard } from './PostCard';

export interface FeedListProps {
  posts: CommunityFeedPost[];
  loading: boolean;
  error?: string;
  onCompose: () => void;
  onRetry?: () => void;
  /** Bài của chính máy này đang chờ duyệt (vừa đăng) — ghim lên đầu, chỉ máy này thấy. */
  heldPost?: CommunityFeedPost | null;
}

/** Bảng tin: đánh dấu đã xem khi bài hiện ra. Đồng tình/Đăng lại do từng PostCard tự lo (post-reaction.ts). */
export function FeedList({ posts, loading, error, onCompose, onRetry, heldPost }: FeedListProps) {
  const [items, setItems] = useState<CommunityFeedPost[]>(posts);
  const listRef = useRef<HTMLDivElement>(null);
  const seenMarkedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    setItems(posts);
  }, [posts]);

  useEffect(() => {
    if (!listRef.current || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const id = (entry.target as HTMLElement).dataset.postId;
        if (entry.isIntersecting && id && !seenMarkedRef.current.has(id)) {
          seenMarkedRef.current.add(id);
          markSeen(id);
          observer.unobserve(entry.target);
        }
      }
    }, { threshold: 0.2 });
    listRef.current.querySelectorAll('[data-post-id]').forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [items, loading, error, heldPost]);

  if (loading) {
    return (
      <div role="status" aria-label="Đang tải bảng tin" className="grid grid-cols-1">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex gap-3 border-b border-[var(--fs-border-pale)] px-4 py-4" aria-hidden="true">
            <span className="fs-skeleton h-10 w-10 shrink-0 rounded-full" />
            <div className="grid flex-1 gap-2">
              <span className="fs-skeleton h-3.5 w-1/3 rounded-full" />
              <span className="fs-skeleton h-3.5 w-11/12 rounded-full" />
              <span className="fs-skeleton h-3.5 w-3/4 rounded-full" />
            </div>
          </div>
        ))}
        <span className="sr-only">Đang tải bảng tin…</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="fs-shake mx-4 my-4 grid gap-3 rounded-[var(--fs-radius-card)] border border-[var(--fs-border-subtle)] p-5" role="alert">
        <p className="text-base text-[var(--fs-ink-base)]">{error}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="pressable zen-focus inline-flex min-h-[48px] items-center justify-center rounded-[var(--fs-radius-control)] border border-[var(--fs-border-strong)] bg-[var(--fs-surface)] px-4 text-base font-semibold text-[var(--fs-ink-strong)] hover:bg-[var(--fs-surface-subtle)]"
          >
            Thử tải lại
          </button>
        )}
      </div>
    );
  }

  if (items.length === 0 && !heldPost) {
    return (
      <div className="mx-4 my-6 grid gap-3 rounded-[var(--fs-radius-card)] border border-[var(--fs-border-subtle)] p-5 text-center">
        <p className="text-base leading-relaxed text-[var(--fs-ink-muted)]">{EMPTY_FEED_TEXT}</p>
        <button
          type="button"
          onClick={onCompose}
          className="pressable zen-focus inline-flex min-h-[52px] items-center justify-center rounded-[var(--fs-radius-control)] border border-[var(--fs-border-strong)] px-5 py-3 text-base font-bold text-[var(--fs-ink-strong)] hover:bg-[var(--fs-surface-subtle)]"
        >
          Đăng cảnh báo
        </button>
      </div>
    );
  }

  return (
    <div ref={listRef} className="grid grid-cols-1">
      {heldPost && <PostCard post={heldPost} ownPending />}
      {items.map((post, index) => (
        <PostCard
          key={post.id}
          index={index}
          post={post}
          ownPending={post.status === 'PENDING_REVIEW'}
        />
      ))}
    </div>
  );
}
