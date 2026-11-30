'use client';

import React from 'react';
import { PhoneCall, PhoneOff } from 'lucide-react';

/**
 * Hỏi lại 1 chạm khi kết quả rủi ro cao mà người dùng CHƯA tích ô "đang nghe điện thoại với người lạ":
 * lúc dán nội dung họ rất dễ bỏ qua ô phụ đó, trong khi đây là tín hiệu mạnh nhất (và giúp người thân
 * hiểu vì sao gọi bị máy bận).
 */
export function OnCallCheck({
  answer,
  onAnswer,
}: {
  answer: boolean | null;
  onAnswer: (onCall: boolean) => void;
}) {
  if (answer === true) {
    return (
      <div
        role="alert"
        className="flex items-start gap-2.5 rounded-[var(--fs-radius-card)] border-2 border-[var(--fs-danger-border)] bg-[var(--fs-danger-soft)] p-4 text-base leading-relaxed text-[var(--fs-danger-ink)]"
      >
        <PhoneOff className="mt-0.5 h-5 w-5 shrink-0 text-[var(--fs-danger)]" aria-hidden="true" />
        <span>
          <strong>Hãy tắt cuộc gọi đó ngay.</strong> Ngân hàng, công an, tổng đài thật không bao giờ hướng dẫn bạn chuyển
          tiền qua điện thoại. Sau đó tự gọi lại số chính thức bạn tra được, hoặc gọi cho người thân.
        </span>
      </div>
    );
  }
  if (answer === false) return null;
  return (
    <div className="rounded-[var(--fs-radius-card)] border-2 border-[var(--fs-warn-border)] bg-[var(--fs-warn-soft)] p-4">
      <p className="flex items-start gap-2 text-base font-semibold text-[var(--fs-warn-ink)]">
        <PhoneCall className="mt-0.5 h-5 w-5 shrink-0 text-[var(--fs-warn)]" aria-hidden="true" />
        Bạn có đang nghe điện thoại ai đó hướng dẫn chuyển tiền không?
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onAnswer(true)}
          className="pressable zen-focus inline-flex min-h-[48px] items-center justify-center rounded-[var(--fs-radius-control)] bg-[var(--fs-danger)] px-5 py-2.5 text-base font-semibold text-[var(--fs-on-danger)] hover:bg-[var(--fs-danger-hover)]"
        >
          Có, tôi đang nghe máy
        </button>
        <button
          type="button"
          onClick={() => onAnswer(false)}
          className="pressable zen-focus inline-flex min-h-[48px] items-center justify-center rounded-[var(--fs-radius-control)] border border-[var(--fs-border-strong)] bg-[var(--fs-surface)] px-5 py-2.5 text-base font-semibold text-[var(--fs-ink-strong)] hover:bg-[var(--fs-surface-subtle)]"
        >
          Không
        </button>
      </div>
    </div>
  );
}
