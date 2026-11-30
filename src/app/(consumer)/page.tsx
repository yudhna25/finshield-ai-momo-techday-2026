'use client';

import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import { MessageSquarePlus } from 'lucide-react';
import { OnboardingGroupSheet } from '@/components/community/OnboardingGroupSheet';
import { FeedList } from '@/components/community/FeedList';
import { PostComposerSheet } from '@/components/community/PostComposerSheet';
import { fetchFeed, type CommunityFeedPost } from '@/components/community/community-client';
import { COMPOSER_PLACEHOLDER } from '@/components/community/community-copy';
import { consumeComposerPrefill } from '@/components/community/composer-prefill';
import type { CommunityDraft } from '@/components/community/draft-from-verdict';
import { readProfile, setGroup } from '@/components/community/device-profile';

const AssistantFab = dynamic(() => import('@/components/assistant/AssistantFab'), { ssr: false });

function CommunityHome() {
  const searchParams = useSearchParams();
  const [askGroup, setAskGroup] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const [draft, setDraft] = useState<CommunityDraft | null>(null);
  const [posts, setPosts] = useState<CommunityFeedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const requestId = useRef(0);

  const loadFeed = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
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

  useEffect(() => {
    setAskGroup(!readProfile().onboarded);
    void loadFeed();
    return () => { requestId.current += 1; };
  }, [loadFeed]);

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

  const compose = () => {
    setDraft(null);
    setComposerOpen(true);
  };

  return (
    <main className="mx-auto w-full max-w-[600px] px-4 py-6 sm:px-6 sm:py-8">
      <OnboardingGroupSheet
        open={askGroup}
        onPick={(group) => {
          setGroup(group);
          setAskGroup(false);
          void loadFeed();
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

      <h1 className="fs-heading text-[clamp(28px,5vw,36px)] text-[var(--fs-ink-strong)]">Cộng đồng chống lừa đảo</h1>
      <p className="mt-3 text-base leading-relaxed text-[var(--fs-ink-muted)]">
        Chia sẻ chiêu lừa bạn gặp. Cùng cảnh giác trước khi chuyển tiền.
      </p>
      <button
        type="button"
        onClick={compose}
        className="pressable zen-focus mt-5 flex min-h-[64px] w-full items-center gap-3 rounded-[var(--fs-radius-card)] bg-[var(--fs-brand)] p-4 text-left text-base font-semibold text-[var(--fs-on-brand)] hover:bg-[var(--fs-brand-hover)]"
      >
        <MessageSquarePlus className="h-6 w-6 shrink-0" aria-hidden="true" />
        <span>{COMPOSER_PLACEHOLDER}</span>
      </button>
      <section aria-labelledby="feed-title" className="mt-7">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="feed-title" className="fs-heading text-[1.25rem] text-[var(--fs-ink-strong)]">Cảnh báo từ cộng đồng</h2>
          <button type="button" onClick={() => void loadFeed()} disabled={loading}
            className="zen-focus min-h-[48px] rounded-[var(--fs-radius-control)] px-3 text-base text-[var(--fs-ink-muted)] underline underline-offset-4 hover:text-[var(--fs-ink-strong)] disabled:opacity-50">
            Tải lại bảng tin
          </button>
        </div>
        <FeedList posts={posts} loading={loading} error={error} onCompose={compose} onRetry={() => void loadFeed()} />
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
