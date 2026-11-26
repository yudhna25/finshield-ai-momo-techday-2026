'use client';

import React, { useState } from 'react';
import { Check, Flag, LoaderCircle, RadioTower } from 'lucide-react';
import type { RiskVerdict } from '@/shared/types';

type ReportState = 'idle' | 'sending' | 'done' | 'error';

/**
 * Minh bạch về tín hiệu đã tự gửi tới đội An ninh (kèm bản xem trước đã che PII),
 * và nút 1 chạm nâng cấp thành "báo cáo ưu tiên" — chỉ đánh dấu bản ghi đã có, không tạo trùng.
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
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm">
      <p className="flex items-start gap-2 text-slate-700">
        <RadioTower className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
        Tín hiệu ẩn danh (đã che số điện thoại, số tài khoản) đã được gửi tự động tới Mạng lưới Phòng vệ để cảnh báo
        người khác.
      </p>
      <details className="group mt-2">
        <summary className="cursor-pointer select-none font-medium text-slate-600 hover:text-slate-900">
          Xem nội dung đã gửi
        </summary>
        <p className="mt-2 whitespace-pre-wrap break-words rounded-lg border border-slate-200 bg-white p-2.5 font-mono text-xs leading-relaxed text-slate-700">
          {verdict.piiRedactedPreview || '(không có nội dung chữ)'}
        </p>
      </details>

      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
        {state === 'done' ? (
          <p role="status" className="flex items-center gap-1.5 font-semibold text-emerald-700">
            <Check className="h-4 w-4" aria-hidden="true" /> Đã báo cáo ưu tiên. Đội An ninh sẽ xem xét sớm. Cảm ơn bạn!
          </p>
        ) : (
          <button
            type="button"
            onClick={() => void report()}
            disabled={state === 'sending'}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-white px-3 py-2 font-semibold text-slate-800 ring-1 ring-slate-300 hover:bg-slate-100 disabled:opacity-60"
          >
            {state === 'sending' ? (
              <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Flag className="h-4 w-4 text-rose-600" aria-hidden="true" />
            )}
            Báo cáo ưu tiên cho đội An ninh
          </button>
        )}
        {error && (
          <p role="alert" className="text-rose-700">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
