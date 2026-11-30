'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { ReviewList } from '@/app/api/ops/community/_lib/handlers';
import type { CommunityPost, RejectReason } from '@/shared/types';

const REASONS: Record<RejectReason, string> = {
  NO_EVIDENCE: 'Thiếu bằng chứng', PERSONAL_DATA: 'Lộ thông tin cá nhân',
  NOT_SCAM: 'Không phải lừa đảo', DUPLICATE: 'Trùng bài',
};
const QUICK_REPLIES = {
  SAME_CALL: 'Tôi cũng bị gọi y hệt', SAME_MESSAGE: 'Tôi cũng nhận tin nhắn này',
  ALMOST_LOST: 'Tôi suýt mất tiền', LOST_MONEY: 'Tôi đã mất tiền', THANKS: 'Cảm ơn đã cảnh báo',
};
const STATUS = {
  PENDING_REVIEW: 'Chờ duyệt', UNVERIFIED: 'Chưa xác minh', VERIFIED: 'Đã xác minh',
  VISIBLE: 'Đang công khai', REJECTED: 'Đã từ chối', HIDDEN: 'Đã ẩn',
};
const control = 'zen-focus pressable inline-flex min-h-12 items-center justify-center rounded-[var(--fs-radius-control)] border border-[var(--fs-border-strong)] px-4 text-base font-semibold hover:bg-[var(--fs-surface-elevated)] disabled:opacity-50';

export function ReviewQueue() {
  const [data, setData] = useState<ReviewList | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [reasons, setReasons] = useState<Record<string, RejectReason | ''>>({});
  const actionAbort = useRef<AbortController | null>(null);
  const [lookupId, setLookupId] = useState('');
  const [found, setFound] = useState<CommunityPost | null>(null);
  const [lookupMessage, setLookupMessage] = useState('');

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/ops/community', { cache: 'no-store', signal });
      if (response.status === 401) { window.location.reload(); return; }
      const result = await response.json();
      if (!response.ok) throw new Error(result.message ?? 'Chưa tải được hàng đợi. Vui lòng thử lại.');
      if (!signal?.aborted) setData(result);
    } catch (err) {
      if (!signal?.aborted) setError(err instanceof Error ? err.message : 'Mất kết nối. Vui lòng tải lại.');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  const lookup = async (id: string, signal?: AbortSignal) => {
    setLookupMessage('Đang tìm bài…');
    try {
      const response = await fetch(`/api/ops/community?postId=${encodeURIComponent(id)}`, { cache: 'no-store', signal });
      if (response.status === 401) { window.location.reload(); return; }
      const result = await response.json();
      if (signal?.aborted) return;
      setFound(response.ok ? result.post : null);
      setLookupMessage(response.ok ? '' : result.message ?? 'Chưa tìm được bài. Vui lòng thử lại.');
    } catch {
      if (!signal?.aborted) { setFound(null); setLookupMessage('Mất kết nối. Vui lòng thử lại.'); }
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => { controller.abort(); actionAbort.current?.abort(); };
  }, [load]);

  const act = async (id: string, target: 'post' | 'comment', action: 'APPROVE' | 'VERIFY' | 'REJECT' | 'HIDE') => {
    const key = `${target}-${id}`;
    const controller = new AbortController();
    actionAbort.current = controller;
    setBusy(key);
    setError(null);
    setNotice('');
    try {
      const response = await fetch(`/api/ops/community/${encodeURIComponent(id)}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: controller.signal,
        body: JSON.stringify({ target, action, ...(reasons[key] ? { reason: reasons[key] } : {}) }),
      });
      if (response.status === 401) { window.location.reload(); return; }
      const result = await response.json();
      if (!response.ok) throw new Error(result.message ?? 'Chưa hoàn tất thao tác. Hãy tải lại để kiểm tra.');
      setNotice('Đã lưu quyết định và ghi nhật ký kiểm toán.');
      await load(controller.signal);
      if (target === 'post' && found?.id === id) await lookup(id, controller.signal);
    } catch (err) {
      if (!controller.signal.aborted) setError(err instanceof Error ? err.message : 'Mất kết nối. Hãy tải lại để kiểm tra.');
    } finally {
      if (!controller.signal.aborted) setBusy(null);
    }
  };

  const controls = (id: string, target: 'post' | 'comment', pending: boolean, verified = false) => {
    const key = `${target}-${id}`;
    return (
      <fieldset disabled={busy !== null || loading} className="mt-5 grid gap-3 border-t border-[var(--fs-border-pale)] pt-4">
        <legend className="sr-only">Quyết định cho {target === 'post' ? 'bài đăng' : 'bình luận'} {id}</legend>
        <div className="flex flex-wrap gap-2">
          {pending && <button type="button" className={control} onClick={() => void act(id, target, 'APPROVE')}>Duyệt</button>}
          {target === 'post' && !verified && <button type="button" className={control} onClick={() => void act(id, target, 'VERIFY')}>Xác minh</button>}
          <button type="button" className={control} onClick={() => void act(id, target, 'HIDE')}>Ẩn</button>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <label htmlFor={`reason-${key}`} className="grid min-w-0 flex-1 gap-2 text-base">
            Lý do từ chối
            <select id={`reason-${key}`} value={reasons[key] ?? ''}
              onChange={(event) => setReasons((prev) => ({ ...prev, [key]: event.target.value as RejectReason | '' }))}
              className="zen-focus min-h-12 w-full rounded-[var(--fs-radius-input)] border border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] px-3 text-base">
              <option value="">Chọn lý do…</option>
              {Object.entries(REASONS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <button type="button" className={control} disabled={!reasons[key]} onClick={() => void act(id, target, 'REJECT')}>Từ chối</button>
        </div>
        {busy === key && <p role="status" className="text-base text-[var(--fs-ink-muted)]">Đang lưu quyết định…</p>}
      </fieldset>
    );
  };

  const postCard = (post: CommunityPost, burst?: ReviewList['bursts'][number]) => (
    <article key={post.id} className="zen-card min-w-0 break-words p-5">
      <div className="mb-3 flex flex-wrap gap-2 text-sm font-semibold">
        <span className="rounded-md bg-[var(--fs-surface-elevated)] px-2 py-1">{STATUS[post.status]}</span>
        {post.isSeed && <span className="rounded-md border border-[var(--fs-warn-border)] px-2 py-1 text-[var(--fs-warn-ink)]">Bài mẫu</span>}
      </div>
      <h3 className="fs-heading text-xl">{post.title}</h3>
      <p className="mt-3 whitespace-pre-wrap leading-relaxed">{post.body}</p>
      <p className="mt-3 text-[var(--fs-ink-muted)]"><span className="fs-num">{post.reportCount}</span> báo cáo · {new Date(post.createdAt).toLocaleString('vi-VN')}</p>
      {post.aiFlags.length > 0 && <p className="mt-3 text-[var(--fs-ink-muted)]">Cờ kiểm duyệt: {post.aiFlags.join(', ')}</p>}
      {burst && <p className="mt-3"><span className="inline-block rounded-md bg-[var(--fs-warn-soft)] px-3 py-2 text-[var(--fs-warn-ink)]">Báo cáo bất thường: {burst.reports} lượt từ {burst.distinctIps} IP trong 2 giờ. Cần kiểm tra thêm.</span></p>}
      {post.status !== 'HIDDEN' && post.status !== 'REJECTED' && controls(post.id, 'post', post.status === 'PENDING_REVIEW', post.status === 'VERIFIED')}
    </article>
  );

  return (
    <div className="mx-auto max-w-4xl space-y-8 text-base">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="max-w-[60ch] text-[var(--fs-ink-muted)]">Kiểm tra bài và bình luận trước khi công khai. Duyệt bài giữ nhãn Chưa xác minh; chỉ chọn Xác minh khi đã kiểm chứng.</p>
        <button type="button" disabled={loading || busy !== null} onClick={() => void load()}
          className="zen-focus pressable min-h-12 rounded-[var(--fs-radius-control)] bg-[var(--fs-brand)] px-5 font-semibold text-[var(--fs-on-brand)] hover:bg-[var(--fs-brand-hover)] disabled:opacity-50">Tải lại hàng đợi</button>
      </div>
      {error && <p role="alert" className="zen-card p-4">{error}</p>}
      <p role="status" aria-live="polite" className="text-[var(--fs-ink-muted)]">{loading ? 'Đang tải hàng đợi…' : notice}</p>
      <section aria-labelledby="review-lookup" className="space-y-4">
        <h2 id="review-lookup" className="fs-heading text-2xl">Tìm lại bài đã xử lý</h2>
        <form className="flex flex-wrap items-end gap-2" onSubmit={(event) => {
          event.preventDefault();
          // Accept a pasted /bai/<id> link as well as a bare ID.
          const id = lookupId.trim().match(/\/bai\/([^/?#]+)/)?.[1] ?? lookupId.trim();
          if (id) void lookup(id);
        }}>
          <label htmlFor="review-lookup-id" className="grid min-w-0 flex-1 gap-2">
            Mã bài hoặc link bài
            <input id="review-lookup-id" value={lookupId} onChange={(event) => setLookupId(event.target.value)} autoComplete="off"
              className="zen-focus min-h-12 w-full rounded-[var(--fs-radius-input)] border border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] px-3 text-base" />
          </label>
          <button type="submit" className={control} disabled={busy !== null || !lookupId.trim()}>Tìm bài</button>
        </form>
        <p role="status" aria-live="polite" className="text-[var(--fs-ink-muted)]">{lookupMessage}</p>
        {found && postCard(found, data?.bursts.find((item) => item.postId === found.id))}
      </section>
      {data && <>
        <section aria-labelledby="review-posts" className="space-y-4">
          <h2 id="review-posts" className="fs-heading text-2xl">Bài cần xem <span className="fs-num text-base">({data.posts.length})</span></h2>
          {data.posts.length === 0 && <p className="zen-card p-5 text-[var(--fs-ink-muted)]">Không có bài cần xem.</p>}
          {data.posts.map((post) => postCard(post, data.bursts.find((item) => item.postId === post.id)))}
        </section>
        <section aria-labelledby="review-comments" className="space-y-4">
          <h2 id="review-comments" className="fs-heading text-2xl">Bình luận <span className="fs-num text-base">({data.comments.length})</span></h2>
          {data.comments.length === 0 && <p className="zen-card p-5 text-[var(--fs-ink-muted)]">Không có bình luận cần xem.</p>}
          {data.comments.map((comment) => <article key={comment.id} className="zen-card min-w-0 break-words p-5">
            <span className="inline-block rounded-md bg-[var(--fs-surface-elevated)] px-2 py-1 text-sm font-semibold">{STATUS[comment.status]}</span>
            <p className="mt-3 whitespace-pre-wrap leading-relaxed">{comment.body ?? (comment.quickReply ? QUICK_REPLIES[comment.quickReply] : 'Bình luận trống')}</p>
            <p className="mt-3 text-[var(--fs-ink-muted)]">Mã bài: <span className="fs-num break-all">{comment.postId}</span></p>
            {controls(comment.id, 'comment', comment.status === 'PENDING_REVIEW')}
          </article>)}
        </section>
      </>}
    </div>
  );
}
