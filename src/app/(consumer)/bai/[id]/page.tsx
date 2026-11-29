'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import {
  CommunityApiError,
  DuplicateReportError,
  addComment,
  fetchComments,
  fetchPost,
  reportPost,
  type CommunityCommentView,
  type CommunityFeedPost,
} from '@/components/community/community-client';
import {
  AGREE_LABEL,
  AI_SUMMARY_LABEL,
  AI_SUMMARY_NOTE,
  COMMENT_BOX_PLACEHOLDER,
} from '@/components/community/community-copy';
import { markSeen, recordInterest } from '@/components/community/device-profile';
import { CommentList } from '@/components/community/CommentList';
import { PostCard } from '@/components/community/PostCard';
import { QuickReplies } from '@/components/community/QuickReplies';
import { COMMENT_MAX } from '@/shared/constants';

/**
 * Chỗ trống tóm tắt AI "Mọi người đang nói gì" — Task 14 điền nội dung.
 * Ẩn hoàn toàn khi chưa có tóm tắt (hiện tại API chưa trả tóm tắt).
 */
function AISummarySlot({ summary }: { summary?: string }) {
  if (!summary) return null;
  return (
    <section aria-label={AI_SUMMARY_LABEL} className="zen-card p-4 sm:p-5">
      <p className="text-[13px] font-semibold text-[var(--fs-ink-muted)]">{AI_SUMMARY_LABEL} · {AI_SUMMARY_NOTE}</p>
      <p className="mt-2 text-base leading-relaxed text-[var(--fs-ink-base)]">{summary}</p>
    </section>
  );
}

export default function PostDetailPage() {
  const params = useParams<{ id: string }>();
  const postId = typeof params?.id === 'string' ? params.id : '';
  const [post, setPost] = useState<CommunityFeedPost | null>(null);
  const [comments, setComments] = useState<CommunityCommentView[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [agreeError, setAgreeError] = useState<string | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [agreeing, setAgreeing] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [commentError, setCommentError] = useState<string | null>(null);
  const [sendingComment, setSendingComment] = useState(false);
  const agreeRef = useRef(false);
  const commentRef = useRef(false);
  const requestId = useRef(0);

  const reload = useCallback(async () => {
    const id = ++requestId.current;
    try {
      setLoadError(null);
      const freshPost = await fetchPost(postId);
      if (id !== requestId.current) return;
      setPost(freshPost);
      setNotFound(false);
      markSeen(freshPost.id);
      recordInterest(freshPost.typology);
      if (freshPost.status === 'UNVERIFIED' || freshPost.status === 'VERIFIED' || freshPost.status === 'PENDING_REVIEW') {
        try {
          const freshComments = await fetchComments(postId);
          if (id === requestId.current) setComments(freshComments);
        } catch {
          if (id === requestId.current) setCommentError('Chưa tải được bình luận. Bạn thử tải lại nhé.');
        }
      } else {
        setComments([]);
      }
    } catch (err) {
      if (id !== requestId.current) return;
      if (err instanceof CommunityApiError && err.status === 404) setNotFound(true);
      else setLoadError('Chưa tải được bài cảnh báo. Bạn thử tải lại nhé.');
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [postId]);

  useEffect(() => {
    setLoading(true);
    setPost(null);
    setComments([]);
    setAgreed(false);
    agreeRef.current = false;
    void reload();
    return () => { requestId.current += 1; };
  }, [reload]);

  const agree = () => {
    if (!post || agreed || agreeRef.current) return;
    const previousCount = post.reportCount;
    agreeRef.current = true;
    setAgreeError(null);
    setAgreed(true);
    setAgreeing(true);
    setPost({ ...post, reportCount: post.reportCount + 1 });
    reportPost(post.id)
      .then((reportCount) => setPost((current) => (current ? { ...current, reportCount } : current)))
      .catch((err: unknown) => {
        if (err instanceof DuplicateReportError) {
          setPost((current) => current ? { ...current, reportCount: previousCount } : current);
        } else {
          setPost((current) => current ? { ...current, reportCount: previousCount } : current);
          setAgreed(false);
          setAgreeError('Chưa ghi nhận được lượt đồng tình. Vui lòng thử lại.');
          agreeRef.current = false;
        }
      })
      .finally(() => setAgreeing(false));
  };

  const sendComment = async () => {
    const text = commentText.trim();
    if (!text || text.length > COMMENT_MAX || commentRef.current) return;
    commentRef.current = true;
    setSendingComment(true);
    setCommentError(null);
    try {
      await addComment(postId, { body: text });
      setCommentText('');
      await reload();
    } catch (err) {
      setCommentError(err instanceof Error ? err.message : 'Chưa gửi được bình luận. Vui lòng thử lại.');
    } finally {
      commentRef.current = false;
      setSendingComment(false);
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

      <AISummarySlot />

      {publicPost && <section aria-label="Trả lời nhanh" className="mt-5">
        <h2 className="fs-heading text-[1.0625rem] text-[var(--fs-ink-strong)]">Trả lời nhanh</h2>
        <div className="mt-2">
          <QuickReplies postId={post.id} onSent={(code) => {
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
          {commentError && <p role="alert" className="text-base text-[var(--fs-ink-base)]">{commentError}</p>}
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
          {commentError && <button type="button" onClick={() => { setCommentError(null); void reload(); }} className="zen-focus min-h-[48px] px-3 text-base underline">Thử tải lại bình luận</button>}
        </div>
      </section>

      {publicPost && <p className="mt-6 text-base text-[var(--fs-ink-muted)]">
        Bấm {AGREE_LABEL} hoặc trả lời nhanh kiểu “Tôi cũng…” cũng tính là một báo cáo cho trường hợp này.
      </p>}
    </main>
  );
}
