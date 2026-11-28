import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { BookOpen } from 'lucide-react';
import { RecoveryPlan } from '@/components/assistant/RecoveryPlan';

export const metadata: Metadata = {
  title: 'Tự vệ — FinShield AI',
  description: 'Xử lý nhanh khi lỡ bị lừa và nhận biết các chiêu trò lừa đảo phổ biến.',
};

/**
 * Trang tab "Tự vệ" (`/tu-ve`):
 * - Thẻ đầu tiên là kế hoạch xử lý "Lỡ bị lừa?" (`RecoveryPlan`, Task 11).
 * - Thẻ thứ hai là phần "Nhận biết chiêu lừa" (Task 14 sẽ mở rộng bài học & tự kiểm tra).
 */
export default function TuVePage() {
  return (
    <main className="mx-auto w-full max-w-[600px] space-y-5 px-4 py-6 sm:px-6 sm:py-8">
      <header>
        <h1 className="fs-display text-[clamp(30px,5vw,42px)] text-[var(--fs-ink-strong)]">Tự vệ</h1>
        <p className="mt-2 text-base leading-relaxed text-[var(--fs-ink-muted)]">
          Lập ngay danh sách việc cần làm nếu bạn lỡ chuyển tiền và học cách nhận ra các chiêu lừa đảo mới.
        </p>
      </header>

      <RecoveryPlan />

      <section className="zen-card p-5">
        <div className="flex items-start gap-3">
          <BookOpen className="mt-0.5 h-5 w-5 shrink-0 text-[var(--fs-uv)]" aria-hidden="true" />
          <div>
            <h2 className="fs-heading text-[1.25rem] text-[var(--fs-ink-strong)]">Nhận biết chiêu lừa</h2>
            <p className="mt-1.5 text-base leading-relaxed text-[var(--fs-ink-muted)]">
              Đọc trước 5 chương ngắn giải thích vì sao kẻ gian thường thúc giục bạn chuyển tiền gấp và cách tự bảo vệ.
            </p>
            <Link
              href="/story"
              className="zen-focus mt-3 inline-flex min-h-[48px] items-center gap-1.5 text-base font-semibold text-[var(--fs-brand-ink)] underline underline-offset-4"
            >
              Đọc câu chuyện 80 giây →
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
