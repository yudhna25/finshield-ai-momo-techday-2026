'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  Code2,
  Eye,
  History,
  Moon,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { useFinShieldTheme } from '@/components/shared/ThemeProvider';
import type { RiskLevel } from '@/shared/types';

const USER_GROUP_STORAGE_KEY = 'finshield.userGroup.v1';
const LOCAL_HISTORY_KEY = 'finshield.recentChecks.v1';

const USER_GROUPS = [
  { id: 'student', label: 'Sinh viên', hint: 'Cảnh báo nhiều hơn về việc làm nhiệm vụ, học phí giả' },
  { id: 'worker', label: 'Đi làm', hint: 'Cảnh báo giả ngân hàng, đầu tư, shipper đơn hàng' },
  { id: 'older', label: 'Người lớn tuổi', hint: 'Cảnh báo giả công an, người thân cần gấp, cài ứng dụng lạ' },
  { id: 'seller', label: 'Bán hàng online', hint: 'Cảnh báo ảnh biên lai giả, giả shipper, cọc mua hàng' },
] as const;

type UserGroupId = (typeof USER_GROUPS)[number]['id'];

interface LocalCheckRecord {
  id: string;
  riskLevel: RiskLevel;
  riskScore: number;
  checkedAt: string;
}

const RISK_LABEL: Record<RiskLevel, { text: string; chipClass: string }> = {
  SAFE: { text: 'An toàn', chipClass: 'bg-[var(--fs-safe-soft)] text-[var(--fs-safe-ink)]' },
  CAUTION: { text: 'Cần thận trọng', chipClass: 'bg-[var(--fs-warn-soft)] text-[var(--fs-warn-ink)]' },
  HIGH: { text: 'Rủi ro cao', chipClass: 'bg-[var(--fs-danger-soft)] text-[var(--fs-danger-ink)]' },
  CRITICAL: { text: 'Rất nguy hiểm', chipClass: 'bg-[var(--fs-danger-soft)] text-[var(--fs-danger-ink)]' },
};

const RESOURCE_LINKS = [
  {
    href: '/story',
    title: 'Câu chuyện 80 giây',
    description: 'Vì sao người cẩn thận vẫn có thể bị lừa và FinShield ngăn chặn ra sao.',
    icon: BookOpen,
  },
  {
    href: '/trust',
    title: 'Trang minh bạch',
    description: 'Cách kiểm tra, kết quả thử nghiệm, quyền riêng tư và các giới hạn hiện tại.',
    icon: ShieldCheck,
  },
  {
    href: '/developers',
    title: 'Dành cho đối tác',
    description: 'Tích hợp lá chắn kiểm tra rủi ro vào ứng dụng ví điện tử và ngân hàng.',
    icon: Code2,
  },
  {
    href: '/status',
    title: 'Trạng thái hệ thống',
    description: 'Kiểm tra kết nối trực tiếp tới các dịch vụ đang hoạt động.',
    icon: Activity,
  },
] as const;

/**
 * Tab "Tôi" (spec §5.4 & §7.2):
 * - Chọn nhóm người dùng trên máy (không cần đăng nhập, có thể bỏ qua).
 * - Lịch sử kiểm tra lưu trên chính thiết bị này.
 * - Công tắc Dễ đọc & giao diện sáng/tối.
 * - Đường dẫn tới /story, /trust, /developers, /status.
 */
export default function ToiPage() {
  const { theme, config, toggleTheme, easyRead, toggleEasyRead } = useFinShieldTheme();
  const [group, setGroup] = useState<UserGroupId | null>(null);
  const [history, setHistory] = useState<LocalCheckRecord[]>([]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(USER_GROUP_STORAGE_KEY);
      if (USER_GROUPS.some((g) => g.id === saved)) {
        setGroup(saved as UserGroupId);
      }
      const rawHistory = window.localStorage.getItem(LOCAL_HISTORY_KEY);
      if (rawHistory) {
        const parsed = JSON.parse(rawHistory) as unknown;
        if (Array.isArray(parsed)) {
          setHistory(
            parsed.filter(
              (item): item is LocalCheckRecord =>
                Boolean(item && typeof item === 'object' && 'id' in item && 'riskLevel' in item),
            ),
          );
        }
      }
    } catch {
      // Bỏ qua khi trình duyệt chặn lưu trữ.
    }
  }, []);

  const selectGroup = (next: UserGroupId | null) => {
    setGroup(next);
    try {
      if (next) window.localStorage.setItem(USER_GROUP_STORAGE_KEY, next);
      else window.localStorage.removeItem(USER_GROUP_STORAGE_KEY);
    } catch {
      // Bỏ qua lỗi lưu trữ.
    }
  };

  return (
    <main className="mx-auto w-full max-w-[600px] space-y-5 px-4 py-6 sm:px-6 sm:py-8">
      <header>
        <h1 className="fs-display text-[clamp(30px,5vw,42px)] text-[var(--fs-ink-strong)]">Tôi</h1>
        <p className="mt-2 text-base leading-relaxed text-[var(--fs-ink-muted)]">
          Mọi tuỳ chọn và lịch sử đều lưu riêng trên thiết bị này — không cần tài khoản, không hỏi số điện thoại.
        </p>
      </header>

      <section aria-labelledby="profile-group-heading" className="zen-card p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="profile-group-heading" className="fs-heading text-[1.1875rem] text-[var(--fs-ink-strong)]">
              Nhóm cảnh báo ưu tiên cho bạn
            </h2>
            <p className="mt-1 text-base leading-relaxed text-[var(--fs-ink-muted)]">
              Giúp bảng tin ưu tiên các chiêu lừa hay nhắm tới nhóm của bạn. Bạn có thể đổi hoặc bỏ qua bất kỳ lúc nào.
            </p>
          </div>
          {group && (
            <button
              type="button"
              onClick={() => selectGroup(null)}
              className="pressable zen-focus min-h-[48px] shrink-0 px-2 text-base font-medium text-[var(--fs-ink-muted)] underline underline-offset-4 hover:text-[var(--fs-ink-strong)]"
            >
              Bỏ chọn
            </button>
          )}
        </div>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {USER_GROUPS.map((item) => {
            const active = group === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => selectGroup(active ? null : item.id)}
                className={`pressable zen-focus flex min-h-[56px] flex-col items-start justify-center rounded-[var(--fs-radius-control)] border p-3.5 text-left transition-colors ${
                  active
                    ? 'border-[var(--fs-brand-border)] bg-[var(--fs-brand-soft)]'
                    : 'border-[var(--fs-border-subtle)] bg-[var(--fs-surface-subtle)] hover:border-[var(--fs-border-strong)]'
                }`}
              >
                <span className="text-base font-semibold text-[var(--fs-ink-strong)]">{item.label}</span>
                <span className="mt-1 text-base leading-snug text-[var(--fs-ink-muted)]">{item.hint}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="display-prefs-heading" className="zen-card p-5">
        <h2 id="display-prefs-heading" className="fs-heading text-[1.1875rem] text-[var(--fs-ink-strong)]">
          Hiển thị &amp; hỗ trợ đọc
        </h2>
        <div className="mt-3 grid gap-2.5">
          <button
            type="button"
            onClick={toggleEasyRead}
            aria-pressed={easyRead}
            className="pressable zen-focus flex min-h-[56px] w-full items-center justify-between gap-3 rounded-[var(--fs-radius-control)] border border-[var(--fs-border-subtle)] bg-[var(--fs-surface-subtle)] px-4 py-3 text-left hover:border-[var(--fs-border-strong)]"
          >
            <span className="flex items-start gap-3">
              <Eye className="mt-1 h-5 w-5 shrink-0 text-[var(--fs-brand-ink)]" aria-hidden="true" />
              <span>
                <strong className="block text-base font-semibold text-[var(--fs-ink-strong)]">Chế độ Dễ đọc</strong>
                <span className="mt-0.5 block text-base leading-snug text-[var(--fs-ink-muted)]">
                  Chữ lớn hơn, độ tương phản cao, nút bấm rộng cho người lớn tuổi.
                </span>
              </span>
            </span>
            <span
              className={`shrink-0 rounded-full px-3 py-1 text-[0.875rem] font-bold ${
                easyRead
                  ? 'bg-[var(--fs-brand)] text-[var(--fs-on-brand)]'
                  : 'border border-[var(--fs-border-strong)] text-[var(--fs-ink-muted)]'
              }`}
            >
              {easyRead ? 'Đang bật' : 'Đang tắt'}
            </span>
          </button>

          {config.allowThemeToggle && (
            <button
              type="button"
              onClick={toggleTheme}
              className="pressable zen-focus flex min-h-[56px] w-full items-center justify-between gap-3 rounded-[var(--fs-radius-control)] border border-[var(--fs-border-subtle)] bg-[var(--fs-surface-subtle)] px-4 py-3 text-left hover:border-[var(--fs-border-strong)]"
            >
              <span className="flex items-start gap-3">
                {theme === 'dark' ? (
                  <Sun className="mt-1 h-5 w-5 shrink-0 text-[var(--fs-warn)]" aria-hidden="true" />
                ) : (
                  <Moon className="mt-1 h-5 w-5 shrink-0 text-[var(--fs-uv)]" aria-hidden="true" />
                )}
                <span>
                  <strong className="block text-base font-semibold text-[var(--fs-ink-strong)]">
                    Màu nền giao diện
                  </strong>
                  <span className="mt-0.5 block text-base leading-snug text-[var(--fs-ink-muted)]">
                    Hiện tại: {theme === 'dark' ? 'Nền tối' : 'Nền sáng'}
                  </span>
                </span>
              </span>
              <span className="shrink-0 rounded-full border border-[var(--fs-border-strong)] px-3 py-1 text-[0.875rem] font-semibold text-[var(--fs-ink-strong)]">
                Đổi sang {theme === 'dark' ? 'sáng' : 'tối'}
              </span>
            </button>
          )}
        </div>
      </section>

      <section aria-labelledby="local-history-heading" className="zen-card p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="local-history-heading" className="fs-heading inline-flex items-center gap-2 text-[1.1875rem] text-[var(--fs-ink-strong)]">
            <History className="h-5 w-5 text-[var(--fs-ink-muted)]" aria-hidden="true" />
            Lịch sử kiểm tra trên máy này
          </h2>
          <Link
            href="/kiem-tra"
            className="zen-focus inline-flex min-h-[48px] items-center text-base font-semibold text-[var(--fs-brand-ink)] underline underline-offset-4"
          >
            Kiểm tra mới
          </Link>
        </div>

        {history.length === 0 ? (
          <p className="mt-2 text-base leading-relaxed text-[var(--fs-ink-muted)]">
            Chưa có lượt kiểm tra nào trên thiết bị này. Khi bạn kiểm tra tin nhắn, ảnh bill hoặc mã QR ở tab Kiểm tra,
            mức rủi ro sẽ được ghi gọn lại tại đây.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[var(--fs-border-pale)]">
            {history.map((item) => {
              const badge = RISK_LABEL[item.riskLevel] ?? RISK_LABEL.CAUTION;
              return (
                <li key={item.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span className={`rounded-full px-3 py-1 text-[0.875rem] font-bold ${badge.chipClass}`}>
                    {badge.text}
                  </span>
                  <span className="fs-num text-[0.9375rem] text-[var(--fs-ink-muted)]">
                    {item.riskScore}/100 · {new Date(item.checkedAt).toLocaleString('vi-VN')}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="resources-heading" className="zen-card p-5">
        <h2 id="resources-heading" className="fs-heading text-[1.1875rem] text-[var(--fs-ink-strong)]">
          Tìm hiểu thêm về FinShield
        </h2>
        <nav aria-label="Các trang thông tin FinShield" className="mt-3 grid gap-2">
          {RESOURCE_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="pressable zen-focus flex min-h-[56px] items-center justify-between gap-3 rounded-[var(--fs-radius-control)] border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] px-4 py-3 hover:border-[var(--fs-border-strong)]"
              >
                <span className="flex items-start gap-3">
                  <Icon className="mt-1 h-5 w-5 shrink-0 text-[var(--fs-ink-muted)]" aria-hidden="true" />
                  <span>
                    <strong className="block text-base font-semibold text-[var(--fs-ink-strong)]">
                      {item.title}
                    </strong>
                    <span className="mt-0.5 block text-base leading-snug text-[var(--fs-ink-muted)]">
                      {item.description}
                    </span>
                  </span>
                </span>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--fs-ink-muted)]" aria-hidden="true" />
              </Link>
            );
          })}
        </nav>
      </section>
    </main>
  );
}
