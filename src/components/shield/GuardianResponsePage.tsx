'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Clock,
  LoaderCircle,
  LockKeyhole,
  MessageSquareWarning,
  OctagonX,
  PhoneCall,
  PhoneOff,
  TriangleAlert,
} from 'lucide-react';
import type { GuardianDecision, GuardianPublicView } from '@/app/api/shield/_lib/guardian';
import { describeAgo, describeSentTime, ON_CALL_SUMMARY_LINE } from './guardian-message';
import { GUARDIAN_NUDGE_CODES, nudgeButtonLabel, type GuardianNudge, type GuardianNudgeCode } from './guardian-nudges';
import { plainTitle } from '@/components/shared/plain-copy';

type PageState =
  | { kind: 'loading' }
  | { kind: 'missing' }
  | { kind: 'expired' }
  | { kind: 'error' }
  | { kind: 'pending'; request: GuardianPublicView }
  | { kind: 'answered'; request: GuardianPublicView; byMe: boolean };

/**
 * Nhớ (trong phiên trình duyệt này) là CHÍNH máy này đã trả lời, để người thân mở lại link từ Zalo
 * không bị cảnh báo nhầm "Đã có người báo… nếu không phải bạn bấm".
 */
const answeredKey = (token: string) => `finshield.guardian.answered.${token}`;
function answeredOnThisDevice(token: string): boolean {
  try {
    return window.sessionStorage.getItem(answeredKey(token)) === '1';
  } catch {
    return false;
  }
}
function rememberAnsweredOnThisDevice(token: string) {
  try {
    window.sessionStorage.setItem(answeredKey(token), '1');
  } catch {
    // trình duyệt chặn lưu trữ: chỉ mất tiện ích này
  }
}

function formatVnd(amount: number) {
  return `${amount.toLocaleString('vi-VN')}đ`;
}

/**
 * Trang Người thân Đồng duyệt (`/guardian/[token]`):
 * - Luôn khoá Light AAA tương phản cực cao cho người lớn tuổi.
 * - Tuyệt đối không dùng raw emoji — 100% vector Lucide SVG rõ nét.
 * - Nút hành động chính gắn cố định trên Frosted Glass Dock cuối màn hình.
 */
export function GuardianResponsePage({ token }: { token: string }) {
  const [state, setState] = useState<PageState>({ kind: 'loading' });
  const [sending, setSending] = useState<GuardianDecision | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/shield/guardian/${encodeURIComponent(token)}`, { cache: 'no-store' });
      if (res.status === 404) return setState({ kind: 'missing' });
      if (res.status === 410) return setState({ kind: 'expired' });
      if (!res.ok) return setState({ kind: 'error' });
      const { request } = (await res.json()) as { request: GuardianPublicView };
      setState(
        request.status === 'PENDING'
          ? { kind: 'pending', request }
          : { kind: 'answered', request, byMe: answeredOnThisDevice(token) },
      );
    } catch {
      setState({ kind: 'error' });
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const [nudgeBusy, setNudgeBusy] = useState(false);
  const [nudgeError, setNudgeError] = useState<string | null>(null);

  const sendNudge = async (code: GuardianNudgeCode) => {
    setNudgeBusy(true);
    setNudgeError(null);
    try {
      const res = await fetch(`/api/shield/guardian/${encodeURIComponent(token)}/nudge`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nudge: code }),
      });
      const data = (await res.json().catch(() => null)) as { request?: GuardianPublicView; error?: string } | null;
      if (res.ok && data?.request) {
        const updated = data.request;
        setState((s) => (s.kind === 'pending' || s.kind === 'answered' ? { ...s, request: { ...s.request, nudges: updated.nudges } } : s));
        return;
      }
      if (res.status === 410) return setState({ kind: 'expired' });
      setNudgeError(data?.error ?? 'Chưa gửi được lời nhắn. Vui lòng bấm lại.');
    } catch {
      setNudgeError('Mất kết nối mạng. Kiểm tra mạng rồi bấm lại.');
    } finally {
      setNudgeBusy(false);
    }
  };

  const respond = async (decision: GuardianDecision) => {
    setSending(decision);
    setSendError(null);
    try {
      const res = await fetch(`/api/shield/guardian/${encodeURIComponent(token)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision }),
      });
      const data = (await res.json().catch(() => null)) as { request?: GuardianPublicView; error?: string } | null;
      if (res.ok && data?.request) {
        rememberAnsweredOnThisDevice(token);
        return setState({ kind: 'answered', request: data.request, byMe: true });
      }
      if (res.status === 409 && data?.request) return setState({ kind: 'answered', request: data.request, byMe: false });
      if (res.status === 410) return setState({ kind: 'expired' });
      if (res.status === 404) return setState({ kind: 'missing' });
      setSendError(data?.error ?? 'Chưa gửi được. Vui lòng bấm lại.');
    } catch {
      setSendError('Mất kết nối mạng. Kiểm tra mạng rồi bấm lại.');
    } finally {
      setSending(null);
    }
  };

  return (
    // /guardian luôn là "bàn soi sứ" sáng, tương phản cao — kể cả trước khi ThemeProvider chạy (ADR-009, Brief §3).
    <div data-theme="light" className="min-h-dvh bg-[var(--fs-canvas)]">
    <main className="mx-auto w-full max-w-xl px-4 pb-56 pt-6 text-[18px] leading-relaxed text-[var(--fs-ink-strong)] sm:pt-10">
      <SafetyNotice />

      <GuardianBody
        state={state}
        now={now}
        sending={sending}
        sendError={sendError}
        onRespond={respond}
        onReload={() => void load()}
        nudge={{ busy: nudgeBusy, error: nudgeError, send: (c) => void sendNudge(c) }}
      />
    </main>
    </div>
  );
}

function SafetyNotice() {
  return (
    <div className="zen-card mt-4 flex items-start gap-3 p-4 text-[16px] leading-relaxed text-[var(--fs-ink-strong)]">
      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--fs-safe-soft)] text-[var(--fs-safe)]">
        <LockKeyhole className="h-5 w-5" aria-hidden="true" />
      </span>
      <div className="space-y-1.5">
        <p>
          Trang này <strong>KHÔNG BAO GIỜ</strong> hỏi mật khẩu, mã OTP, số tài khoản, và <strong>KHÔNG</strong> yêu cầu
          bạn chuyển tiền hay cài ứng dụng. Nếu ai đó đòi những thứ này, đó là lừa đảo.
        </p>
        <p className="text-[15px] text-[var(--fs-ink-base)]">
          Chỉ xử lý nếu bạn <strong>vừa nhận link này trực tiếp từ người quen</strong> (qua Zalo, tin nhắn). Nhận từ người
          lạ thì bỏ qua.
        </p>
      </div>
    </div>
  );
}

/** Thu gọn: chỉ cần khi tiền đã đi. Tránh bày "113 / phong tỏa" lên đầu khi tiền chưa mất (gây hoảng ngược). */
function MoneyAlreadySent({ sender }: { sender: string }) {
  return (
    <details className="mt-4 rounded-2xl border border-[var(--fs-border-subtle)] bg-[var(--fs-surface-subtle)] px-4 py-3 text-[16px]">
      <summary className="cursor-pointer select-none font-semibold text-[var(--fs-ink-strong)]">
        Nếu {sender} đã lỡ chuyển tiền rồi
      </summary>
      <ol className="mt-2 list-decimal space-y-1.5 pl-6 text-[var(--fs-ink-base)]">
        <li>Gọi ngay tổng đài ngân hàng hoặc ví của {sender} để yêu cầu phong tỏa giao dịch.</li>
        <li>
          Báo công an qua số <strong>113</strong> hoặc công an phường gần nhất.
        </li>
        <li>Giữ lại tin nhắn, số điện thoại, ảnh chụp màn hình làm bằng chứng. Không chuyển thêm tiền để "lấy lại".</li>
      </ol>
    </details>
  );
}

interface NudgeControls {
  busy: boolean;
  error: string | null;
  send: (code: GuardianNudgeCode) => void;
}

/** 4 câu nhắn soạn sẵn, hiện to trên màn hình người gửi. Không có ô gõ tự do. */
function NudgePanel({ sender, sent, controls, now }: { sender: string; sent: GuardianNudge[]; controls: NudgeControls; now: number }) {
  const last = sent.at(-1);
  return (
    <div className="mt-4 border-t border-[var(--fs-border-pale)] pt-4">
      <p className="text-[16px] font-semibold text-[var(--fs-ink-strong)]">Gửi lời nhắn nhanh tới màn hình {sender}:</p>
      <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
        {GUARDIAN_NUDGE_CODES.map((code) => (
          <button
            key={code}
            type="button"
            disabled={controls.busy}
            onClick={() => controls.send(code)}
            className="pressable zen-focus min-h-[52px] rounded-2xl border-2 border-[var(--fs-border-subtle)] bg-[var(--fs-surface)] px-3.5 py-3 text-left text-[15.5px] font-semibold text-[var(--fs-ink-strong)] hover:border-[var(--fs-danger-border)] hover:bg-[var(--fs-danger-soft)] disabled:opacity-60"
          >
            <span className="flex items-start gap-2">
              <MessageSquareWarning className="mt-1 h-5 w-5 shrink-0 text-[var(--fs-danger)]" aria-hidden="true" />
              {nudgeButtonLabel(code)}
            </span>
          </button>
        ))}
      </div>
      <div aria-live="polite" className="mt-2.5 text-[15px]">
        {controls.error ? (
          <p role="alert" className="font-medium text-[var(--fs-danger-ink)]">
            {controls.error}
          </p>
        ) : last ? (
          <p className="flex items-center gap-1.5 font-medium text-[var(--fs-safe-ink)]">
            <Check className="h-5 w-5 shrink-0 text-[var(--fs-safe)]" aria-hidden="true" /> Đã gửi {sent.length} lời nhắn · lần cuối{' '}
            {describeAgo(last.sentAt, now)}
          </p>
        ) : null}
      </div>
    </div>
  );
}

function GuardianBody({
  state,
  now,
  sending,
  sendError,
  onRespond,
  onReload,
  nudge,
}: {
  state: PageState;
  now: number;
  sending: GuardianDecision | null;
  sendError: string | null;
  onRespond: (d: GuardianDecision) => void;
  onReload: () => void;
  nudge: NudgeControls;
}) {
  if (state.kind === 'loading') {
    return (
      <p className="mt-10 flex items-center gap-3 text-[var(--fs-ink-muted)]">
        <LoaderCircle className="h-6 w-6 animate-spin text-[var(--fs-brand)]" aria-hidden="true" />
        Đang mở yêu cầu…
      </p>
    );
  }
  if (state.kind === 'missing' || state.kind === 'expired' || state.kind === 'error') {
    const copy = {
      missing: ['Không tìm thấy yêu cầu này', 'Link có thể bị sai hoặc thiếu chữ. Hãy gọi điện hỏi trực tiếp người đã gửi.'],
      expired: ['Yêu cầu đã hết hạn', 'Link chỉ có hiệu lực 30 phút. Hãy gọi điện trực tiếp cho người gửi để hỏi thăm.'],
      error: ['Chưa mở được yêu cầu', 'Có thể do mạng yếu. Bấm "Thử lại" bên dưới.'],
    }[state.kind];
    return (
      <section className="zen-card mt-6 p-6">
        <h1 className="flex items-start gap-3 text-2xl font-semibold leading-snug tracking-[-0.02em]">
          <Clock className="mt-1 h-7 w-7 shrink-0 text-[var(--fs-ink-muted)]" aria-hidden="true" />
          {copy[0]}
        </h1>
        <p className="mt-3 text-[var(--fs-ink-base)]">{copy[1]}</p>
        {state.kind === 'error' && (
          <button
            type="button"
            onClick={onReload}
            className="pressable zen-focus mt-5 min-h-[48px] rounded-full bg-[var(--fs-neutral-solid)] px-6 py-3 text-base font-semibold text-[var(--fs-on-neutral)]"
          >
            Thử lại
          </button>
        )}
      </section>
    );
  }

  const { request } = state;
  const sender = request.senderAlias;
  const [riskLine, ...rest] = request.riskSummary.split('\n').filter(Boolean);
  const senderOnCall = rest.includes(ON_CALL_SUMMARY_LINE);
  const evidence = rest.filter((line) => line !== ON_CALL_SUMMARY_LINE);

  if (state.kind === 'answered') {
    const stopped = request.status === 'REJECTED_STOP_TRANSFER';
    const stillOpen = new Date(request.expiresAt).getTime() > now;
    // Ai đó (có thể là kẻ gian cầm link) đã bấm "đã gọi nói chuyện": người thân thật vẫn nâng lên DỪNG được.
    if (!stopped && !state.byMe && stillOpen) {
      return (
        <section role="status" className="zen-card animate-zen-pop mt-6 border-2 border-[var(--fs-warn-border)] p-6">
          <h1 className="flex items-start gap-3 text-2xl font-semibold leading-snug tracking-[-0.02em]">
            <PhoneCall className="mt-1 h-7 w-7 shrink-0 text-[var(--fs-warn)]" aria-hidden="true" />
            Đã có người báo là đã gọi nói chuyện với {sender}
          </h1>
          <p className="mt-3 text-[var(--fs-ink-strong)]">
            Nếu <strong>không phải bạn</strong> bấm, hoặc bạn vẫn thấy có gì bất thường, hãy khuyên {sender} dừng lại:
          </p>
          {sendError && (
            <p role="alert" className="mt-3 text-base font-semibold text-[var(--fs-danger-ink)]">
              {sendError}
            </p>
          )}
          <button
            type="button"
            onClick={() => onRespond('REJECTED_STOP_TRANSFER')}
            disabled={sending !== null}
            className="pressable zen-focus mt-4 inline-flex min-h-[58px] w-full items-center justify-center gap-2.5 rounded-[var(--fs-radius-control)] bg-[var(--fs-danger)] px-5 py-4 text-[19px] font-semibold text-[var(--fs-on-danger)] shadow-[var(--fs-shadow-2)] hover:bg-[var(--fs-danger-hover)] disabled:opacity-65"
          >
            <OctagonX className="h-6 w-6 shrink-0" aria-hidden="true" />
            <span>{sending === 'REJECTED_STOP_TRANSFER' ? 'Đang gửi cảnh báo…' : `Khuyên ${sender} DỪNG giao dịch`}</span>
          </button>
          <NudgePanel sender={sender} sent={request.nudges} controls={nudge} now={now} />
          <MoneyAlreadySent sender={sender} />
        </section>
      );
    }
    return (
      <section
        role="status"
        className={`zen-card animate-zen-pop mt-6 border-2 p-6 ${
          stopped ? 'border-[var(--fs-danger-border)] bg-[var(--fs-danger-soft)]' : 'border-[var(--fs-border-subtle)]'
        }`}
      >
        <h1 className="flex items-start gap-3 text-2xl font-semibold leading-snug tracking-[-0.02em]">
          {stopped ? (
            <OctagonX className="mt-1 h-7 w-7 shrink-0 text-[var(--fs-danger)]" aria-hidden="true" />
          ) : (
            <PhoneCall className="mt-1 h-7 w-7 shrink-0 text-[var(--fs-ink-strong)]" aria-hidden="true" />
          )}
          {state.byMe ? 'Cảm ơn bạn! Đã gửi lời khuyên tức thì.' : 'Yêu cầu này đã được phản hồi.'}
        </h1>
        <p className="mt-3 text-[var(--fs-ink-strong)]">
          {stopped
            ? `${sender} đã nhận cảnh báo DỪNG giao dịch ngay trên màn hình.`
            : state.byMe
              ? `Đã báo cho ${sender} là bạn đã gọi nói chuyện.`
              : `Đã có người báo là đã gọi nói chuyện với ${sender}.`}
        </p>
        <p className="mt-3 text-[var(--fs-ink-base)]">
          Nếu chưa gọi, hãy gọi ngay cho {sender} để trấn an và dặn không làm theo bất kỳ người lạ nào.
        </p>
        {!stopped && stillOpen && (
          <>
            <p className="mt-3 text-[var(--fs-ink-base)]">Nếu đổi ý, bạn vẫn khuyên {sender} dừng lại được:</p>
            <button
              type="button"
              onClick={() => onRespond('REJECTED_STOP_TRANSFER')}
              disabled={sending !== null}
              className="pressable zen-focus mt-3 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[var(--fs-radius-control)] bg-[var(--fs-danger)] px-5 py-3 text-[17px] font-semibold text-[var(--fs-on-danger)] hover:bg-[var(--fs-danger-hover)] disabled:opacity-65"
            >
              <OctagonX className="h-5 w-5 shrink-0" aria-hidden="true" />
              {sending === 'REJECTED_STOP_TRANSFER' ? 'Đang gửi cảnh báo…' : `Khuyên ${sender} DỪNG giao dịch`}
            </button>
          </>
        )}
        {stillOpen && <NudgePanel sender={sender} sent={request.nudges} controls={nudge} now={now} />}
        {stillOpen && <MoneyAlreadySent sender={sender} />}
      </section>
    );
  }

  return (
    <>
      <h1 className="fs-display mt-6 text-[clamp(30px,7.4vw,44px)] text-[var(--fs-ink-strong)]">
        {sender} nhờ bạn xem giúp một giao dịch có dấu hiệu lừa đảo
      </h1>
      <p className="mt-2 flex items-center gap-1.5 text-[15px] text-[var(--fs-ink-muted)]">
        <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
        {describeSentTime(request.createdAt, now)}
      </p>

      {senderOnCall && (
        <div className="mt-5 flex items-start gap-3 rounded-[var(--fs-radius-card)] border-2 border-[var(--fs-warn-border)] bg-[var(--fs-warn-soft)] p-4 text-[16.5px] font-semibold text-[var(--fs-warn-ink)]">
          <PhoneOff className="mt-1 h-6 w-6 shrink-0 text-[var(--fs-warn)]" aria-hidden="true" />
          <span>
            {sender} đang nghe điện thoại với người lạ. Kẻ gian thường giữ máy để không ai gọi chen vào được, nên bạn
            gọi có thể bị báo máy bận.
          </span>
        </div>
      )}

      {/* Cặp từ đối chiếu: dùng chữ, không dùng số, để không bao giờ giống mã OTP. */}
      <section className="mt-5 rounded-[var(--fs-radius-card)] border-2 border-[var(--fs-safe-border)] bg-[var(--fs-safe-soft)] p-5">
        <p className="flex items-center gap-2 text-[17px] font-semibold text-[var(--fs-safe-ink)]">
          <PhoneCall className="h-5 w-5 shrink-0 text-[var(--fs-safe)]" aria-hidden="true" />
          Nếu gọi được cho {sender}
        </p>
        <p className="mt-1.5 text-[16px] text-[var(--fs-safe-ink)]">
          Gọi bằng số bạn đã lưu sẵn (không dùng số trong tin nhắn) và hỏi {sender} cặp từ đang hiện trên màn hình:
        </p>
        <div className="my-3.5 text-center">
          <span className="sr-only">Cặp từ đối chiếu: </span>
          <span className="inline-block rounded-[var(--fs-radius-card-sm)] border border-[var(--fs-safe-border)] bg-white px-6 py-2.5 text-3xl font-bold text-[#0D0D0D] shadow-[var(--fs-shadow-1)]">
            {request.verificationCode}
          </span>
        </div>
        <p className="text-[15.5px] text-[var(--fs-safe-ink)]">
          Nếu cặp từ <strong>không khớp</strong> hoặc {sender} không biết gì về yêu cầu này: đây không phải tin từ{' '}
          {sender}, hãy bỏ qua trang này.
        </p>
      </section>

      {/* Risk & Evidence Card */}
      <section className="zen-card mt-5 border-2 border-[var(--fs-danger-border)] p-5">
        {request.amountVnd > 0 && (
          <p className="text-[var(--fs-ink-base)]">
            Số tiền định chuyển:{' '}
            <strong className="font-mono text-[23px] font-semibold tabular-nums text-[var(--fs-ink-strong)]">
              {formatVnd(request.amountVnd)}
            </strong>
          </p>
        )}
        {riskLine && (
          <p className="mt-2.5 flex items-start gap-2.5 text-[19px] font-semibold text-[var(--fs-danger-ink)]">
            <TriangleAlert className="mt-1 h-6 w-6 shrink-0 text-[var(--fs-danger)]" aria-hidden="true" />
            FinShield đánh giá: {riskLine}
          </p>
        )}
        {evidence.length > 0 && (
          <>
            <p className="mt-4 text-[16px] font-semibold text-[var(--fs-ink-strong)]">Dấu hiệu phát hiện được:</p>
            <ul className="mt-2 list-disc space-y-1.5 pl-6 text-[16.5px] text-[var(--fs-ink-base)]">
              {[...new Set(evidence.map((line) => plainTitle(line)))].map((label, i) => (
                <li key={i}>{label}</li>
              ))}
            </ul>
          </>
        )}
      </section>

      {/* Emergency Guidance if Busy Line */}
      <section className="zen-card mt-5 p-5">
        <h2 className="flex items-center gap-2 text-[19px] font-semibold tracking-[-0.015em]">
          <PhoneOff className="h-5 w-5 shrink-0 text-[var(--fs-ink-muted)]" aria-hidden="true" />
          Không gọi được hoặc máy bận?
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-6 text-[16.5px] text-[var(--fs-ink-base)]">
          <li>
            Máy bận có thể do {sender} đang bị kẻ gian giữ máy. <strong>Đó là dấu hiệu xấu</strong>, đừng chờ.
          </li>
          <li>
            Bấm nút đỏ <strong>“Khuyên {sender} DỪNG giao dịch”</strong> ở cuối màn hình: cảnh báo bật ngay trên màn
            hình của {sender}, kể cả khi đang nghe điện thoại.
          </li>
          <li>Nhắn tin hoặc gọi qua Zalo/Messenger, nhờ người đang ở gần {sender}, hoặc đến tận nơi nếu được.</li>
        </ul>
        <NudgePanel sender={sender} sent={request.nudges} controls={nudge} now={now} />
        <MoneyAlreadySent sender={sender} />
      </section>

      {/* Fixed Glass Action Dock for Instant Thumb Access */}
      <div className="zen-glass fixed inset-x-0 bottom-0 z-30 border-t border-[var(--fs-border-subtle)] px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3.5 shadow-[var(--fs-shadow-3)]">
        <div className="mx-auto max-w-xl space-y-2.5">
          {sendError && (
            <p role="alert" className="text-center text-base font-semibold text-[var(--fs-danger-ink)]">
              {sendError}
            </p>
          )}
          <p className="text-center text-[13.5px] font-medium text-[var(--fs-ink-muted)]">
            Gửi cảnh báo tức thì lên màn hình FinShield của {sender}
          </p>
          <button
            type="button"
            onClick={() => onRespond('REJECTED_STOP_TRANSFER')}
            disabled={sending !== null}
            className="pressable zen-focus inline-flex min-h-[64px] w-full items-center justify-center gap-2.5 rounded-[var(--fs-radius-control)] bg-[var(--fs-danger)] px-5 py-4 text-[19px] font-semibold text-[var(--fs-on-danger)] shadow-[var(--fs-shadow-2)] hover:bg-[var(--fs-danger-hover)] disabled:opacity-65"
          >
            <OctagonX className="h-6 w-6 shrink-0" aria-hidden="true" />
            <span>
              {sending === 'REJECTED_STOP_TRANSFER' ? 'Đang gửi cảnh báo…' : `Khuyên ${sender} DỪNG giao dịch`}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onRespond('APPROVED')}
            disabled={sending !== null}
            className="pressable zen-focus min-h-[52px] w-full rounded-[var(--fs-radius-control)] border-2 border-[var(--fs-ink-strong)] bg-[var(--fs-surface)] px-4 py-2.5 text-[15.5px] font-semibold text-[var(--fs-ink-strong)] hover:bg-[var(--fs-surface-subtle)] disabled:opacity-65"
          >
            {sending === 'APPROVED' ? 'Đang gửi…' : `Tôi đã gọi nói chuyện trực tiếp với ${sender}`}
          </button>
        </div>
      </div>
    </>
  );
}
