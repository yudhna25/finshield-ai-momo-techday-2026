'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Activity, CheckCircle2, CircleAlert, RefreshCw } from 'lucide-react';

interface Health {
  status: 'ok' | 'mock-mode' | 'degraded' | 'misconfigured';
  dbMode?: string;
  activePoliciesCount?: number;
  warnings?: string[];
  timestamp?: string;
}

const COMPONENTS = [
  'Lá chắn Người dùng (/)',
  'Trang Người thân (/guardian)',
  'Không gian Điều tra Ops (/ops)',
  'Public API v1 (/api/v1/shield/check)',
];

export default function StatusPage() {
  const [health, setHealth] = useState<Health | null>(null);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [error, setError] = useState(false);

  const check = useCallback(async () => {
    const started = performance.now();
    try {
      const res = await fetch('/api/health', { cache: 'no-store' });
      setHealth((await res.json()) as Health);
      setError(!res.ok);
    } catch {
      setError(true);
    } finally {
      setLatencyMs(Math.round(performance.now() - started));
    }
  }, []);

  useEffect(() => {
    void check();
    const timer = window.setInterval(() => void check(), 30_000);
    return () => window.clearInterval(timer);
  }, [check]);

  const operational = !error && (health?.status === 'ok' || health?.status === 'mock-mode');

  return (
    <main className="min-h-[calc(100dvh-62px)] bg-[var(--fs-canvas)] text-[var(--fs-ink-strong)]">
      <div className="mx-auto max-w-[860px] space-y-5 px-3 py-6 sm:px-6">
        <header className="zen-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-[-0.03em]">
              <Activity className="h-6 w-6 text-[var(--fs-brand)]" aria-hidden="true" /> Trạng thái hệ thống
            </h1>
            <button type="button" onClick={() => void check()}
              className="pressable zen-focus inline-flex items-center gap-1.5 rounded-full border border-[var(--fs-border-pale)] px-3 py-1.5 text-[13px]">
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Kiểm tra lại
            </button>
          </div>
          <div role="status" aria-live="polite"
            className={`mt-4 flex items-center gap-2 rounded-[var(--fs-radius-card)] border p-3 text-[15px] font-medium ${operational
              ? 'border-[var(--fs-safe-border)] bg-[var(--fs-safe-soft)] text-[var(--fs-safe-ink)]'
              : 'border-[var(--fs-warn-border)] bg-[var(--fs-warn-soft)] text-[var(--fs-warn-ink)]'}`}>
            {operational ? <CheckCircle2 className="h-5 w-5" aria-hidden="true" /> : <CircleAlert className="h-5 w-5" aria-hidden="true" />}
            {health === null && !error ? 'Đang kiểm tra…' : operational ? 'Tất cả hệ thống hoạt động bình thường' : 'Hệ thống đang gặp sự cố hoặc cấu hình chưa đầy đủ'}
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-3 font-mono text-[12.5px] sm:grid-cols-4">
            <div><dt className="text-[var(--fs-ink-muted)]">Cơ sở dữ liệu</dt><dd>{health?.dbMode ?? '—'}</dd></div>
            <div><dt className="text-[var(--fs-ink-muted)]">Luật đang hiệu lực</dt><dd className="tabular-nums">{health?.activePoliciesCount ?? '—'}</dd></div>
            <div><dt className="text-[var(--fs-ink-muted)]">Độ trễ kiểm tra</dt><dd className="tabular-nums">{latencyMs !== null ? `${latencyMs} ms` : '—'}</dd></div>
            <div><dt className="text-[var(--fs-ink-muted)]">Lần kiểm tra</dt><dd className="tabular-nums">{health?.timestamp ? new Date(health.timestamp).toLocaleTimeString('vi-VN') : '—'}</dd></div>
          </dl>
          {health?.warnings && health.warnings.length > 0 && (
            <ul className="mt-3 list-disc pl-5 text-[12.5px] text-[var(--fs-warn-ink)]">
              {health.warnings.map((w) => <li key={w}>{w.split(':')[0]}</li>)}
            </ul>
          )}
        </header>

        <section className="zen-card p-5 sm:p-6" aria-label="Thành phần">
          <h2 className="text-lg font-semibold tracking-[-0.02em]">Thành phần</h2>
          <ul className="mt-3 divide-y divide-[var(--fs-border-pale)]">
            {COMPONENTS.map((name) => (
              <li key={name} className="flex items-center justify-between py-2.5 text-[14px]">
                <span>{name}</span>
                <span className={`inline-flex items-center gap-1.5 font-mono text-[12px] ${operational ? 'text-[var(--fs-safe-ink)]' : 'text-[var(--fs-warn-ink)]'}`}>
                  <span className={`h-2 w-2 rounded-full ${operational ? 'bg-[var(--fs-safe)]' : 'bg-[var(--fs-warn)]'}`} aria-hidden="true" />
                  {operational ? 'Hoạt động' : 'Kiểm tra'}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-[12.5px] text-[var(--fs-ink-muted)]">
            Tự kiểm tra mỗi 30 giây. Cron hằng ngày giữ cơ sở dữ liệu hoạt động và dọn luật thử nghiệm hết hạn.{' '}
            <Link href="/trust" className="underline">Xem Trust Center</Link>.
          </p>
        </section>
      </div>
    </main>
  );
}
