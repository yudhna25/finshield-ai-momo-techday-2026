'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowDown,
  ArrowRight,
  Bot,
  CheckCircle2,
  Clock,
  Code2,
  Eye,
  KeyRound,
  Lock,
  Radar,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { STORY_CHAPTERS, STORY_TOTAL_READ_SECONDS, type StoryChapter } from './story-chapters';
import styles from './StoryExperience.module.css';

const TONE_BADGE: Record<StoryChapter['tone'], string> = {
  danger: 'border-[var(--fs-danger-border)] bg-[var(--fs-danger-soft)] text-[var(--fs-danger-ink)]',
  brand: 'border-[var(--fs-brand-border)] bg-[var(--fs-brand-soft)] text-[var(--fs-brand-ink)]',
  safe: 'border-[var(--fs-safe-border)] bg-[var(--fs-safe-soft)] text-[var(--fs-safe-ink)]',
  info: 'border-[var(--fs-info-border)] bg-[var(--fs-info-soft)] text-[var(--fs-info-ink)]',
  neutral: 'border-[var(--fs-border-subtle)] bg-[var(--fs-surface-subtle)] text-[var(--fs-ink-strong)]',
};

const TONE_DOT: Record<StoryChapter['tone'], string> = {
  danger: 'bg-[var(--fs-danger)]',
  brand: 'bg-[var(--fs-brand)]',
  safe: 'bg-[var(--fs-safe)]',
  info: 'bg-[var(--fs-info)]',
  neutral: 'bg-[var(--fs-neutral-solid)]',
};

const CHAPTER_ICONS = [ShieldAlert, ScanSearch, KeyRound, Bot, ShieldCheck] as const;

function ChapterEvidenceDiagram({ index }: { index: number }) {
  if (index === 0) {
    return (
      <div className="mt-5 rounded-2xl border border-[var(--fs-danger-border)] bg-[var(--fs-surface-subtle)] p-4">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--fs-danger-ink)]">
          Khoảng trống trước giây phút bấm &quot;Chuyển tiền&quot;
        </p>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
          <div className="rounded-xl border border-[var(--fs-border-pale)] bg-[var(--fs-surface)] p-3">
            <p className="text-[11px] font-medium text-[var(--fs-ink-muted)]">Lớp đã có</p>
            <p className="mt-1 text-[13px] font-semibold text-[var(--fs-ink-strong)]">Sinh trắc học QĐ 2345</p>
            <p className="mt-1 text-xs text-[var(--fs-ink-muted)]">Chặn kẻ trộm tài khoản, nhưng nạn nhân tự quét mặt.</p>
          </div>
          <div className="rounded-xl border border-[var(--fs-danger-border)] bg-[var(--fs-danger-soft)] p-3">
            <p className="text-[11px] font-semibold text-[var(--fs-danger-ink)]">Điểm mù tâm lý</p>
            <p className="mt-1 text-[13px] font-semibold text-[var(--fs-ink-strong)]">Cuộc gọi · Chat · Bill giả</p>
            <p className="mt-1 text-xs text-[var(--fs-danger-ink)]">Diễn ra ngoài app thanh toán, nạn nhân hoảng loạn làm theo.</p>
          </div>
          <div className="rounded-xl border border-[var(--fs-safe-border)] bg-[var(--fs-safe-soft)] p-3">
            <p className="text-[11px] font-semibold text-[var(--fs-safe-ink)]">Lớp FinShield bổ sung</p>
            <p className="mt-1 text-[13px] font-semibold text-[var(--fs-ink-strong)]">Kiểm trước bằng bằng chứng</p>
            <p className="mt-1 text-xs text-[var(--fs-safe-ink)]">Can thiệp trước lúc xác nhận + kéo người thân vào kịp thời.</p>
          </div>
        </div>
      </div>
    );
  }

  if (index === 1) {
    return (
      <div className="mt-5 rounded-2xl border border-[var(--fs-brand-border)] bg-[var(--fs-surface-subtle)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--fs-brand-ink)]">
            Sổ cái bằng chứng: X-Ray ELA &amp; Kill-Chain 4 pha
          </p>
          <span className="rounded-full bg-[var(--fs-brand-soft)] px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-[var(--fs-brand-ink)]">
            L1 &lt; 50ms · Vision AI chỉ nâng rủi ro
          </span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            ['1. Mồi nhử', 'Giả tổng đài / hoàn tiền', true],
            ['2. Cô lập', 'Giữ máy · giữ bí mật', true],
            ['3. Hối thúc', 'Trừ tiền sau 15 phút', true],
            ['4. Chiếm quyền', 'Cài APK / đọc OTP', true],
          ].map(([phase, desc, active]) => (
            <div
              key={String(phase)}
              className={`rounded-xl border p-2.5 ${
                active
                  ? 'border-[var(--fs-danger-border)] bg-[var(--fs-danger-soft)]'
                  : 'border-[var(--fs-border-pale)] bg-[var(--fs-surface)]'
              }`}
            >
              <p className="text-xs font-semibold text-[var(--fs-ink-strong)]">{phase}</p>
              <p className="mt-0.5 text-[11px] text-[var(--fs-ink-muted)]">{desc}</p>
            </div>
          ))}
        </div>
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--fs-border-pale)] bg-[var(--fs-surface)] px-3 py-2 text-xs">
          <span className="font-medium text-[var(--fs-ink-strong)]">
            Vùng số tiền biên lai giả (<code className="font-mono">8.500.000 đ</code>)
          </span>
          <span className="font-mono font-semibold tabular-nums text-[var(--fs-danger)]">
            EXIF Photoshop + ELA 75/100 · Heatmap 192 ô
          </span>
        </div>
      </div>
    );
  }

  if (index === 2) {
    return (
      <div className="mt-5 rounded-2xl border border-[var(--fs-safe-border)] bg-[var(--fs-surface-subtle)] p-4">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--fs-safe-ink)]">
          Cơ chế Hai Chìa Khoá (Two-Key Guardian)
        </p>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
          <div className="rounded-xl border border-[var(--fs-border-pale)] bg-[var(--fs-surface)] p-3">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--fs-info-soft)] text-[var(--fs-info)]">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <p className="mt-2 text-xs font-semibold text-[var(--fs-ink-strong)]">Chìa khoá 1 · Người gửi</p>
            <p className="mt-0.5 text-[11.5px] text-[var(--fs-ink-muted)]">
              Phanh 15 giây + Khoá 30 phút (mô phỏng) khi CRITICAL đang gọi lạ.
            </p>
          </div>
          <div className="rounded-xl border border-[var(--fs-brand-border)] bg-[var(--fs-brand-soft)] p-3">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--fs-surface)] font-mono text-xs font-semibold text-[var(--fs-brand)]">
              #4
            </span>
            <p className="mt-2 text-xs font-semibold text-[var(--fs-ink-strong)]">Mã đối chiếu 4 số</p>
            <p className="mt-0.5 text-[11.5px] text-[var(--fs-brand-ink)]">
              &quot;CallerCheck gia đình&quot; xác nhận đúng người thân, không bị giả danh.
            </p>
          </div>
          <div className="rounded-xl border border-[var(--fs-safe-border)] bg-[var(--fs-safe-soft)] p-3">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--fs-surface)] text-[var(--fs-safe)]">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <p className="mt-2 text-xs font-semibold text-[var(--fs-ink-strong)]">Chìa khoá 2 · Người thân</p>
            <p className="mt-0.5 text-[11.5px] text-[var(--fs-safe-ink)]">
              Trang sáng AAA chữ lớn + 4 lời nhắn nhanh đồng bộ Realtime 1 chạm.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (index === 3) {
    return (
      <div className="mt-5 rounded-2xl border border-[var(--fs-info-border)] bg-[var(--fs-surface-subtle)] p-4">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--fs-info-ink)]">
          Vòng lặp khép kín: 1 báo cáo ẩn danh → Luật bảo vệ toàn mạng lưới
        </p>
        <ol className="mt-3 grid gap-2 sm:grid-cols-4">
          {[
            ['1. Forensics', 'Trích thực thể HMAC & mẫu KB'],
            ['2. Mule Graph', 'Truy vết cụm tài khoản nhận'],
            ['3. Policy Draft', 'Soạn luật DRAFT_BY_AI'],
            ['4. Human Approve', 'Chuyên viên duyệt 1 chạm'],
          ].map(([title, desc], i) => (
            <li
              key={title}
              className={`rounded-xl border p-2.5 ${
                i === 3
                  ? 'border-[var(--fs-safe-border)] bg-[var(--fs-safe-soft)]'
                  : 'border-[var(--fs-border-pale)] bg-[var(--fs-surface)]'
              }`}
            >
              <p className="text-xs font-semibold text-[var(--fs-ink-strong)]">{title}</p>
              <p className="mt-0.5 text-[11px] text-[var(--fs-ink-muted)]">{desc}</p>
            </li>
          ))}
        </ol>
      </div>
    );
  }

  return (
    <div className="mt-5 rounded-2xl border border-[var(--fs-safe-border)] bg-[var(--fs-safe-soft)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.04em] text-[var(--fs-safe-ink)]">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          Kiểm chứng minh bạch &amp; sẵn sàng đối chiếu
        </p>
        <Link
          href="/trust"
          className="zen-focus inline-flex items-center gap-1 rounded-full bg-[var(--fs-neutral-solid)] px-3 py-1 text-xs font-semibold text-[var(--fs-on-neutral)] hover:bg-[var(--fs-neutral-hover)]"
        >
          Mở Trust Center
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-[var(--fs-safe-ink)]">
        Mọi chỉ số đo trên tập holdout tổng hợp (ADR-007); ảnh người dùng không lưu trữ và không dùng huấn luyện; API v1
        sẵn sàng xuất tín hiệu theo định dạng đề xuất SIMO-ready.
      </p>
    </div>
  );
}

export function StoryExperience() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [revealed, setRevealed] = useState<Set<number>>(() => new Set([0]));
  const [reducedMotion, setReducedMotion] = useState(false);
  const chapterRefs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const media = typeof window !== 'undefined' ? window.matchMedia?.('(prefers-reduced-motion: reduce)') : null;
    const isReduced = Boolean(media?.matches);
    setReducedMotion(isReduced);

    if (isReduced || typeof IntersectionObserver === 'undefined') {
      setRevealed(new Set(STORY_CHAPTERS.map((_, i) => i)));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const idx = Number((entry.target as HTMLElement).dataset.chapterIndex);
          if (!Number.isFinite(idx)) continue;
          if (entry.isIntersecting) {
            setRevealed((prev) => {
              if (prev.has(idx)) return prev;
              const next = new Set(prev);
              next.add(idx);
              return next;
            });
            if (entry.intersectionRatio >= 0.25) {
              setActiveIndex(idx);
            }
          }
        }
      },
      {
        rootMargin: '-18% 0px -32% 0px',
        threshold: [0.15, 0.3, 0.55],
      },
    );

    for (const el of chapterRefs.current) {
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, []);

  const jumpToChapter = (index: number) => {
    setActiveIndex(index);
    setRevealed((prev) => new Set(prev).add(index));
    const el = chapterRefs.current[index];
    if (el) {
      el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
    }
  };

  const progressPercent = Math.round(((activeIndex + 1) / STORY_CHAPTERS.length) * 100);
  const activeChapter = STORY_CHAPTERS[activeIndex] ?? STORY_CHAPTERS[0];

  return (
    <main className="min-h-[calc(100dvh-62px)] bg-[var(--fs-canvas)] pb-20 text-[var(--fs-ink-strong)]">
      {/* Fixed top reading progress hairline (visible on mobile 2-row navbar & desktop) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[3px] bg-transparent"
      >
        <div
          className="h-full bg-[var(--fs-brand)] transition-[width] duration-300 ease-out motion-reduce:transition-none"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <div className="mx-auto max-w-6xl px-4 pt-7 sm:px-6 sm:pt-10">
        {/* Editorial Story Hero */}
        <header className="zen-card overflow-hidden p-5 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--fs-brand-border)] bg-[var(--fs-brand-soft)] px-3 py-1 font-mono text-[11px] font-semibold text-[var(--fs-brand-ink)]">
              <Eye className="h-3.5 w-3.5 text-[var(--fs-brand)]" aria-hidden="true" />
              FinShield AI · Scrollytelling 5 Chương
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] px-3 py-1 font-mono text-[11px] tabular-nums text-[var(--fs-ink-muted)]">
              <Clock className="h-3 w-3" aria-hidden="true" />
              ~{STORY_TOTAL_READ_SECONDS} giây đọc
            </span>
          </div>

          <h1 className="mt-4 max-w-4xl text-[28px] font-semibold leading-[1.15] tracking-[-0.035em] text-[var(--fs-ink-strong)] sm:text-[40px]">
            Từ cảnh báo tài khoản đến bằng chứng minh bạch ngay trước giây phút chuyển tiền.
          </h1>
          <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-[var(--fs-ink-muted)] sm:text-[16.5px]">
            Hành trình 5 chương giải thích vì sao FinShield AI đặt <strong className="text-[var(--fs-ink-strong)]">bằng chứng</strong>{' '}
            và <strong className="text-[var(--fs-ink-strong)]">con người</strong> làm trung tâm — kết nối lá chắn B2C
            cho gia đình Việt Nam với vòng lặp Agentic Fraud Ops trong một hệ thống khép kín.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => jumpToChapter(0)}
              className="pressable zen-focus inline-flex min-h-[44px] items-center gap-2 rounded-[var(--fs-radius-control)] bg-[var(--fs-brand)] px-5 py-2.5 text-[14px] font-semibold text-[var(--fs-on-brand)] shadow-[var(--fs-shadow-2)] hover:bg-[var(--fs-brand-hover)]"
            >
              Đọc từ Chương 1
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
            </button>
            <Link
              href="/"
              className="pressable zen-focus inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--fs-radius-control)] border border-[var(--fs-border-subtle)] bg-[var(--fs-surface)] px-4 py-2.5 text-[13.5px] font-semibold text-[var(--fs-ink-strong)] hover:border-[var(--fs-border-strong)]"
            >
              <ShieldCheck className="h-4 w-4 text-[var(--fs-safe)]" aria-hidden="true" />
              Thử kiểm tra ngay
            </Link>
            <Link
              href="/trust"
              className="pressable zen-focus inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--fs-radius-control)] border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] px-4 py-2.5 text-[13.5px] font-medium text-[var(--fs-ink-base)] hover:border-[var(--fs-border-subtle)] hover:text-[var(--fs-ink-strong)]"
            >
              Trust Center &amp; Model Card →
            </Link>
          </div>
        </header>

        {/* Mobile / Tablet compact chapter jumper (wrapping cleanly, zero overflow) */}
        <nav aria-label="Điều hướng nhanh 5 chương" className="mt-5 flex flex-wrap gap-1.5 lg:hidden">
          {STORY_CHAPTERS.map((chapter, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={chapter.id}
                type="button"
                onClick={() => jumpToChapter(idx)}
                aria-current={isActive ? 'step' : undefined}
                className={`pressable zen-focus inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium ${
                  isActive
                    ? 'border-[var(--fs-border-active)] bg-[var(--fs-neutral-solid)] text-[var(--fs-on-neutral)]'
                    : 'border-[var(--fs-border-pale)] bg-[var(--fs-surface)] text-[var(--fs-ink-muted)]'
                }`}
              >
                <span className="font-mono text-[10.5px]">{chapter.number}</span>
                <span>{chapter.kicker.split('·')[1]?.trim() ?? chapter.kicker}</span>
              </button>
            );
          })}
        </nav>

        {/* 12-Col Scrollytelling Stage: Sticky Rail + 5 Narrative Chapters */}
        <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Desktop Sticky Chapter Rail */}
          <aside className="hidden lg:sticky lg:top-[84px] lg:col-span-4 lg:block">
            <div className="zen-card p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--fs-ink-muted)]">
                  Tiến độ đọc
                </p>
                <span className="font-mono text-xs font-semibold tabular-nums text-[var(--fs-brand-ink)]">
                  {activeIndex + 1}/{STORY_CHAPTERS.length} · {progressPercent}%
                </span>
              </div>

              <ol className="mt-4 space-y-2" aria-label="Danh sách 5 chương">
                {STORY_CHAPTERS.map((chapter, idx) => {
                  const isActive = idx === activeIndex;
                  const isSeen = revealed.has(idx);
                  return (
                    <li key={chapter.id}>
                      <button
                        type="button"
                        onClick={() => jumpToChapter(idx)}
                        aria-current={isActive ? 'step' : undefined}
                        className={`pressable zen-focus flex w-full items-start gap-3 rounded-xl border p-2.5 text-left transition-colors ${
                          isActive
                            ? 'border-[var(--fs-border-active)] bg-[var(--fs-surface-subtle)] shadow-[var(--fs-shadow-1)]'
                            : 'border-transparent hover:border-[var(--fs-border-pale)] hover:bg-[var(--fs-neutral-soft)]'
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-semibold ${
                            isActive
                              ? 'bg-[var(--fs-neutral-solid)] text-[var(--fs-on-neutral)]'
                              : isSeen
                                ? 'bg-[var(--fs-safe-soft)] text-[var(--fs-safe-ink)]'
                                : 'bg-[var(--fs-surface-subtle)] text-[var(--fs-ink-muted)]'
                          }`}
                        >
                          {chapter.number}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[12.5px] font-semibold leading-snug text-[var(--fs-ink-strong)]">
                            {chapter.kicker.split('·')[1]?.trim() ?? chapter.kicker}
                          </span>
                          <span className="mt-0.5 block font-mono text-[10.5px] tabular-nums text-[var(--fs-ink-muted)]">
                            ~{chapter.readSeconds} giây đọc
                          </span>
                        </span>
                        <span
                          className={`mt-2 h-2 w-2 shrink-0 rounded-full ${
                            isActive ? TONE_DOT[chapter.tone] : 'bg-[var(--fs-border-subtle)]'
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    </li>
                  );
                })}
              </ol>

              <div className="mt-4 rounded-xl border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] p-3.5 text-xs">
                <p className="font-semibold text-[var(--fs-ink-strong)]">Đang xem: {activeChapter.kicker}</p>
                <p className="mt-1 leading-relaxed text-[var(--fs-ink-muted)]">{activeChapter.metrics[0]?.value} — {activeChapter.metrics[0]?.label}</p>
              </div>
            </div>
          </aside>

          {/* 5 Narrative Chapters */}
          <div className="space-y-6 lg:col-span-8">
            {STORY_CHAPTERS.map((chapter, idx) => {
              const Icon = CHAPTER_ICONS[idx] ?? ShieldCheck;
              const isVisible = revealed.has(idx);
              const isActive = idx === activeIndex;

              return (
                <article
                  key={chapter.id}
                  id={chapter.id}
                  data-chapter-index={idx}
                  data-revealed={isVisible ? 'true' : 'false'}
                  ref={(el) => {
                    chapterRefs.current[idx] = el;
                  }}
                  className={`zen-card scroll-mt-24 p-5 sm:p-7 ${styles.chapterCard} ${
                    isVisible ? styles.chapterCardVisible : ''
                  } ${isActive ? styles.chapterCardActive : ''}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] font-semibold ${TONE_BADGE[chapter.tone]}`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      {chapter.kicker}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-[var(--fs-ink-muted)]">
                      Chương {chapter.number}/05 · ~{chapter.readSeconds}s
                    </span>
                  </div>

                  <h2 className="mt-3.5 text-[21px] font-semibold leading-snug tracking-[-0.025em] text-[var(--fs-ink-strong)] sm:text-[26px]">
                    {chapter.title}
                  </h2>

                  <p className="mt-3 text-[14.5px] leading-relaxed text-[var(--fs-ink-base)] sm:text-[15.5px]">
                    {chapter.summary}
                  </p>

                  <ul className="mt-4 space-y-2 text-[14px] leading-relaxed text-[var(--fs-ink-muted)]">
                    {chapter.points.map((point) => (
                      <li key={point} className="flex items-start gap-2.5">
                        <CheckCircle2
                          className="mt-1 h-4 w-4 shrink-0 text-[var(--fs-brand)]"
                          aria-hidden="true"
                        />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Bespoke Evidence Visual per Chapter */}
                  <ChapterEvidenceDiagram index={idx} />

                  {/* Verified Metrics Grid with Explicit Sources */}
                  <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                    {chapter.metrics.map((metric) => (
                      <div
                        key={metric.label}
                        className="rounded-2xl border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] p-3.5"
                      >
                        <p className="font-mono text-lg font-semibold tabular-nums tracking-[-0.02em] text-[var(--fs-ink-strong)]">
                          {metric.value}
                        </p>
                        <p className="mt-1 text-[12.5px] leading-snug text-[var(--fs-ink-base)]">{metric.label}</p>
                        <p className="mt-1.5 font-mono text-[10.5px] text-[var(--fs-ink-muted)]">
                          Nguồn: {metric.source}
                        </p>
                      </div>
                    ))}
                  </div>
                </article>
              );
            })}

            {/* Final Action Hub */}
            <section className="zen-card p-6 sm:p-7">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--fs-brand-ink)]">
                Trải nghiệm trực tiếp trong 3 phút
              </p>
              <h2 className="mt-2 text-xl font-semibold tracking-[-0.025em] text-[var(--fs-ink-strong)] sm:text-2xl">
                Kiểm chứng mọi tuyên bố trên sản phẩm đang chạy thật.
              </h2>
              <p className="mt-2 text-[14px] leading-relaxed text-[var(--fs-ink-muted)]">
                Toàn bộ dữ liệu demo trong cuộc thi là dữ liệu tổng hợp hợp pháp (domain{' '}
                <code className="font-mono text-xs">.example</code>, ngân hàng giả lập <code className="font-mono text-xs">DEMO Bank</code>).
              </p>

              <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                <Link
                  href="/trust"
                  className="pressable zen-focus flex items-center justify-between gap-3 rounded-2xl border border-[var(--fs-safe-border)] bg-[var(--fs-safe-soft)] p-4 text-left hover:border-[var(--fs-safe)]"
                >
                  <div>
                    <p className="text-[14px] font-semibold text-[var(--fs-safe-ink)]">Trust Center &amp; AI Model Card</p>
                    <p className="mt-0.5 text-xs text-[var(--fs-ink-muted)]">Xem đầy đủ số liệu holdout, quyền riêng tư &amp; giới hạn</p>
                  </div>
                  <Activity className="h-5 w-5 shrink-0 text-[var(--fs-safe)]" aria-hidden="true" />
                </Link>

                <Link
                  href="/"
                  className="pressable zen-focus flex items-center justify-between gap-3 rounded-2xl border border-[var(--fs-brand-border)] bg-[var(--fs-brand-soft)] p-4 text-left hover:border-[var(--fs-brand)]"
                >
                  <div>
                    <p className="text-[14px] font-semibold text-[var(--fs-brand-ink)]">Consumer Shield (/)</p>
                    <p className="mt-0.5 text-xs text-[var(--fs-ink-muted)]">Thử 5 kịch bản mẫu, X-Ray bill &amp; Khoá 30 phút</p>
                  </div>
                  <ShieldCheck className="h-5 w-5 shrink-0 text-[var(--fs-brand)]" aria-hidden="true" />
                </Link>

                <Link
                  href="/ops"
                  className="pressable zen-focus flex items-center justify-between gap-3 rounded-2xl border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] p-4 text-left hover:border-[var(--fs-border-subtle)]"
                >
                  <div>
                    <p className="text-[14px] font-semibold text-[var(--fs-ink-strong)]">Agentic Ops Workspace (/ops)</p>
                    <p className="mt-0.5 text-xs text-[var(--fs-ink-muted)]">Chạy 3 AI Agent, Mule Graph &amp; Duyệt luật 1 chạm</p>
                  </div>
                  <Radar className="h-5 w-5 shrink-0 text-[var(--fs-info)]" aria-hidden="true" />
                </Link>

                <Link
                  href="/developers"
                  className="pressable zen-focus flex items-center justify-between gap-3 rounded-2xl border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] p-4 text-left hover:border-[var(--fs-border-subtle)]"
                >
                  <div>
                    <p className="text-[14px] font-semibold text-[var(--fs-ink-strong)]">Public API v1 &amp; SIMO-ready</p>
                    <p className="mt-0.5 text-xs text-[var(--fs-ink-muted)]">Thử REST API &amp; định dạng đề xuất chia sẻ liên ngân hàng</p>
                  </div>
                  <Code2 className="h-5 w-5 shrink-0 text-[var(--fs-ink-muted)]" aria-hidden="true" />
                </Link>
              </div>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
