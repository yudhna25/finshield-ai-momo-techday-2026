'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import { RefreshCw, UserRound } from 'lucide-react';
import { OnboardingGroupSheet } from '@/components/community/OnboardingGroupSheet';
import { FeedList } from '@/components/community/FeedList';
import { PostComposerSheet } from '@/components/community/PostComposerSheet';
import { fetchFeed, type CommunityFeedPost } from '@/components/community/community-client';
import { consumeComposerPrefill } from '@/components/community/composer-prefill';
import type { CommunityDraft } from '@/components/community/draft-from-verdict';
import { readProfile, setGroup } from '@/components/community/device-profile';
import { useAppShell } from '@/components/shared/AppShell';
import { haptic } from '@/components/shared/motion';
import { markPageReady } from '@/components/shared/Preloader';
import { FEED_FILTERS, readFeedFilter } from '@/components/shared/NavPanel';

const AssistantFab = dynamic(() => import('@/components/assistant/AssistantFab'), { ssr: false });

const PULL_TRIGGER = 90; // px kéo (sau giảm chấn) để làm mới
const MIN_REFRESH_MS = 900; // đủ để thấy logo quét sáng

function CommunityHome() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const filter = readFeedFilter(searchParams.get('bang-tin'));
  const { setLogoState } = useAppShell();
  const [askGroup, setAskGroup] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const [draft, setDraft] = useState<CommunityDraft | null>(null);
  const [posts, setPosts] = useState<CommunityFeedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [feedKey, setFeedKey] = useState(0);
  const [error, setError] = useState<string>();
  const [pull, setPull] = useState(0);
  const [dragging, setDragging] = useState(false);
  const requestId = useRef(0);

  const loadFeed = useCallback(async (soft = false) => {
    const id = ++requestId.current;
    if (!soft) setLoading(true);
    setError(undefined);
    try {
      const fresh = await fetchFeed();
      if (requestId.current === id) setPosts(fresh);
    } catch {
      if (requestId.current === id) setError('Chưa tải được bảng tin. Bạn thử tải lại nhé.');
    } finally {
      if (requestId.current === id) setLoading(false);
    }
  }, []);

  // Bảng tin đầu tiên đã có (hoặc đã báo lỗi): preloader được rút.
  useEffect(() => { if (!loading) markPageReady(); }, [loading]);

  /** Làm mới có hiệu ứng: logo trên thanh trên quét sáng, bài mới hiện lần lượt. */
  const refresh = useCallback(async () => {
    if (refreshing) return;
    haptic([10, 40, 10]);
    setRefreshing(true);
    setLogoState({ pull: 0, loading: true });
    const started = Date.now();
    await loadFeed(true);
    const wait = MIN_REFRESH_MS - (Date.now() - started);
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    setFeedKey((k) => k + 1);
    setRefreshing(false);
    setPull(0);
    setLogoState({ pull: 0, loading: false });
  }, [loadFeed, refreshing, setLogoState]);

  useEffect(() => {
    setAskGroup(!readProfile().onboarded);
    void loadFeed();
    return () => {
      requestId.current += 1;
      setLogoState({ pull: 0, loading: false });
    };
  }, [loadFeed, setLogoState]);

  // Kéo để làm mới (điện thoại): chỉ khi đang ở đầu trang.
  useEffect(() => {
    let startY: number | null = null;
    let current = 0;
    const onStart = (e: TouchEvent) => {
      if (window.scrollY > 0 || refreshing || composerOpen || askGroup) return;
      startY = e.touches[0].clientY;
    };
    const onMove = (e: TouchEvent) => {
      if (startY === null) return;
      const dy = e.touches[0].clientY - startY;
      if (dy <= 0) { current = 0; setPull(0); return; }
      if (e.cancelable) e.preventDefault();
      current = Math.min(140, dy * 0.5);
      setDragging(true);
      setPull(current);
      setLogoState({ pull: Math.min(1, current / PULL_TRIGGER), loading: false });
    };
    const onEnd = () => {
      if (startY === null) return;
      startY = null;
      setDragging(false);
      if (current >= PULL_TRIGGER) {
        setPull(56);
        void refresh();
      } else {
        setPull(0);
        setLogoState({ pull: 0, loading: false });
      }
      current = 0;
    };
    window.addEventListener('touchstart', onStart, { passive: true });
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('touchend', onEnd);
    window.addEventListener('touchcancel', onEnd);
    return () => {
      window.removeEventListener('touchstart', onStart);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onEnd);
      window.removeEventListener('touchcancel', onEnd);
    };
  }, [refresh, refreshing, composerOpen, askGroup, setLogoState]);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get('soan-canh-bao') !== '1') return;
    try {
      setDraft(consumeComposerPrefill(url.search, window.sessionStorage));
    } catch {
      setDraft(null);
    }
    setComposerOpen(true);
    url.searchParams.delete('soan-canh-bao');
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
  }, [searchParams]);

  const visible = useMemo(() => {
    if (filter === 'da-xac-minh') return posts.filter((p) => p.status === 'VERIFIED');
    if (filter === 'moi-nhat') return [...posts].sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
    return posts;
  }, [posts, filter]);

  const compose = () => {
    haptic(8);
    setDraft(null);
    setComposerOpen(true);
  };
  const filterLabel = FEED_FILTERS.find((f) => f.key === filter)?.label ?? 'Dành cho bạn';

  return (
    <main className="mx-auto w-full max-w-[640px] lg:border-x lg:border-[var(--fs-border-pale)]">
      <OnboardingGroupSheet
        open={askGroup}
        onPick={(group, urgent) => {
          setGroup(group);
          setAskGroup(false);
          // Đang cần giúp gấp: vào thẳng Kiểm tra thay vì bảng tin (flow Team Lead chốt 01/12).
          if (urgent) router.push('/kiem-tra');
          else void loadFeed();
        }}
      />
      <PostComposerSheet
        open={composerOpen && !askGroup}
        prefill={draft}
        onClose={() => setComposerOpen(false)}
        onCreated={(post) => {
          requestId.current += 1;
          setLoading(false);
          setError(undefined);
          setPosts((current) => [post, ...current.filter((item) => item.id !== post.id)]);
        }}
      />

      <h1 className="sr-only">Cộng đồng chống lừa đảo, {filterLabel}</h1>

      <div className="sticky top-0 z-20 hidden items-center justify-between border-b border-[var(--fs-border-pale)] bg-[var(--fs-canvas)]/90 px-4 py-3 backdrop-blur-md lg:flex">
        <p className="text-base font-bold text-[var(--fs-ink-strong)]">{filterLabel}</p>
        <button
          type="button"
          onClick={() => void refresh()}
          disabled={refreshing || loading}
          className="pressable zen-focus inline-flex min-h-[40px] items-center gap-2 rounded-full border border-[var(--fs-border-subtle)] px-4 text-base font-semibold text-[var(--fs-ink-strong)] hover:bg-[var(--fs-neutral-soft)] disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'fs-spinner' : ''}`} aria-hidden="true" />
          Tải lại
        </button>
      </div>

      {/* Chỗ chờ khi kéo để làm mới: vòng xoay nhỏ như Threads. */}
      <div aria-live="polite" className="flex items-end justify-center overflow-hidden" style={{ height: pull, transition: dragging ? 'none' : 'height 380ms var(--fs-ease-emphasized)' }}>
        {pull > 0 && (
          <span className="mb-3 inline-flex h-7 w-7 items-center justify-center" style={{ opacity: Math.min(1, pull / PULL_TRIGGER) }}>
            <span
              className={`h-6 w-6 rounded-full border-2 border-[var(--fs-border-strong)] border-t-[var(--fs-ink-strong)] ${refreshing ? 'fs-spinner' : ''}`}
              style={refreshing ? undefined : { transform: `rotate(${pull * 4}deg)` }}
            />
            {refreshing && <span className="sr-only">Đang làm mới bảng tin…</span>}
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={compose}
        className="zen-focus group flex w-full items-center gap-3 border-b border-[var(--fs-border-pale)] px-4 py-4 text-left transition-colors hover:bg-[var(--fs-neutral-soft)]"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--fs-neutral-soft-hover)] text-[var(--fs-ink-muted)]" aria-hidden="true">
          <UserRound className="h-5 w-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-base font-semibold text-[var(--fs-ink-strong)]">Có gì mới?</span>
          <span className="block truncate text-base text-[var(--fs-ink-subtle)]">Bạn vừa gặp chiêu lừa nào? Đăng cảnh báo…</span>
        </span>
        <span className="pressable hidden rounded-full border border-[var(--fs-border-strong)] px-4 py-1.5 text-base font-bold text-[var(--fs-ink-strong)] transition-transform group-hover:scale-105 sm:inline-flex">Đăng</span>
      </button>

      <section aria-labelledby="feed-heading">
        <h2 id="feed-heading" className="sr-only">Cảnh báo từ cộng đồng</h2>
        <FeedList key={feedKey} posts={visible} loading={loading} error={error} onCompose={compose} onRetry={() => void loadFeed()} />
      </section>

      <AssistantFab disabled={askGroup || composerOpen} onDraftToCommunity={(assistantDraft) => {
        try { setDraft(consumeComposerPrefill('?soan-canh-bao=1', window.sessionStorage) ?? assistantDraft); }
        catch { setDraft(assistantDraft); }
        setComposerOpen(true);
      }} />
    </main>
  );
}

export default function ConsumerHomePage() {
  return <Suspense fallback={<p role="status" className="p-6 text-base">Đang tải bảng tin…</p>}><CommunityHome /></Suspense>;
}
