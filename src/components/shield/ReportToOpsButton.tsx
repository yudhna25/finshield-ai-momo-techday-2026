'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Check, Flag, LoaderCircle, RadioTower } from 'lucide-react';
import type { RiskVerdict } from '@/shared/types';

type ReportState = 'idle' | 'sending' | 'done' | 'error';

/**
 * Minh bạch PII-Redacted Auto-Signal + Nút Báo cáo ưu tiên 1 chạm + Cầu nối tinh tế sang /ops.
 */
export function ReportToOpsButton({ verdict }: { verdict: RiskVerdict }) {
  const [state, setState] = useState<ReportState>('idle');
  const [error, setError] = useState<string | null>(null);

  const report = async () => {
    setState('sending');
    setError(null);
    try {
      const res = await fetch('/api/shield/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ verdictId: verdict.verdictId }),
      });
      if (res.ok) return setState('done');
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(data?.error ?? 'Chưa gửi được báo cáo. Vui lòng thử lại.');
      setState('error');
    } catch {
      setError('Mất kết nối mạng. Kiểm tra mạng rồi thử lại.');
      setState('error');
    }
  };

  return (
    <div className="rounded-[var(--fs-radius-card)] border border-[var(--fs-border-pale)] bg-[var(--fs-surface)] p-5 text-[14px]">
      <p className="flex items-start gap-2.5 leading-relaxed text-[var(--fs-ink-base)]">
        <RadioTower className="mt-0.5 h-4 w-4 shrink-0 text-[var(--fs-ink-muted)]" aria-hidden="true" />
        <span>
          Tín hiệu ẩn danh (đã che SĐT, CCCD, số tài khoản) đã tự động đồng bộ tới Mạng lưới Phòng vệ để bảo vệ cộng
          đồng.
        </span>
      </p>

      <details className="group mt-2.5">
        <summary className="cursor-pointer select-none text-xs font-semibold text-[var(--fs-ink-muted)] hover:text-[var(--fs-ink-strong)]">
          Xem trước dữ liệu đã che PII
        </summary>
        <p className="mt-2 whitespace-pre-wrap break-words rounded-xl border border-[var(--fs-border-pale)] bg-[var(--fs-surface)] p-3 font-mono text-[11.5px] leading-relaxed text-[var(--fs-ink-base)]">
          {verdict.piiRedactedPreview || '(không có nội dung chữ)'}
        </p>
      </details>

      <div className="mt-3 flex flex-wrap items-center gap-2.5">
        {state === 'done' ? (
          <div className="flex flex-wrap items-center gap-3">
            <p role="status" className="inline-flex items-center gap-1.5 font-semibold text-[var(--fs-safe-ink)]">
              <Check className="h-4 w-4 text-[var(--fs-safe)]" aria-hidden="true" />
              Đã gắn cờ Ưu tiên tới Đội An ninh!
            </p>
            <Link
              href="/ops"
              className="pressable zen-focus inline-flex items-center gap-1 rounded-full border border-[var(--fs-border-subtle)] bg-[var(--fs-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--fs-ink-strong)] hover:border-[var(--fs-border-strong)]"
            >
              Theo dõi xử lý tại Trung tâm Ops
              <ArrowUpRight className="h-3.5 w-3.5 text-[var(--fs-brand)]" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => void report()}
            disabled={state === 'sending'}
            className="pressable zen-focus inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[var(--fs-radius-control)] border border-[var(--fs-border-subtle)] bg-[var(--fs-surface)] px-4 py-2 text-xs font-semibold text-[var(--fs-ink-strong)] shadow-[var(--fs-shadow-1)] hover:border-[var(--fs-border-strong)] disabled:opacity-55"
          >
            {state === 'sending' ? (
              <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Flag className="h-3.5 w-3.5 text-[var(--fs-danger)]" aria-hidden="true" />
            )}
            Báo cáo ưu tiên cho Đội An ninh Ops
          </button>
        )}
        {error && (
          <p role="alert" className="text-xs font-medium text-[var(--fs-danger-ink)]">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
