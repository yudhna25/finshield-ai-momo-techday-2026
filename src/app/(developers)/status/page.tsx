'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { RefreshCw } from 'lucide-react';

interface Health {
  status: 'ok' | 'mock-mode' | 'degraded' | 'misconfigured';
  dbMode?: string;
  activePoliciesCount?: number;
  warnings?: string[];
  timestamp?: string;
}

const COMPONENTS = [
  { name: 'Lá chắn người dùng', path: '/' },
  { name: 'Trang người thân', path: '/guardian' },
  { name: 'Không gian điều tra Ops', path: '/ops' },
  { name: 'Public API v1', path: '/api/v1/shield/check' },
];

/** Số lần kiểm tra gần nhất giữ lại trong phiên (không phải lịch sử uptime). */
const HISTORY_SIZE = 12;

export default function StatusPage() {
  const [health, setHealth] = useState<Health | null>(null);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [error, setError] = useState(false);
  const [checking, setChecking] = useState(false);
  const [history, setHistory] = useState<boolean[]>([]);

  const check = useCallback(async () => {
    const started = performance.now();
    setChecking(true);
    let passed = false;
    try {
      const res = await fetch('/api/health', { cache: 'no-store' });
      const data = (await res.json()) as Health;
      setHealth(data);
      setError(!res.ok);
      passed = res.ok && (data.status === 'ok' || data.status === 'mock-mode');
    } catch {
      setError(true);
    } finally {
      setLatencyMs(Math.round(performance.now() - started));
      setHistory((prev) => [...prev, passed].slice(-HISTORY_SIZE));
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    void check();
    const timer = window.setInterval(() => void check(), 30_000);
    return () => window.clearInterval(timer);
  }, [check]);

  const operational = !error && (health?.status === 'ok' || health?.status === 'mock-mode');
  const pending = health === null && !error;
  const passedCount = history.filter(Boolean).length;

  return (
    <main className="min-h-[calc(100dvh-60px)] bg-[var(--fs-canvas)] text-[var(--fs-ink-strong)]">
      <div className="mx-auto max-w-[980px] px-4 pb-20 sm:px-6 lg:px-10">
        <header className="flex flex-wrap items-end justify-between gap-5 pb-8 pt-10 sm:pt-14 lg:pt-[72px]">
          <div>
            <h1 className="fs-display text-[clamp(36px,4.8vw,64px)] text-[var(--fs-ink-strong)]">Trạng thái hệ thống</h1>
            <p className="mt-3 max-w-[60ch] text-[15.5px] leading-relaxed text-[var(--fs-ink-muted)]">
              Tự kiểm tra mỗi 30 giây ngay trên trình duyệt của bạn. Cron hằng ngày giữ cơ sở dữ liệu hoạt động và dọn luật thử
              nghiệm hết hạn.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void check()}
            disabled={checking}
            className="pressable zen-focus inline-flex h-11 items-center gap-2 rounded-[var(--fs-radius-control)] border border-[var(--fs-border-strong)] px-4 text-[14px] font-semibold text-[var(--fs-ink-strong)] hover:bg-[var(--fs-neutral-soft)] disabled:opacity-55"
          >
            <RefreshCw className={`h-4 w-4 ${checking ? 'animate-spin' : ''}`} aria-hidden="true" />
            {checking ? 'Đang kiểm tra…' : 'Kiểm tra lại'}
          </button>
        </header>

        <div
          role="status"
          aria-live="polite"
          className={`flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-[var(--fs-radius-card)] border px-5 py-4 ${
            pending
              ? 'border-[var(--fs-border-pale)] bg-[var(--fs-surface)]'
              : operational
                ? 'border-[var(--fs-safe-border)] bg-[var(--fs-safe-soft)]'
                : 'border-[var(--fs-warn-border)] bg-[var(--fs-warn-soft)]'
          }`}
        >
          <p
            className={`fs-heading text-[clamp(19px,2.2vw,24px)] ${
              pending ? 'text-[var(--fs-ink-strong)]' : operational ? 'text-[var(--fs-safe-ink)]' : 'text-[var(--fs-warn-ink)]'
            }`}
          >
            {pending
              ? 'Đang kiểm tra…'
              : operational
                ? 'Tất cả hệ thống hoạt động bình thường'
                : 'Hệ thống đang gặp sự cố hoặc cấu hình chưa đầy đủ'}
          </p>
          <span className="fs-num text-[13px] text-[var(--fs-ink-muted)]">
            {health?.timestamp ? `kiểm tra lúc ${new Date(health.timestamp).toLocaleTimeString('vi-VN')}` : '-'}
          </span>
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-[var(--fs-radius-card)] border border-[var(--fs-border-pale)] bg-[var(--fs-border-pale)] sm:grid-cols-4">
          {[
            ['Cơ sở dữ liệu', health?.dbMode ?? '-'],
            ['Luật đang hiệu lực', health?.activePoliciesCount ?? '-'],
            ['Độ trễ kiểm tra', latencyMs !== null ? `${latencyMs} ms` : '-'],
            ['Cảnh báo cấu hình', health ? (health.warnings?.length ?? 0) : '-'],
          ].map(([label, value]) => (
            <div key={String(label)} className="bg-[var(--fs-canvas)] px-4 py-3.5">
              <dt className="text-[12.5px] text-[var(--fs-ink-muted)]">{label}</dt>
              <dd className="fs-num mt-1 text-[17px] font-semibold text-[var(--fs-ink-strong)]">{value}</dd>
            </div>
          ))}
        </dl>

        {health?.warnings && health.warnings.length > 0 && (
          <ul className="mt-4 space-y-1.5 text-[14px] text-[var(--fs-warn-ink)]">
            {health.warnings.map((w) => (
              <li key={w} className="grid grid-cols-[18px_1fr] gap-2">
                <span aria-hidden="true" className="mt-[7px] h-2.5 w-2.5 rounded-[2px] bg-[var(--fs-warn)]" />
                <span>{w.split(':')[0]}</span>
              </li>
            ))}
          </ul>
        )}

        <section aria-labelledby="fs-components-h" className="mt-12">
          <h2 id="fs-components-h" className="fs-heading text-[clamp(22px,2.4vw,28px)] text-[var(--fs-ink-strong)]">
            Thành phần
          </h2>
          <ul className="mt-4 border-t border-[var(--fs-border-strong)]">
            {COMPONENTS.map((c) => (
              <li key={c.path} className="flex items-center justify-between gap-4 border-b border-[var(--fs-border-pale)] py-4">
                <span className="min-w-0">
                  <span className="block text-[15.5px] font-semibold text-[var(--fs-ink-strong)]">{c.name}</span>
                  <span className="block font-mono text-[12.5px] text-[var(--fs-ink-muted)] [overflow-wrap:anywhere]">{c.path}</span>
                </span>
                <span
                  className={`inline-flex shrink-0 items-center gap-2 text-[14px] font-semibold ${
                    pending ? 'text-[var(--fs-ink-muted)]' : operational ? 'text-[var(--fs-safe-ink)]' : 'text-[var(--fs-warn-ink)]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 rounded-full ${pending ? 'bg-[var(--fs-ink-muted)]' : operational ? 'bg-[var(--fs-safe)]' : 'bg-[var(--fs-warn)]'}`}
                  />
                  {pending ? 'Đang kiểm tra' : operational ? 'Hoạt động' : 'Kiểm tra'}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="fs-history-h" className="mt-10">
          <h2 id="fs-history-h" className="fs-measure">
            Các lần kiểm tra trong phiên này
          </h2>
          <div className="mt-3 flex items-end gap-[3px]" role="img" aria-label={`${passedCount}/${history.length} lần kiểm tra gần nhất đạt`}>
            {Array.from({ length: HISTORY_SIZE }, (_, i) => {
              const value = history[i];
              return (
                <span
                  key={i}
                  aria-hidden="true"
                  className={`h-7 w-2.5 rounded-[2px] ${
                    value === undefined
                      ? 'bg-[var(--fs-border-pale)]'
                      : value
                        ? 'bg-[var(--fs-safe)]'
                        : 'bg-[var(--fs-warn)]'
                  }`}
                />
              );
            })}
          </div>
          <p className="mt-3 text-[13.5px] text-[var(--fs-ink-muted)]">
            <span className="fs-num">{passedCount}/{history.length}</span> lần đạt · chỉ tính trong phiên trình duyệt này, không phải
            lịch sử uptime. <Link href="/trust" className="zen-focus underline underline-offset-4">Xem Trang minh bạch</Link>.
          </p>
        </section>
      </div>
    </main>
  );
}
