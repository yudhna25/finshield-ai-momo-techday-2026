'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { gsap } from 'gsap';
import { STORY_CHAPTERS, STORY_TOTAL_READ_SECONDS } from './story-chapters';
import { ReliefStage } from '@/components/shield/ReliefStage';
import styles from './StoryExperience.module.css';

/** Nhãn mục lục: bỏ tiền tố "Chương n · " của dữ liệu. */
function tocLabel(kicker: string) {
  return kicker.replace(/^Chương\s*\d+\s*·\s*/i, '');
}

const PHASES = ['Mồi nhử', 'Cô lập', 'Hối thúc', 'Chiếm quyền'] as const;

function ChapterVisual({ index }: { index: number }) {
  if (index === 0) {
    return (
      <div className="grid gap-2 sm:grid-cols-3">
        <div className="zen-card p-4">
          <span className="fs-measure">Lớp đã có</span>
          <b className="mt-1 block text-[16px]">Sinh trắc học QĐ 2345</b>
        </div>
        <div className="rounded-[var(--fs-radius-card)] border border-[var(--fs-danger-border)] bg-[var(--fs-surface)] p-4">
          <span className="fs-measure">Điểm mù tâm lý</span>
          <b className="mt-1 block text-[16px]">Cuộc gọi · chat · bill giả</b>
        </div>
        <div className="rounded-[var(--fs-radius-card)] border border-[var(--fs-brand-border)] bg-[var(--fs-surface)] p-4">
          <span className="fs-measure">FinShield bổ sung</span>
          <b className="mt-1 block text-[16px]">Kiểm trước bằng bằng chứng</b>
        </div>
      </div>
    );
  }
  if (index === 1) {
    return (
      <div className="space-y-2">
        <div className="relative h-[300px] sm:h-[380px]">
          <ReliefStage loop className="absolute inset-0" ariaLabel="Minh hoạ: bill mẫu hư cấu, vùng số tiền bị sửa nổi khối dưới tia soi" />
          <span className="fs-measure pointer-events-none absolute left-5 top-5">Bill mẫu (hư cấu) · ELA phía máy bạn</span>
        </div>
        <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {PHASES.map((p, k) => (
            <li key={p} className="zen-card px-4 py-3">
              <span className="fs-num block text-[12px] font-semibold text-[var(--fs-danger-ink)]">PHA {k + 1}</span>
              <b className="text-[15.5px]">{p}</b>
            </li>
          ))}
        </ol>
      </div>
    );
  }
  if (index === 2) {
    return (
      <div className="grid items-center gap-3 md:grid-cols-[1fr_auto_1fr_auto_1fr]">
        <div className="zen-card p-5">
          <span className="fs-measure">Chìa 1</span>
          <b className="fs-heading mt-1 block text-[19px]">Bạn</b>
          <p className="mt-1.5 text-[14.5px] text-[var(--fs-ink-muted)]">Thấy bằng chứng, trả lời 2 câu hỏi trong 15 giây nguội đầu.</p>
        </div>
        <span className="fs-num justify-self-center text-[26px] text-[var(--fs-ink-muted)]" aria-hidden="true">+</span>
        <div className="zen-card p-5">
          <span className="fs-measure">Chìa 2</span>
          <b className="fs-heading mt-1 block text-[19px]">Người thân</b>
          <p className="mt-1.5 text-[14.5px] text-[var(--fs-ink-muted)]">Mở link người thân, đọc chữ to, khuyên dừng hoặc xác nhận đã gọi.</p>
        </div>
        <span className="fs-num justify-self-center text-[26px] text-[var(--fs-ink-muted)]" aria-hidden="true">=</span>
        <div className="rounded-[var(--fs-radius-card)] border border-[var(--fs-brand-border)] bg-[var(--fs-surface)] p-5">
          <span className="fs-measure">Quyết định</span>
          <b className="fs-heading mt-1 block text-[19px]">Chuyển hoặc dừng</b>
          <p className="mt-1.5 text-[14.5px] text-[var(--fs-ink-muted)]">Khoá 30 phút khi rủi ro nghiêm trọng và đang nghe máy lạ (mô phỏng).</p>
        </div>
      </div>
    );
  }
  if (index === 3) {
    return (
      <svg viewBox="0 0 900 220" className="h-auto w-full" role="img" aria-label="Vòng lặp: cảnh báo, 3 agent, bản nháp luật, chuyên viên duyệt, luật áp dụng ngay">
        <g fill="var(--fs-surface)" stroke="var(--fs-border-strong)">
          <rect x="10" y="80" width="150" height="60" rx="12" />
          <rect x="210" y="20" width="170" height="44" rx="10" stroke="var(--fs-uv)" />
          <rect x="210" y="88" width="170" height="44" rx="10" stroke="var(--fs-uv)" />
          <rect x="210" y="156" width="170" height="44" rx="10" stroke="var(--fs-uv)" />
          <rect x="430" y="80" width="150" height="60" rx="12" />
          <rect x="630" y="80" width="120" height="60" rx="12" fill="var(--fs-brand)" stroke="none" />
          <rect x="790" y="80" width="100" height="60" rx="12" stroke="var(--fs-brand-border)" />
        </g>
        <g fontSize="15" textAnchor="middle" fill="var(--fs-ink-strong)" style={{ fontFamily: 'var(--font-sans)' }}>
          <text x="85" y="115">Cảnh báo</text>
          <text x="295" y="47">Agent điều tra</text>
          <text x="295" y="115">Agent đồ thị</text>
          <text x="295" y="183">Agent soạn luật</text>
          <text x="505" y="115">Bản nháp luật</text>
          <text x="690" y="115" fill="var(--fs-on-brand)" fontWeight="700">Người duyệt</text>
          <text x="840" y="115">Luật live</text>
        </g>
        <g stroke="var(--fs-border-strong)" strokeWidth="1.5" fill="none">
          <path d="M160 110 L210 42 M160 110 L210 110 M160 110 L210 178 M380 42 L430 110 M380 110 L430 110 M380 178 L430 110 M580 110 L630 110 M750 110 L790 110" />
          <path d="M840 140 C 840 214, 85 214, 85 140" strokeDasharray="5 6" />
        </g>
      </svg>
    );
  }
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <ul className="space-y-2.5 text-[15.5px] text-[var(--fs-ink-base)]">
        <li>Prompt injection 4/4 bị chặn; AI chỉ được nâng mức rủi ro, không bao giờ tự hạ.</li>
        <li>Ảnh chỉ dùng cho lượt phân tích đó, không lưu; heatmap ELA hiện ngay trên máy bạn.</li>
        <li>SIMO-ready: định dạng đề xuất, chưa tích hợp liên ngân hàng thật.</li>
        <li>
          Đầy đủ phương pháp và giới hạn tại{' '}
          <Link href="/trust" className="font-semibold text-[var(--fs-brand-ink)] underline underline-offset-4">
            Trust Center
          </Link>
          .
        </li>
      </ul>
      <pre className="fs-num overflow-x-auto rounded-[var(--fs-radius-card-sm)] border border-[var(--fs-border-pale)] bg-[var(--fs-surface)] p-4 text-[13.5px] leading-relaxed text-[var(--fs-ink-base)]">
        <span className="text-[var(--fs-brand-ink)]">POST</span> /api/v1/shield/check{'\n'}x-api-key: fs_demo_••••{'\n'}→ {'{'} riskLevel, riskScore, typology,{'\n'}    recommendedAction, matchedPolicyIds {'}'}
      </pre>
    </div>
  );
}

/**
 * /story — 5 chương cuộn (ADR-009): mục lục bám theo (IntersectionObserver), mỗi chương lộ dần
 * bằng GSAP khi cuộn tới; chương 2 có bàn soi nổi khối (anime.js). Tôn trọng prefers-reduced-motion: reduce.
 */
export function StoryExperience() {
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver === 'undefined') return;
    const chapters = Array.from(root.querySelectorAll<HTMLElement>('[data-chapter]'));
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    const spy = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.chapter));
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    chapters.forEach((c) => spy.observe(c));

    const revealed = new WeakSet<Element>();
    const reveal = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting || revealed.has(e.target)) continue;
          revealed.add(e.target);
          if (reduced) continue;
          gsap.fromTo(
            e.target.querySelectorAll('[data-reveal]'),
            { opacity: 0, y: 22 },
            { opacity: 1, y: 0, duration: 0.8, ease: 'expo.out', stagger: 0.09 },
          );
        }
      },
      { threshold: 0.12 },
    );
    chapters.forEach((c) => reveal.observe(c));
    return () => {
      spy.disconnect();
      reveal.disconnect();
    };
  }, []);

  return (
    <main ref={rootRef} className="mx-auto w-full max-w-[1360px] px-4 pb-24 sm:px-6 lg:px-10">
      <section className="max-w-[1000px] py-12 sm:py-16 lg:py-24">
        <h1 className="fs-display text-[clamp(40px,5.4vw,80px)] text-[var(--fs-ink-strong)]">
          Từ cảnh báo tài khoản đến bằng chứng minh bạch, ngay trước giây phút chuyển tiền.
        </h1>
        <p className="mt-6 max-w-[60ch] text-[clamp(17px,1.35vw,20px)] leading-relaxed text-[var(--fs-ink-muted)]">
          Năm chương, khoảng {STORY_TOTAL_READ_SECONDS} giây đọc: vì sao FinShield đặt bằng chứng và con người làm trung tâm,
          nối lá chắn cho gia đình Việt với vòng lặp Fraud Ops có người duyệt.
        </p>
        <div className="mt-8 flex flex-wrap gap-2.5">
          <a href={`#${STORY_CHAPTERS[0].id}`} className="pressable zen-focus inline-flex min-h-[52px] items-center gap-2.5 rounded-[var(--fs-radius-control)] bg-[var(--fs-brand)] px-6 text-[16px] font-bold text-[var(--fs-on-brand)] hover:bg-[var(--fs-brand-hover)]">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-[var(--fs-on-brand)]" aria-hidden="true" />
            Đọc từ chương 1
          </a>
          <Link href="/" className="pressable zen-focus inline-flex min-h-[52px] items-center rounded-[var(--fs-radius-control)] border border-[var(--fs-border-strong)] px-6 text-[16px] font-semibold text-[var(--fs-ink-strong)]">
            Thử kiểm tra ngay
          </Link>
          <Link href="/trust" className="pressable zen-focus inline-flex min-h-[52px] items-center rounded-[var(--fs-radius-control)] border border-[var(--fs-border-strong)] px-6 text-[16px] font-semibold text-[var(--fs-ink-strong)]">
            Trust Center
          </Link>
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-[230px_1fr] lg:gap-16">
        <nav aria-label="Các chương" className={styles.toc}>
          {STORY_CHAPTERS.map((ch, i) => (
            <a
              key={ch.id}
              href={`#${ch.id}`}
              aria-current={active === i ? 'true' : undefined}
              className={`zen-focus ${styles.tocLink} ${active === i ? styles.tocActive : ''}`}
            >
              <span className="fs-num text-[13px] font-bold">{ch.number}</span>
              <span className={styles.tocText}>{tocLabel(ch.kicker)}</span>
            </a>
          ))}
          <span className={styles.progress} aria-hidden="true">
            <i style={{ width: `${((active + 1) / STORY_CHAPTERS.length) * 100}%` }} />
          </span>
        </nav>

        <div>
          {STORY_CHAPTERS.map((ch, i) => (
            <article
              key={ch.id}
              id={ch.id}
              data-chapter={i}
              aria-labelledby={`${ch.id}-h`}
              className={`scroll-mt-24 border-t border-[var(--fs-border-pale)] py-14 first:border-t-0 first:pt-0 ${styles.chapter}`}
            >
              <h2 id={`${ch.id}-h`} data-reveal className="fs-display max-w-[24ch] text-[clamp(28px,3.4vw,50px)] text-[var(--fs-ink-strong)]">
                {ch.title}
              </h2>
              <p data-reveal className="mt-5 max-w-[64ch] text-[17.5px] leading-relaxed text-[var(--fs-ink-base)]">
                {ch.summary}
              </p>
              {ch.points.length > 0 && (
                <ul data-reveal className="mt-5 max-w-[64ch] space-y-2.5">
                  {ch.points.map((p) => (
                    <li key={p} className="grid grid-cols-[14px_1fr] gap-3 text-[15.5px] leading-relaxed text-[var(--fs-ink-muted)]">
                      <span className="mt-[9px] h-2 w-2 rounded-[2px] bg-[var(--fs-uv)]" aria-hidden="true" />
                      {p}
                    </li>
                  ))}
                </ul>
              )}
              <div data-reveal className="mt-8">
                <ChapterVisual index={i} />
              </div>
              {ch.metrics.length > 0 && (
                <dl data-reveal className="mt-8 grid border-t border-[var(--fs-border-strong)] sm:grid-cols-2">
                  {ch.metrics.map((m) => (
                    <div key={m.value + m.label} className="flex flex-col-reverse border-b border-[var(--fs-border-pale)] py-5 sm:pr-6 sm:even:border-l sm:even:pl-6">
                      <dd className="mt-2">
                        <span className="block text-[15px] leading-relaxed text-[var(--fs-ink-muted)]">{m.label}</span>
                        <cite className="fs-num mt-2 block text-[12px] not-italic text-[var(--fs-ink-subtle)]">Nguồn: {m.source}</cite>
                      </dd>
                      <dt className="fs-num text-[clamp(26px,2.8vw,42px)] font-bold leading-tight text-[var(--fs-ink-strong)]">{m.value}</dt>
                    </div>
                  ))}
                </dl>
              )}
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
