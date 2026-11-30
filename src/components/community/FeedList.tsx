'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  DuplicateReportError,
  reportPost,
  type CommunityFeedPost,
} from './community-client';
import { EMPTY_FEED_TEXT } from './community-copy';
import { markSeen, recordInterest } from './device-profile';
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

/**
 * Bảng tin: đánh dấu đã xem khi bài hiện ra; "Đồng tình" lạc quan — tăng số ngay,
 * máy chủ trả 409 (đã đồng tình trước đó) thì hoàn lại, số chỉ tăng đúng một lần.
 */
export function FeedList({ posts, loading, error, onCompose, onRetry, heldPost }: FeedListProps) {
  const [items, setItems] = useState<CommunityFeedPost[]>(posts);
  const [agreedIds, setAgreedIds] = useState<Set<string>>(new Set());
  const [agreeingIds, setAgreeingIds] = useState<Set<string>>(new Set());
  const pendingIds = useRef(new Set<string>());
  const agreedRef = useRef(new Set<string>());
  const listRef = useRef<HTMLDivElement>(null);
  const [agreeError, setAgreeError] = useState<string | null>(null);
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

  const agree = (postId: string) => {
    if (agreedRef.current.has(postId) || pendingIds.current.has(postId)) return;
    const previousCount = items.find((post) => post.id === postId)?.reportCount ?? 0;
    pendingIds.current.add(postId);
    agreedRef.current.add(postId);
    setAgreeError(null);
    setAgreedIds((current) => new Set(current).add(postId));
    setItems((current) =>
      current.map((post) => (post.id === postId ? { ...post, reportCount: post.reportCount + 1 } : post)),
    );
    setAgreeingIds(new Set(pendingIds.current));
    reportPost(postId)
      .then((reportCount) => {
        setItems((current) => current.map((post) => (post.id === postId ? { ...post, reportCount } : post)));
      })
      .catch((err: unknown) => {
        if (err instanceof DuplicateReportError) {
          // Máy này đã đồng tình trước đó (ví dụ tab khác): hoàn lại số lạc quan, vẫn coi như đã đồng tình.
          setItems((current) => current.map((post) => post.id === postId ? { ...post, reportCount: previousCount } : post));
        } else {
          setItems((current) => current.map((post) => post.id === postId ? { ...post, reportCount: previousCount } : post));
          agreedRef.current.delete(postId);
          setAgreeError('Chưa ghi nhận được lượt đồng tình. Vui lòng thử lại.');
          setAgreedIds((current) => {
            const next = new Set(current);
            next.delete(postId);
            return next;
          });
        }
      })
      .finally(() => {
        pendingIds.current.delete(postId);
        setAgreeingIds(new Set(pendingIds.current));
      });
    const post = items.find((item) => item.id === postId);
    if (post) recordInterest(post.typology);
  };

  if (loading) {
    return (
      <div className="zen-card p-5 text-base text-[var(--fs-ink-muted)]" role="status">
        Đang tải bảng tin…
      </div>
    );
  }

  if (error) {
    return (
      <div className="zen-card grid gap-3 p-5" role="alert">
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
      <div className="zen-card grid gap-3 p-5 text-center">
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
    <div ref={listRef} className="grid grid-cols-1 gap-3">
      {agreeError && <p role="alert" className="text-base text-[var(--fs-ink-base)]">{agreeError}</p>}
      {heldPost && <PostCard post={heldPost} agreed={false} ownPending />}
      {items.map((post) => (
        <PostCard
          key={post.id}
          post={post}
          agreed={agreedIds.has(post.id)}
          ownPending={post.status === 'PENDING_REVIEW'}
          agreeing={agreeingIds.has(post.id)}
          onAgree={() => agree(post.id)}
        />
      ))}
    </div>
  );
}
