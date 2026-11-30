'use client';

import { haptic } from '@/components/shared/motion';
import { toast } from '@/components/shared/Toaster';
import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import {
  DuplicateReportError,
  addComment,
  fetchComments,
  fetchPost,
  fetchPostSummary,
  reportPost,
} from '@/components/community/community-client';
import {
  AGREE_LABEL,
  COMMENT_BOX_PLACEHOLDER,
} from '@/components/community/community-copy';
import { markSeen, recordInterest } from '@/components/community/device-profile';
import { CommentList } from '@/components/community/CommentList';
import { AISummarySlot } from '@/components/community/AISummarySlot';
import { PostCard } from '@/components/community/PostCard';
import { QuickReplies } from '@/components/community/QuickReplies';
import { createPostThreadController } from '@/components/community/post-thread';
import { COMMENT_MAX } from '@/shared/constants';

export default function PostDetailPage() {
  const params = useParams<{ id: string }>();
  const postId = typeof params?.id === 'string' ? params.id : '';
  const thread = useMemo(() => createPostThreadController({
    fetchPost, fetchComments, fetchSummary: fetchPostSummary,
    onPostLoaded: (fresh) => { markSeen(fresh.id); recordInterest(fresh.typology); },
  }), [postId]);
  const { post, comments, summary, loading, notFound, loadError, commentLoadError } = useSyncExternalStore(
    thread.subscribe, thread.getSnapshot, thread.getSnapshot,
  );
  const setPost = thread.updatePost;
  const [agreeError, setAgreeError] = useState<string | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [agreeing, setAgreeing] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [commentError, setCommentError] = useState<string | null>(null);
  const visibleCommentError = commentError ?? commentLoadError;
  const [sendingComment, setSendingComment] = useState(false);
  const agreeRef = useRef(false);
  const commentRef = useRef(false);
  const reload = useCallback(() => thread.load(postId), [thread, postId]);

  useEffect(() => {
    setAgreed(false);
    setAgreeing(false); setAgreeError(null); setCommentError(null); setSendingComment(false);
    agreeRef.current = false;
    commentRef.current = false;
    void reload();
    return thread.dispose;
  }, [reload, thread]);

  const agree = () => {
    if (!post || agreed || agreeRef.current) return;
    const previousCount = post.reportCount;
    const id = thread.getVersion();
    agreeRef.current = true;
    setAgreeError(null);
    setAgreed(true);
    setAgreeing(true);
    setPost({ ...post, reportCount: post.reportCount + 1 });
    thread.run(() => reportPost(post.id))
      .then((reportCount) => {
        // Counts only grow: a late response must not roll back a fresher reload (R2-3).
        if (thread.isCurrent(id) && reportCount !== undefined) setPost((current) => current ? { ...current, reportCount: Math.max(current.reportCount, reportCount) } : current);
      })
      .catch((err: unknown) => {
        if (!thread.isCurrent(id)) return;
        // Undo only our optimistic +1; keep a count a fresher reload already replaced it with.
        const undo = (current: typeof post | null) => current && current.reportCount === previousCount + 1 ? { ...current, reportCount: previousCount } : current;
        if (err instanceof DuplicateReportError) {
          setPost(undo);
        } else {
          setPost(undo);
          setAgreed(false);
          setAgreeError('Chưa ghi nhận được lượt đồng tình. Vui lòng thử lại.');
          agreeRef.current = false;
        }
      })
      .finally(() => { if (thread.isActive()) setAgreeing(false); });
  };

  const sendComment = async () => {
    const text = commentText.trim();
    if (!text || text.length > COMMENT_MAX || commentRef.current) return;
    commentRef.current = true;
    setSendingComment(true);
    setCommentError(null);
    const id = thread.getVersion();
    try {
      await thread.run(() => addComment(postId, { body: text }));
      if (!thread.isCurrent(id)) return;
      setCommentText((current) => current.trim() === text ? '' : current);
      haptic(12);
      toast('Đã gửi bình luận');
      await reload();
    } catch (err) {
      if (thread.isCurrent(id)) setCommentError(err instanceof Error ? err.message : 'Chưa gửi được bình luận. Vui lòng thử lại.');
    } finally {
      if (thread.isActive()) { commentRef.current = false; setSendingComment(false); }
    }
  };

  if (loading) {
    return (
      <main className="mx-auto w-full max-w-[600px] px-4 py-10 sm:px-6">
        <div className="zen-card p-5 text-base text-[var(--fs-ink-muted)]" role="status">Đang tải bài cảnh báo…</div>
      </main>
    );
  }

  if (loadError) {
    return <main className="mx-auto w-full max-w-[600px] px-4 py-10 sm:px-6">
      <p role="alert" className="text-base text-[var(--fs-ink-base)]">{loadError}</p>
      <button type="button" onClick={() => void reload()} className="zen-focus mt-3 min-h-[48px] px-4 text-base underline underline-offset-4">Thử tải lại</button>
    </main>;
  }

  if (notFound || !post) {
    return (
      <main className="mx-auto w-full max-w-[600px] px-4 py-10 sm:px-6">
        <div className="zen-card grid gap-4 p-5">
          <h1 className="fs-heading text-[1.25rem] text-[var(--fs-ink-strong)]">Không tìm thấy bài cảnh báo này.</h1>
          <Link
            href="/"
            className="zen-focus inline-flex min-h-[48px] items-center gap-2 text-base font-semibold text-[var(--fs-brand-ink)] hover:underline hover:underline-offset-4"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Về bảng tin cộng đồng
          </Link>
        </div>
      </main>
    );
  }

  const ownPending = post.status === 'PENDING_REVIEW';
  const publicPost = post.status === 'UNVERIFIED' || post.status === 'VERIFIED';

  return (
    <main className="mx-auto w-full max-w-[600px] px-4 py-6 sm:px-6 sm:py-8">
      <Link
        href="/"
        className="zen-focus inline-flex min-h-[48px] items-center gap-2 text-base font-semibold text-[var(--fs-brand-ink)] hover:underline hover:underline-offset-4"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Về bảng tin
      </Link>

      <div className="mt-3">
        <PostCard
          post={post}
          detail
          agreed={agreed}
          agreeing={agreeing}
          onAgree={publicPost ? agree : undefined}
          ownPending={ownPending}
        />
        {agreeError && <p role="alert" className="mt-2 text-base text-[var(--fs-ink-base)]">{agreeError}</p>}
      </div>

      <AISummarySlot summary={summary} />

      {publicPost && <section aria-label="Trả lời nhanh" className="mt-5">
        <h2 className="fs-heading text-[1.0625rem] text-[var(--fs-ink-strong)]">Trả lời nhanh</h2>
        <div className="mt-2">
          <QuickReplies key={post.id} postId={post.id} onUnavailable={thread.invalidate} onError={thread.clearSummary} onSent={(code) => {
            if (code !== 'THANKS') { setAgreed(true); agreeRef.current = true; }
            void reload();
          }} />
        </div>
      </section>}

      <section id="binh-luan" aria-label="Bình luận" className="mt-6 scroll-mt-24">
        <h2 className="fs-heading text-[1.0625rem] text-[var(--fs-ink-strong)]">
          Bình luận <span className="font-mono text-[14px] text-[var(--fs-ink-muted)]">{comments.length}</span>
        </h2>

        {publicPost && <div className="mt-3 grid gap-2">
          <label className="grid gap-2 text-base text-[var(--fs-ink-base)]">
            <span className="flex flex-wrap items-center justify-between gap-2 text-base text-[var(--fs-ink-muted)]">
              <span>Viết bình luận (tối đa {COMMENT_MAX} ký tự, số điện thoại và số tài khoản sẽ được che)</span>
              <span className="font-mono text-[12px]">{commentText.length}/{COMMENT_MAX}</span>
            </span>
            <textarea
              value={commentText}
              onChange={(event) => setCommentText(event.target.value)}
              maxLength={COMMENT_MAX}
              rows={3}
              placeholder={COMMENT_BOX_PLACEHOLDER}
              className="zen-focus w-full rounded-[var(--fs-radius-input)] border border-[var(--fs-border-strong)] bg-[var(--fs-surface)] p-3 text-base leading-relaxed"
            />
          </label>
          {visibleCommentError && <p role="alert" className="text-base text-[var(--fs-ink-base)]">{visibleCommentError}</p>}
          <button
            type="button"
            onClick={() => void sendComment()}
            disabled={commentText.trim().length === 0 || sendingComment}
            className="pressable zen-focus inline-flex min-h-[48px] items-center justify-center rounded-[var(--fs-radius-control)] border border-[var(--fs-border-strong)] bg-[var(--fs-surface)] px-4 text-base font-semibold text-[var(--fs-ink-strong)] hover:bg-[var(--fs-surface-subtle)] disabled:opacity-50"
          >
            {sendingComment ? 'Đang gửi…' : 'Gửi bình luận'}
          </button>
        </div>}

        <div className="mt-4">
          <CommentList comments={comments} />
          {visibleCommentError && <button type="button" onClick={() => { setCommentError(null); void reload(); }} className="zen-focus min-h-[48px] px-3 text-base underline">Thử tải lại bình luận</button>}
        </div>
      </section>

      {publicPost && <p className="mt-6 text-base text-[var(--fs-ink-muted)]">
        Bấm {AGREE_LABEL} hoặc trả lời nhanh kiểu “Tôi cũng…” cũng tính là một báo cáo cho trường hợp này.
      </p>}
    </main>
  );
}
