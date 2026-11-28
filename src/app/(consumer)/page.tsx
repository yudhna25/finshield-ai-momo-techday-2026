'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, QrCode, ShieldAlert, User } from 'lucide-react';
import { useAppShell } from '@/components/shared/AppShell';
import { OnboardingGroupSheet } from '@/components/community/OnboardingGroupSheet';
import { readProfile, setGroup } from '@/components/community/device-profile';

/**
 * Trang chủ tạm cho chế độ Người dùng trước khi bảng tin cộng đồng (Task 8) được ghép vào.
 * Giữ một nút chanh chính tới `/kiem-tra`, các hành động còn lại dạng nút viền trung tính theo DESIGN.md.
 */
export default function ConsumerHomePlaceholderPage() {
  const { openQrScanner } = useAppShell();
  const [askGroup, setAskGroup] = useState(false);

  useEffect(() => {
    setAskGroup(!readProfile().onboarded);
  }, []);

  return (
    <main className="mx-auto w-full max-w-[600px] px-4 py-6 sm:px-6 sm:py-8">
      <OnboardingGroupSheet
        open={askGroup}
        onPick={(group) => {
          setGroup(group);
          setAskGroup(false);
        }}
      />
      <section className="zen-card p-5 sm:p-6">
        <h1 className="fs-display text-[clamp(30px,5vw,44px)] text-[var(--fs-ink-strong)]">
          Cộng đồng chống lừa đảo FinShield.
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[var(--fs-ink-muted)]">
          Bảng tin cảnh báo cộng đồng đang được chuẩn bị để bạn đăng bài, bấm Đồng tình và thảo luận cùng mọi người.
          Trong lúc đó, bạn có thể kiểm tra ngay tin nhắn, ảnh chuyển khoản hoặc mã QR trước khi chuyển tiền.
        </p>

        <div className="mt-5 grid gap-3">
          <Link
            href="/kiem-tra"
            className="pressable zen-focus inline-flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-[var(--fs-radius-control)] bg-[var(--fs-brand)] px-5 py-3 text-center text-base font-bold text-[var(--fs-on-brand)] hover:bg-[var(--fs-brand-hover)]"
          >
            <span className="h-2.5 w-2.5 rounded-[2px] bg-[var(--fs-on-brand)]" aria-hidden="true" />
            <span>Kiểm tra tin nhắn, ảnh hoặc mã QR</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>

          <button
            type="button"
            onClick={openQrScanner}
            className="pressable zen-focus inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[var(--fs-radius-control)] border border-[var(--fs-border-strong)] bg-[var(--fs-surface)] px-4 text-base font-semibold text-[var(--fs-ink-strong)] hover:bg-[var(--fs-surface-subtle)]"
          >
            <QrCode className="h-5 w-5 text-[var(--fs-brand-ink)]" aria-hidden="true" />
            <span>Quét mã QR bằng camera</span>
          </button>
        </div>
      </section>

      <section aria-label="Đi nhanh tới các mục khác" className="mt-4 grid gap-3 sm:grid-cols-2">
        <Link
          href="/tu-ve"
          className="zen-card zen-card-interactive zen-focus flex min-h-[72px] items-start gap-3 p-4"
        >
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[var(--fs-warn)]" aria-hidden="true" />
          <span>
            <strong className="fs-heading block text-[1.0625rem] text-[var(--fs-ink-strong)]">Tự vệ</strong>
            <span className="mt-1 block text-base leading-snug text-[var(--fs-ink-muted)]">
              Nhận biết chiêu lừa mới và việc cần làm nếu lỡ chuyển tiền.
            </span>
          </span>
        </Link>

        <Link
          href="/toi"
          className="zen-card zen-card-interactive zen-focus flex min-h-[72px] items-start gap-3 p-4"
        >
          <User className="mt-0.5 h-5 w-5 shrink-0 text-[var(--fs-uv)]" aria-hidden="true" />
          <span>
            <strong className="fs-heading block text-[1.0625rem] text-[var(--fs-ink-strong)]">Tôi</strong>
            <span className="mt-1 block text-base leading-snug text-[var(--fs-ink-muted)]">
              Chọn nhóm quan tâm, bật Dễ đọc, xem Câu chuyện và Trang minh bạch.
            </span>
          </span>
        </Link>
      </section>
    </main>
  );
}
