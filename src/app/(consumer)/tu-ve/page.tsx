import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, BookOpen, ShieldAlert } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Tự vệ — FinShield AI',
  description: 'Xử lý nhanh khi lỡ bị lừa và nhận biết các chiêu trò lừa đảo phổ biến.',
};

/**
 * Trang tạm tối giản cho tab "Tự vệ" (`/tu-ve`) — Task 14 sẽ thay bằng đầy đủ phần "Lỡ bị lừa?" và "Nhận biết".
 */
export default function TuVePlaceholderPage() {
  return (
    <main className="mx-auto w-full max-w-[600px] space-y-5 px-4 py-6 sm:px-6 sm:py-8">
      <header>
        <h1 className="fs-display text-[clamp(30px,5vw,42px)] text-[var(--fs-ink-strong)]">Tự vệ</h1>
        <p className="mt-2 text-[16px] leading-relaxed text-[var(--fs-ink-muted)]">
          Nơi lập danh sách việc cần làm ngay nếu bạn lỡ chuyển tiền và học cách nhận ra các chiêu lừa đảo mới.
        </p>
      </header>

      <section className="zen-card p-5">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[var(--fs-danger)]" aria-hidden="true" />
          <div>
            <h2 className="fs-heading text-[20px] text-[var(--fs-ink-strong)]">Lỡ bị lừa hoặc lỡ chuyển tiền?</h2>
            <p className="mt-1.5 text-[15.5px] leading-relaxed text-[var(--fs-ink-muted)]">
              Hướng dẫn xử lý từng bước (gọi ngân hàng, trình báo, lưu bằng chứng, tránh dịch vụ lấy lại tiền giả) đang
              được hoàn thiện tại đây.
            </p>
          </div>
        </div>
        <div className="mt-4">
          <Link
            href="/kiem-tra"
            className="pressable zen-focus inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[var(--fs-radius-control)] bg-[var(--fs-brand)] px-5 text-[16px] font-bold text-[var(--fs-on-brand)] hover:bg-[var(--fs-brand-hover)]"
          >
            <span>Kiểm tra tin nhắn hoặc tài khoản ngay</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className="zen-card p-5">
        <div className="flex items-start gap-3">
          <BookOpen className="mt-0.5 h-5 w-5 shrink-0 text-[var(--fs-uv)]" aria-hidden="true" />
          <div>
            <h2 className="fs-heading text-[20px] text-[var(--fs-ink-strong)]">Nhận biết chiêu lừa</h2>
            <p className="mt-1.5 text-[15.5px] leading-relaxed text-[var(--fs-ink-muted)]">
              Đọc trước 5 chương ngắn giải thích vì sao kẻ gian thường thúc giục bạn chuyển tiền gấp và cách tự bảo vệ.
            </p>
            <Link
              href="/story"
              className="zen-focus mt-3 inline-flex min-h-[48px] items-center gap-1.5 text-[15px] font-semibold text-[var(--fs-brand-ink)] underline underline-offset-4"
            >
              Đọc câu chuyện 80 giây →
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
