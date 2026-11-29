import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { BookOpen, ExternalLink, Flame, HeartHandshake, ShieldQuestion } from 'lucide-react';
import { RecoveryPlan } from '@/components/assistant/RecoveryPlan';
import { AwarenessQuiz } from '@/components/community/AwarenessQuiz';
import { plainTypology } from '@/components/shared/plain-copy';
import { getAwarenessLessons, getAwarenessQuiz, type AwarenessLesson } from '@/lib/awareness';
import { pickTrendingPost, TRENDING_WINDOW_DAYS, type TrendingPost } from '@/lib/community/trending';
import { getServerRepos } from '@/lib/db';
import { SCAM_TYPOLOGY_LABELS_VI } from '@/shared/constants';

export const metadata: Metadata = {
  title: 'Tự vệ — FinShield AI',
  description: 'Xử lý nhanh khi lỡ bị lừa và nhận biết các chiêu trò lừa đảo phổ biến.',
};

// Bài "Chiêu mới tuần này" đọc từ kho dữ liệu lúc render — không dựng tĩnh để số liệu luôn mới.
export const dynamic = 'force-dynamic';

async function getTrendingPost(): Promise<TrendingPost | null> {
  try {
    const sinceIso = new Date(Date.now() - TRENDING_WINDOW_DAYS * 86_400_000).toISOString();
    const candidates = await getServerRepos().community.listVerifiedSince(sinceIso, 1);
    return pickTrendingPost(candidates);
  } catch {
    // Kho dữ liệu lỗi thì ẩn khu "Chiêu mới tuần này", phần còn lại vẫn hiện từ dữ liệu tĩnh.
    return null;
  }
}

function TrendingCard({ post }: { post: TrendingPost }) {
  const excerpt = post.body.length > 180 ? `${post.body.slice(0, 180).trimEnd()}…` : post.body;
  return (
    <section aria-labelledby="trending-heading" className="zen-card p-5">
      <div className="flex items-start gap-3">
        <Flame className="mt-0.5 h-5 w-5 shrink-0 text-[var(--fs-warn)]" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 id="trending-heading" className="fs-heading text-[1.1875rem] text-[var(--fs-ink-strong)]">
              Chiêu mới tuần này
            </h3>
            {post.isSeed && (
              <span className="rounded-full bg-[var(--fs-surface-subtle)] px-3 py-0.5 text-base font-semibold text-[var(--fs-ink-muted)]">
                Bài mẫu
              </span>
            )}
          </div>
          <p className="mt-1 text-base leading-relaxed text-[var(--fs-ink-muted)]">
            Bài được cộng đồng đồng tình nhiều nhất trong 7 ngày qua, đã được chuyên viên xác minh.
          </p>
          <Link
            href={`/bai/${post.id}`}
            className="zen-focus mt-3 block rounded-[var(--fs-radius-card-sm)] border border-[var(--fs-border-subtle)] bg-[var(--fs-surface-subtle)] p-4 hover:border-[var(--fs-border-strong)]"
          >
            <span className="block text-base font-bold leading-snug text-[var(--fs-ink-strong)]">{post.title}</span>
            <span className="mt-1 block text-base leading-relaxed text-[var(--fs-ink-muted)]">{excerpt}</span>
            <span className="mt-2 flex flex-wrap items-center gap-2 text-base">
              <span className="rounded-full bg-[var(--fs-warn-soft)] px-3 py-0.5 font-bold text-[var(--fs-warn-ink)]">
                {plainTypology(SCAM_TYPOLOGY_LABELS_VI[post.typology])}
              </span>
              <span className="text-[var(--fs-ink-muted)]">
                <span className="fs-num">{post.reportCount}</span> lượt đồng tình · <span className="fs-num">{post.commentCount}</span> bình luận
              </span>
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}

function CharityCard({ lesson }: { lesson: AwarenessLesson }) {
  return (
    <section aria-labelledby="charity-heading" className="zen-card p-5">
      <div className="flex items-start gap-3">
        <HeartHandshake className="mt-0.5 h-5 w-5 shrink-0 text-[var(--fs-brand-ink)]" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <h3 id="charity-heading" className="fs-heading text-[1.1875rem] text-[var(--fs-ink-strong)]">
            Quyên góp an toàn
          </h3>
          <p className="mt-1.5 text-base leading-relaxed text-[var(--fs-ink-muted)]">{lesson.summary}</p>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-base leading-relaxed text-[var(--fs-ink-base)]">
            {lesson.tips.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
          <Link
            href="/kiem-tra"
            className="zen-focus mt-3 inline-flex min-h-[48px] items-center gap-1.5 text-base font-semibold text-[var(--fs-brand-ink)] underline underline-offset-4"
          >
            Kiểm tra lời kêu gọi trước khi ủng hộ →
          </Link>
        </div>
      </div>
    </section>
  );
}

function LessonCard({ lesson }: { lesson: AwarenessLesson }) {
  return (
    <details className="zen-card group p-5">
      <summary className="zen-focus flex min-h-[48px] cursor-pointer list-none items-start justify-between gap-3 rounded-[var(--fs-radius-control)]">
        <span>
          <span className="block text-base font-bold leading-snug text-[var(--fs-ink-strong)]">{lesson.title}</span>
          <span className="mt-1 block text-base leading-relaxed text-[var(--fs-ink-muted)]">{lesson.summary}</span>
        </span>
        <span
          className="mt-1 shrink-0 text-xl leading-none text-[var(--fs-ink-muted)] transition-transform group-open:rotate-45"
          aria-hidden="true"
        >
          +
        </span>
      </summary>
      <div className="mt-3 border-t border-[var(--fs-border-pale)] pt-3">
        <ul className="list-disc space-y-1.5 pl-5 text-base leading-relaxed text-[var(--fs-ink-base)]">
          {lesson.tips.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
        <p className="mt-3 text-base font-semibold text-[var(--fs-ink-muted)]">Nguồn đã đối chiếu:</p>
        <ul className="mt-1 space-y-1">
          {lesson.sources.map((source) => (
            <li key={source.url}>
              <a
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="zen-focus inline-block min-h-[48px] max-w-full py-3 text-base leading-snug text-[var(--fs-uv-ink)] underline underline-offset-4 [overflow-wrap:anywhere] hover:text-[var(--fs-ink-strong)]"
              >
                <ExternalLink className="mr-1.5 inline-block h-4 w-4 align-text-bottom" aria-hidden="true" />
                {source.name} <span className="text-[var(--fs-ink-muted)]">(tra <span className="fs-num">{source.checkedAt}</span>)</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </details>
  );
}

/**
 * Trang tab "Tự vệ" (`/tu-ve`):
 * - Thẻ đầu tiên là kế hoạch xử lý "Lỡ bị lừa hoặc lỡ chuyển tiền?" (`RecoveryPlan`, Task 11).
 * - Khu "Nhận biết": chiêu mới tuần này (bài VERIFIED nhiều đồng tình nhất 7 ngày qua, ẩn khi không có),
 *   quyên góp an toàn, các bài học có nguồn, và quiz tự kiểm tra 5 câu (chạy trên máy, không gọi AI).
 */
export default async function TuVePage() {
  const trending = await getTrendingPost();
  const lessons = getAwarenessLessons();
  const charityLesson = lessons.find((lesson) => lesson.id === 'safe-charity-donation');
  const otherLessons = lessons.filter((lesson) => lesson.id !== 'safe-charity-donation');
  const quiz = getAwarenessQuiz();

  return (
    <main className="mx-auto w-full max-w-[600px] space-y-5 px-4 py-6 sm:px-6 sm:py-8">
      <header>
        <h1 className="fs-display text-[clamp(30px,5vw,42px)] text-[var(--fs-ink-strong)]">Tự vệ</h1>
        <p className="mt-2 text-base leading-relaxed text-[var(--fs-ink-muted)]">
          Lập ngay danh sách việc cần làm nếu bạn lỡ chuyển tiền và học cách nhận ra các chiêu lừa đảo mới.
        </p>
      </header>

      <RecoveryPlan />

      <h2 className="fs-heading flex items-center gap-2 pt-2 text-[1.375rem] text-[var(--fs-ink-strong)]">
        <BookOpen className="h-5 w-5 text-[var(--fs-uv)]" aria-hidden="true" />
        Nhận biết
      </h2>

      {trending && <TrendingCard post={trending} />}

      {charityLesson && <CharityCard lesson={charityLesson} />}

      {otherLessons.map((lesson) => (
        <LessonCard key={lesson.id} lesson={lesson} />
      ))}

      <section aria-labelledby="quiz-heading" className="zen-card p-5">
        <div className="flex items-start gap-3">
          <ShieldQuestion className="mt-0.5 h-5 w-5 shrink-0 text-[var(--fs-uv)]" aria-hidden="true" />
          <div>
            <h3 id="quiz-heading" className="fs-heading text-[1.1875rem] text-[var(--fs-ink-strong)]">
              Thử sức: 5 câu hỏi
            </h3>
            <p className="mt-1.5 text-base leading-relaxed text-[var(--fs-ink-muted)]">
              Chọn đáp án bạn thấy đúng; mỗi câu xong sẽ có giải thích ngắn. Làm ngay trên máy, không cần mạng.
            </p>
          </div>
        </div>
        <div className="mt-4">
          <AwarenessQuiz questions={quiz} />
        </div>
      </section>
    </main>
  );
}
