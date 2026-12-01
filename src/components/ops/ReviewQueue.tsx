'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Bell, ExternalLink, Flag, Loader2, RefreshCw, Search, Trash2 } from 'lucide-react';
import type { ReviewList } from '@/app/api/ops/community/_lib/handlers';
import { toast } from '@/components/shared/Toaster';
import { FLAG_REASON_LABEL, SEVERITY_LABEL, SEVERITY_TONE } from '@/components/community/community-copy';
import type { CommunityPost, FlagReason, PostSeverity, RejectReason } from '@/shared/types';

type Action = 'APPROVE' | 'VERIFY' | 'REJECT' | 'HIDE' | 'DISMISS' | 'RESTORE';

const REASONS: Record<RejectReason, string> = {
  NO_EVIDENCE: 'Thiếu bằng chứng', PERSONAL_DATA: 'Lộ thông tin cá nhân',
  NOT_SCAM: 'Không phải lừa đảo', DUPLICATE: 'Trùng bài',
};
/** Nhãn trạng thái: chữ + màu, để nhìn lướt cũng phân biệt được. */
const STATUS_TAGS: Record<CommunityPost['status'], { text: string; tone: string }[]> = {
  PENDING_REVIEW: [{ text: 'Chưa duyệt', tone: 'warn' }, { text: 'Đang ẩn chờ duyệt', tone: 'muted' }],
  UNVERIFIED: [{ text: 'Đã duyệt', tone: 'safe' }, { text: 'Đang hiển thị', tone: 'info' }, { text: 'Chưa xác minh', tone: 'muted' }],
  VERIFIED: [{ text: 'Đã duyệt', tone: 'safe' }, { text: 'Đang hiển thị', tone: 'info' }, { text: 'Đã xác minh ✓', tone: 'safeSolid' }],
  HIDDEN: [{ text: 'Bị ẩn', tone: 'neutral' }],
  REJECTED: [{ text: 'Bị từ chối', tone: 'danger' }, { text: 'Bị ẩn', tone: 'neutral' }],
};
const TAG_TONE: Record<string, string> = {
  warn: 'border-[var(--fs-warn-border)] bg-[var(--fs-warn-soft)] text-[var(--fs-warn-ink)]',
  safe: 'border-[var(--fs-safe-border)] bg-[var(--fs-safe-soft)] text-[var(--fs-safe-ink)]',
  safeSolid: 'border-[var(--fs-safe)] bg-[var(--fs-safe)] text-[var(--fs-canvas)]',
  info: 'border-[var(--fs-info-border)] bg-[var(--fs-info-soft)] text-[var(--fs-info-ink)]',
  danger: 'border-[var(--fs-danger-border)] bg-[var(--fs-danger-soft)] text-[var(--fs-danger-ink)]',
  neutral: 'border-[var(--fs-border-strong)] bg-[var(--fs-surface-elevated)] text-[var(--fs-ink-strong)]',
  muted: 'border-[var(--fs-border-subtle)] text-[var(--fs-ink-muted)]',
};
const AI_FLAG_LABEL: Record<string, string> = {
  REAL_NAME: 'Còn tên thật hoặc địa chỉ', FULL_PHONE: 'Còn số điện thoại', INSULT: 'Xúc phạm',
  ACCUSATION_NO_EVIDENCE: 'Tố cáo thiếu bằng chứng', OFF_TOPIC: 'Lạc đề',
  AI_UNAVAILABLE: 'AI chưa kiểm được', HAS_IMAGES: 'Có ảnh cần xem',
};

const TABS = [
  { key: 'tat-ca', label: 'Tất cả', hint: 'Mọi bài, mới nhất trước. Nhãn trên mỗi bài cho biết đã duyệt chưa, đang hiển thị hay bị ẩn, đã xác minh chưa và có bị báo cáo không.', match: () => true },
  { key: 'cho-duyet', label: 'Chờ duyệt', hint: 'Bài AI gắn cờ, bài có ảnh, hoặc bài tự tạm ẩn vì đủ 5 báo cáo. Chỉ người đăng thấy cho tới khi bạn duyệt.', match: (p: CommunityPost) => p.status === 'PENDING_REVIEW' },
  { key: 'bi-bao-cao', label: 'Bị báo cáo', hint: 'Bài bị người dùng báo cáo vi phạm, nhiều báo cáo xếp trước. Màu: 1–2 vàng · 3–4 cam · từ 5 đỏ (bài tự tạm ẩn).', match: (p: CommunityPost) => (p.flagCount ?? 0) > 0 },
  { key: 'dang-hien', label: 'Đang hiển thị', hint: 'Mọi bài đang có trên bảng tin (chưa xác minh và đã xác minh).', match: (p: CommunityPost) => p.status === 'UNVERIFIED' || p.status === 'VERIFIED' },
  { key: 'chua-xac-minh', label: 'Chưa xác minh', hint: 'Đang hiển thị nhưng chưa được chuyên viên kiểm chứng. Chọn Xác minh khi đã đối chiếu bằng chứng.', match: (p: CommunityPost) => p.status === 'UNVERIFIED' },
  { key: 'da-xac-minh', label: 'Đã xác minh', hint: 'Bài có dấu ✓ trên bảng tin.', match: (p: CommunityPost) => p.status === 'VERIFIED' },
  { key: 'da-an', label: 'Đã ẩn', hint: 'Bài đã ẩn hoặc bị từ chối. Có thể hiện lại nếu quyết định trước đó chưa đúng.', match: (p: CommunityPost) => p.status === 'HIDDEN' || p.status === 'REJECTED' },
] as const;
type TabKey = (typeof TABS)[number]['key'];

const ACTION_DONE: Record<Action, string> = {
  APPROVE: 'Đã duyệt. Bài lên bảng tin với nhãn Chưa xác minh',
  VERIFY: 'Đã xác minh. Bài hiện dấu ✓ trên bảng tin',
  HIDE: 'Đã ẩn bài khỏi bảng tin',
  REJECT: 'Đã từ chối bài',
  DISMISS: 'Đã bỏ qua báo cáo, bài giữ nguyên',
  RESTORE: 'Đã hiện lại bài trên bảng tin',
};

// Mỗi thao tác một màu; rê chuột thì tô đặc để biết chắc đang trỏ vào nút nào.
const BTN = 'zen-focus pressable inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[var(--fs-radius-control)] border-2 px-4 text-[0.9375rem] font-semibold transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-40';
const TONE = {
  safe: 'border-[var(--fs-safe)] text-[var(--fs-safe-ink)] hover:bg-[var(--fs-safe)] hover:text-[var(--fs-canvas)] enabled:active:bg-[var(--fs-safe-hover)]',
  safeSolid: 'border-[var(--fs-safe)] bg-[var(--fs-safe)] text-[var(--fs-canvas)] hover:bg-[var(--fs-safe-hover)] hover:border-[var(--fs-safe-hover)]',
  warn: 'border-[var(--fs-warn-solid)] text-[var(--fs-warn-ink)] hover:bg-[var(--fs-warn-solid)] hover:text-black',
  danger: 'border-[var(--fs-danger)] text-[var(--fs-danger-ink)] hover:bg-[var(--fs-danger)] hover:text-[var(--fs-canvas)]',
  dangerSolid: 'border-[var(--fs-danger)] bg-[var(--fs-danger)] text-[var(--fs-canvas)] hover:bg-[var(--fs-danger-hover)] hover:border-[var(--fs-danger-hover)]',
  neutral: 'border-[var(--fs-border-strong)] text-[var(--fs-ink-strong)] hover:bg-[var(--fs-ink-strong)] hover:text-[var(--fs-canvas)]',
};

/** 1–2 vàng nhạt · 3–4 cam · từ 5 đỏ. */
function flagTone(count: number) {
  if (count >= 5) return 'bg-[var(--fs-danger)] text-[var(--fs-canvas)] border-[var(--fs-danger)]';
  if (count >= 3) return 'bg-[var(--fs-warn-solid)] text-black border-[var(--fs-warn-solid)]';
  return 'bg-[var(--fs-warn-soft)] text-[var(--fs-warn-ink)] border-[var(--fs-warn-border)]';
}
function flagEdge(count: number) {
  if (count >= 5) return 'border-l-[var(--fs-danger)]';
  if (count >= 3) return 'border-l-[var(--fs-warn-solid)]';
  if (count >= 1) return 'border-l-[var(--fs-warn-border)]';
  return 'border-l-transparent';
}

function readTab(): TabKey {
  if (typeof window === 'undefined') return 'cho-duyet';
  const tab = new URLSearchParams(window.location.search).get('tab');
  return (TABS.some((t) => t.key === tab) ? tab : 'cho-duyet') as TabKey;
}

export function ReviewQueue() {
  const [data, setData] = useState<ReviewList | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [reasons, setReasons] = useState<Record<string, RejectReason | ''>>({});
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [tab, setTab] = useState<TabKey>('cho-duyet');
  const [severity, setSeverity] = useState<PostSeverity | 'ALL'>('ALL');
  const [query, setQuery] = useState('');
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [incoming, setIncoming] = useState(0);
  const known = useRef<Map<string, number> | null>(null);
  const actionAbort = useRef<AbortController | null>(null);

  useEffect(() => { setTab(readTab()); }, []);
  const chooseTab = (key: TabKey) => {
    setTab(key);
    const url = new URL(window.location.href);
    url.searchParams.set('tab', key);
    window.history.replaceState(null, '', url);
  };

  const load = useCallback(async (signal?: AbortSignal, quiet = false) => {
    if (!quiet) { setLoading(true); setError(null); }
    try {
      const response = await fetch('/api/ops/community', { cache: 'no-store', signal });
      if (response.status === 401) { window.location.reload(); return; }
      const result = await response.json() as ReviewList & { message?: string };
      if (!response.ok) throw new Error(result.message ?? 'Chưa tải được hàng đợi. Vui lòng thử lại.');
      if (signal?.aborted) return;
      // So với lần tải trước: bài mới gửi và bài vừa bị báo cáo thêm.
      const previous = known.current;
      if (previous) {
        const added = result.posts.filter((p) => !previous.has(p.id));
        const newlyFlagged = result.posts.filter((p) => previous.has(p.id) && (p.flagCount ?? 0) > (previous.get(p.id) ?? 0));
        if (added.length) {
          toast(`Có ${added.length} bài mới vừa được gửi`);
          setIncoming((n) => n + added.length);
          setFresh((cur) => new Set([...cur, ...added.map((p) => p.id)]));
        }
        if (newlyFlagged.length) toast(`${newlyFlagged.length} bài vừa bị báo cáo thêm`);
      }
      known.current = new Map(result.posts.map((p) => [p.id, p.flagCount ?? 0]));
      setData(result);
    } catch (err) {
      if (!signal?.aborted && !quiet) setError(err instanceof Error ? err.message : 'Mất kết nối. Vui lòng tải lại.');
    } finally {
      if (!signal?.aborted && !quiet) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    // ponytail: hỏi lại 20 giây/lần khi tab đang mở; đổi sang Realtime nếu cần tức thì.
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void load(controller.signal, true);
    }, 20_000);
    return () => { controller.abort(); actionAbort.current?.abort(); window.clearInterval(timer); };
  }, [load]);

  const act = async (id: string, action: Action | 'DELETE', label: string) => {
    const controller = new AbortController();
    actionAbort.current = controller;
    setBusy(`${id}-${action}`);
    setError(null);
    try {
      const url = `/api/ops/community/${encodeURIComponent(id)}`;
      const response = action === 'DELETE'
        ? await fetch(url, { method: 'DELETE', signal: controller.signal })
        : await fetch(url, {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: controller.signal,
          body: JSON.stringify({ target: 'post', action, ...(action === 'REJECT' && reasons[id] ? { reason: reasons[id] } : {}) }),
        });
      if (response.status === 401) { window.location.reload(); return; }
      const result = await response.json();
      if (!response.ok) throw new Error(result.message ?? 'Chưa hoàn tất thao tác. Hãy tải lại để kiểm tra.');
      const done = action === 'DELETE' ? 'Đã xóa hẳn bài' : ACTION_DONE[action];
      setConfirmDelete(null);
      toast(done);
      setNotice(`${done}: “${label.slice(0, 60)}”. Đã ghi nhật ký kiểm toán.`);
      setFresh((cur) => { const next = new Set(cur); next.delete(id); return next; });
      await load(controller.signal, true);
    } catch (err) {
      if (!controller.signal.aborted) setError(err instanceof Error ? err.message : 'Mất kết nối. Hãy tải lại để kiểm tra.');
    } finally {
      if (!controller.signal.aborted) setBusy(null);
    }
  };

  const counts = useMemo(() => Object.fromEntries(TABS.map((t) => [t.key, data?.posts.filter(t.match).length ?? 0])), [data]);
  const visiblePosts = useMemo(() => {
    const current = TABS.find((t) => t.key === tab);
    if (!data || !current) return [];
    const q = query.trim().toLowerCase();
    const list = data.posts.filter(current.match)
      .filter((p) => severity === 'ALL' || (p.severity ?? 'WARNING') === severity)
      .filter((p) => !q || `${p.title} ${p.body} ${p.id}`.toLowerCase().includes(q));
    return tab === 'bi-bao-cao' ? [...list].sort((a, b) => (b.flagCount ?? 0) - (a.flagCount ?? 0)) : list;
  }, [data, tab, severity, query]);

  const button = (id: string, action: Action | 'DELETE', text: string, tone: keyof typeof TONE, label: string, disabled = false) => {
    const working = busy === `${id}-${action}`;
    return (
      <button type="button" className={`${BTN} ${TONE[tone]}`} disabled={disabled || busy !== null}
        onClick={() => void act(id, action, label)}>
        {working && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {working ? (action === 'DELETE' ? 'Đang xóa…' : 'Đang lưu…') : text}
      </button>
    );
  };

  const rejectControl = (id: string, label: string) => {
    const key = id;
    return (
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={`reason-${key}`} className="sr-only">Lý do từ chối</label>
        <select id={`reason-${key}`} value={reasons[key] ?? ''}
          onChange={(event) => setReasons((prev) => ({ ...prev, [key]: event.target.value as RejectReason | '' }))}
          className="zen-focus min-h-11 rounded-[var(--fs-radius-input)] border-2 border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] px-3 text-[0.9375rem] hover:border-[var(--fs-ink-strong)]">
          <option value="">Lý do từ chối…</option>
          {Object.entries(REASONS).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
        </select>
        {button(id, 'REJECT', 'Từ chối', 'danger', label, !reasons[key])}
      </div>
    );
  };

  const postActions = (post: CommunityPost) => {
    const flagged = (post.flagCount ?? 0) > 0;
    const s = post.status;
    return (
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--fs-border-pale)] pt-4">
        {s === 'PENDING_REVIEW' && button(post.id, 'APPROVE', 'Duyệt', 'safe', post.title)}
        {(s === 'PENDING_REVIEW' || s === 'UNVERIFIED') && button(post.id, 'VERIFY', 'Xác minh ✓', 'safeSolid', post.title)}
        {flagged && (s === 'UNVERIFIED' || s === 'VERIFIED') && button(post.id, 'DISMISS', 'Bỏ qua báo cáo', 'neutral', post.title)}
        {(s === 'PENDING_REVIEW' || s === 'UNVERIFIED' || s === 'VERIFIED') && button(post.id, 'HIDE', 'Ẩn', 'warn', post.title)}
        {(s === 'PENDING_REVIEW' || s === 'UNVERIFIED' || s === 'VERIFIED') && rejectControl(post.id, post.title)}
        {(s === 'HIDDEN' || s === 'REJECTED') && button(post.id, 'RESTORE', 'Hiện lại', 'safe', post.title)}
        {confirmDelete === post.id ? (
          <div role="alertdialog" aria-label="Xác nhận xóa bài" className="flex w-full flex-wrap items-center gap-2 rounded-[var(--fs-radius-card-sm)] border-2 border-[var(--fs-danger)] bg-[var(--fs-danger-soft)] p-3">
            <span className="mr-auto font-semibold text-[var(--fs-danger-ink)]">Xóa hẳn bài này, kèm ảnh, bình luận và báo cáo? Không khôi phục được.</span>
            <button type="button" className={`${BTN} ${TONE.neutral}`} disabled={busy !== null} onClick={() => setConfirmDelete(null)}>Giữ lại</button>
            {button(post.id, 'DELETE', 'Xóa vĩnh viễn', 'dangerSolid', post.title)}
          </div>
        ) : (
          <button type="button" className={`${BTN} ${TONE.danger} ml-auto`} disabled={busy !== null} onClick={() => setConfirmDelete(post.id)}>
            <Trash2 className="h-4 w-4" aria-hidden="true" /> Xóa bài
          </button>
        )}
      </div>
    );
  };

  const postCard = (post: CommunityPost) => {
    const flagCount = post.flagCount ?? 0;
    const sev = post.severity ?? 'WARNING';
    const burst = data?.bursts.find((item) => item.postId === post.id);
    const flagReasons = data?.flagReasons[post.id] ?? {};
    const isPublic = post.status === 'UNVERIFIED' || post.status === 'VERIFIED';
    return (
      <article key={post.id} className={`zen-card min-w-0 break-words border-l-4 p-5 ${flagEdge(flagCount)}`}>
        <div className="mb-3 flex flex-wrap items-center gap-2 text-sm font-semibold">
          {fresh.has(post.id) && <span className="rounded-md bg-[var(--fs-ink-strong)] px-2 py-1 text-[var(--fs-canvas)]">Mới</span>}
          {STATUS_TAGS[post.status].map((tag) => (
            <span key={tag.text} className={`rounded-md border px-2 py-1 ${TAG_TONE[tag.tone]}`}>{tag.text}</span>
          ))}
          <span className={`rounded-md border px-2 py-1 ${SEVERITY_TONE[sev]}`}>{SEVERITY_LABEL[sev]}</span>
          {flagCount > 0 && (
            <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 ${flagTone(flagCount)}`}>
              <Flag className="h-3.5 w-3.5" aria-hidden="true" /> Bị báo cáo · {flagCount}
            </span>
          )}
          {post.isSeed && <span className="rounded-md border border-[var(--fs-border-subtle)] px-2 py-1 text-[var(--fs-ink-muted)]">Bài mẫu</span>}
          <span className="ml-auto font-normal text-[var(--fs-ink-muted)]">
            {post.isSeed ? 'FinShield' : `Ẩn danh #${post.authorDeviceHash.slice(0, 4).toUpperCase()}`} · {new Date(post.createdAt).toLocaleString('vi-VN')}
          </span>
        </div>
        <h3 className="fs-heading text-xl">{post.title}</h3>
        <p className="mt-2 whitespace-pre-wrap leading-relaxed">{post.body}</p>
        {(post.imageCount ?? 0) > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {Array.from({ length: post.imageCount ?? 0 }, (_, i) => (
              <a key={i} href={`/api/community/posts/${post.id}/images/${i}`} target="_blank" rel="noopener noreferrer"
                className="zen-focus block h-32 w-32 overflow-hidden rounded-[var(--fs-radius-card-sm)] border-2 border-[var(--fs-border-subtle)] hover:border-[var(--fs-ink-strong)]">
                <img src={`/api/community/posts/${post.id}/images/${i}`} alt={`Ảnh ${i + 1}`} loading="lazy" className="h-full w-full object-cover" />
              </a>
            ))}
          </div>
        )}
        <p className="mt-3 text-[var(--fs-ink-muted)]">
          <span className="fs-num">{post.reportCount}</span> đồng tình · <span className="fs-num">{post.commentCount}</span> bình luận
          {isPublic && <> · <Link href={`/bai/${post.id}`} target="_blank" className="zen-focus inline-flex items-center gap-1 underline underline-offset-4 hover:text-[var(--fs-ink-strong)]">Xem trên bảng tin <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /></Link></>}
        </p>
        {post.aiFlags.length > 0 && (
          <p className="mt-2 text-[var(--fs-ink-muted)]">AI gắn cờ: {post.aiFlags.map((f) => AI_FLAG_LABEL[f] ?? f).join(' · ')}</p>
        )}
        {flagCount > 0 && Object.keys(flagReasons).length > 0 && (
          <p className="mt-2">
            Lý do báo cáo: {(Object.entries(flagReasons) as [FlagReason, number][])
              .sort((a, b) => b[1] - a[1]).map(([reason, n]) => `${FLAG_REASON_LABEL[reason]} (${n})`).join(' · ')}
          </p>
        )}
        {burst && <p className="mt-3"><span className="inline-block rounded-md bg-[var(--fs-warn-soft)] px-3 py-2 text-[var(--fs-warn-ink)]">Đồng tình bất thường: {burst.reports} lượt từ {burst.distinctIps} IP trong 2 giờ. Cần kiểm tra thêm.</span></p>}
        {postActions(post)}
      </article>
    );
  };

  const tabButton = (key: TabKey, label: string, count: number, urgent = false) => (
    <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => chooseTab(key)}
      className={`zen-focus pressable inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full border-2 px-4 text-[0.9375rem] font-semibold transition-colors ${
        tab === key
          ? 'border-[var(--fs-ink-strong)] bg-[var(--fs-ink-strong)] text-[var(--fs-canvas)]'
          : 'border-[var(--fs-border-subtle)] text-[var(--fs-ink-base)] hover:border-[var(--fs-ink-strong)] hover:bg-[var(--fs-surface-subtle)]'
      }`}>
      {label}
      <span className={`fs-num min-w-6 rounded-full px-1.5 text-center text-[0.8125rem] ${
        urgent && count > 0 ? (key === 'bi-bao-cao' ? 'bg-[var(--fs-danger)] text-[var(--fs-canvas)]' : 'bg-[var(--fs-warn-solid)] text-black')
          : tab === key ? 'bg-[var(--fs-canvas)] text-[var(--fs-ink-strong)]' : 'bg-[var(--fs-surface-elevated)]'
      }`}>{count}</span>
    </button>
  );

  const currentTab = TABS.find((t) => t.key === tab);

  return (
    <div className="mx-auto max-w-4xl space-y-5 text-base">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-[62ch] text-[var(--fs-ink-muted)]">Duyệt bài của cộng đồng. Hàng đợi tự kiểm tra bài mới mỗi 20 giây. Bình luận do AI lọc tự động lúc gửi.</p>
        <button type="button" disabled={loading || busy !== null} onClick={() => { setIncoming(0); void load(); }}
          className={`${BTN} ${TONE.neutral}`}>
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" /> Tải lại
        </button>
      </div>

      {incoming > 0 && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--fs-radius-card)] border-2 border-[var(--fs-ink-strong)] bg-[var(--fs-surface-elevated)] px-4 py-3">
          <span className="inline-flex items-center gap-2 font-semibold"><Bell className="h-5 w-5" aria-hidden="true" /> Có {incoming} bài mới vừa được gửi vào hàng đợi.</span>
          <button type="button" className={`${BTN} ${TONE.neutral}`} onClick={() => { setIncoming(0); chooseTab(counts['cho-duyet'] ? 'cho-duyet' : 'dang-hien'); }}>Xem ngay</button>
        </div>
      )}
      {error && <p role="alert" className="rounded-[var(--fs-radius-card)] border-2 border-[var(--fs-danger)] bg-[var(--fs-danger-soft)] p-4 text-[var(--fs-danger-ink)]">{error}</p>}
      {notice && <p role="status" aria-live="polite" className="rounded-[var(--fs-radius-card)] border border-[var(--fs-safe-border)] bg-[var(--fs-safe-soft)] px-4 py-3 text-[var(--fs-safe-ink)]">{notice}</p>}

      <div role="tablist" aria-label="Lọc bài theo trạng thái" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {TABS.map((t) => tabButton(t.key, t.label, counts[t.key] ?? 0, t.key === 'cho-duyet' || t.key === 'bi-bao-cao'))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-[220px] flex-1">
          <span className="sr-only">Tìm theo tiêu đề, nội dung hoặc mã bài</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fs-ink-muted)]" aria-hidden="true" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tìm tiêu đề, nội dung, mã bài…"
            className="zen-focus min-h-11 w-full rounded-[var(--fs-radius-input)] border-2 border-[var(--fs-border-subtle)] bg-[var(--fs-surface-subtle)] pl-9 pr-3 hover:border-[var(--fs-border-strong)]" />
        </label>
        <div role="group" aria-label="Lọc theo mức độ" className="flex flex-wrap gap-1.5">
          {(['ALL', 'DISCUSSION', 'WARNING', 'SERIOUS'] as const).map((level) => (
            <button key={level} type="button" aria-pressed={severity === level} onClick={() => setSeverity(level)}
              className={`zen-focus pressable min-h-11 rounded-full border-2 px-3 text-[0.875rem] font-semibold transition-colors ${
                severity === level ? 'border-[var(--fs-ink-strong)] bg-[var(--fs-ink-strong)] text-[var(--fs-canvas)]'
                  : 'border-[var(--fs-border-subtle)] hover:border-[var(--fs-ink-strong)] hover:bg-[var(--fs-surface-subtle)]'
              }`}>
              {level === 'ALL' ? 'Mọi mức độ' : SEVERITY_LABEL[level]}
            </button>
          ))}
        </div>
      </div>

      <section role="tabpanel" aria-label={currentTab?.label} className="space-y-4">
        <p className="text-[0.9375rem] text-[var(--fs-ink-muted)]">{currentTab?.hint}</p>
        {loading && !data && <p className="zen-card p-5 text-[var(--fs-ink-muted)]">Đang tải hàng đợi…</p>}
        {data && visiblePosts.length === 0 && (
          <p className="zen-card p-5 text-[var(--fs-ink-muted)]">{query || severity !== 'ALL' ? 'Không có bài khớp bộ lọc.' : 'Không có bài nào trong mục này.'}</p>
        )}
        {visiblePosts.map(postCard)}
      </section>
    </div>
  );
}
