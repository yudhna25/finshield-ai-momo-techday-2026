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

type PageState =
  | { kind: 'loading' }
  | { kind: 'missing' }
  | { kind: 'expired' }
  | { kind: 'error' }
  | { kind: 'pending'; request: GuardianPublicView }
  | { kind: 'answered'; request: GuardianPublicView; byMe: boolean };

function formatVnd(amount: number) {
  return `${amount.toLocaleString('vi-VN')}đ`;
}

/**
 * Trang người thân mở từ link: chữ to, tương phản cao, không cần đăng nhập.
 *
 * Một tin nhắn có link lạ rất giống chính trò lừa đảo, nên trang này:
 * - nói rõ ngay đầu trang những gì nó KHÔNG BAO GIỜ đòi (mật khẩu, OTP, chuyển tiền, cài app);
 * - đưa MÃ ĐỐI CHIẾU để người thân gọi điện kiểm tra với người gửi;
 * - không có nút "an toàn": lựa chọn thứ hai chỉ là "đã gọi nói chuyện", vì nếu kẻ gian
 *   ép nạn nhân gửi link cho chúng thì chúng có thể tự bấm.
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
        request.status === 'PENDING' ? { kind: 'pending', request } : { kind: 'answered', request, byMe: false },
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
      if (res.ok && data?.request) return setState({ kind: 'answered', request: data.request, byMe: true });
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
    <main className="mx-auto w-full max-w-xl px-4 pb-52 pt-6 text-[18px] leading-relaxed text-slate-900 sm:pt-10">
      <p className="text-sm font-semibold uppercase tracking-wide text-[#B0206F]">FinShield · Người thân xem giúp</p>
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
  );
}

/** Luôn hiện ở đầu trang, kể cả khi link sai hoặc hết hạn. */
function SafetyNotice() {
  return (
    <p className="mt-3 flex items-start gap-2 rounded-xl border border-slate-300 bg-slate-50 p-3 text-base text-slate-800">
      <LockKeyhole className="mt-1 h-5 w-5 shrink-0 text-slate-600" aria-hidden="true" />
      <span>
        Trang này <strong>KHÔNG BAO GIỜ</strong> hỏi mật khẩu, mã OTP, số tài khoản, và <strong>KHÔNG</strong> yêu cầu bạn
        chuyển tiền hay cài ứng dụng. Nếu ai đó đòi những thứ này, đó là lừa đảo.
      </span>
    </p>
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
    <div className="mt-3">
      <p className="font-semibold text-slate-900">Gửi lời nhắn nhanh tới màn hình {sender}:</p>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {GUARDIAN_NUDGE_CODES.map((code) => (
          <button
            key={code}
            type="button"
            disabled={controls.busy}
            onClick={() => controls.send(code)}
            className="rounded-xl border-2 border-slate-300 bg-white px-3 py-3 text-left text-base font-semibold text-slate-900 hover:border-slate-500 hover:bg-slate-50 disabled:opacity-60"
          >
            <span className="flex items-start gap-2">
              <MessageSquareWarning className="mt-1 h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
              {nudgeButtonLabel(code)}
            </span>
          </button>
        ))}
      </div>
      <div aria-live="polite" className="mt-2 text-base">
        {controls.error ? (
          <p role="alert" className="text-rose-700">
            {controls.error}
          </p>
        ) : last ? (
          <p className="flex items-center gap-1.5 text-emerald-700">
            <Check className="h-5 w-5" aria-hidden="true" /> Đã gửi {sent.length} lời nhắn · lần cuối{' '}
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
      <p className="mt-10 flex items-center gap-3 text-slate-600">
        <LoaderCircle className="h-6 w-6 animate-spin" aria-hidden="true" /> Đang mở yêu cầu…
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
      <section className="mt-6 rounded-2xl border-2 border-slate-200 bg-white p-5">
        <h1 className="flex items-start gap-3 text-2xl font-bold leading-snug">
          <Clock className="mt-1 h-7 w-7 shrink-0 text-slate-500" aria-hidden="true" />
          {copy[0]}
        </h1>
        <p className="mt-3 text-slate-700">{copy[1]}</p>
        {state.kind === 'error' && (
          <button type="button" onClick={onReload} className="mt-4 rounded-xl bg-slate-900 px-5 py-3 font-semibold text-white">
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
    return (
      <section
        role="status"
        className={`mt-6 rounded-2xl border-2 p-5 ${stopped ? 'border-rose-300 bg-rose-50' : 'border-slate-300 bg-white'}`}
      >
        <h1 className="flex items-start gap-3 text-2xl font-bold leading-snug">
          {stopped ? (
            <OctagonX className="mt-1 h-7 w-7 shrink-0 text-rose-700" aria-hidden="true" />
          ) : (
            <PhoneCall className="mt-1 h-7 w-7 shrink-0 text-slate-700" aria-hidden="true" />
          )}
          {state.byMe ? 'Cảm ơn bạn! Đã gửi câu trả lời.' : 'Yêu cầu này đã được trả lời.'}
        </h1>
        <p className="mt-3 text-slate-800">
          {stopped ? `${sender} đã nhận lời khuyên DỪNG giao dịch.` : `Đã báo cho ${sender} là bạn đã gọi nói chuyện.`}
        </p>
        <p className="mt-3 text-slate-700">
          Nếu chưa gọi, hãy gọi cho {sender} để trấn an và dặn không làm theo bất kỳ người lạ nào.
        </p>
        {new Date(request.expiresAt).getTime() > now && (
          <NudgePanel sender={sender} sent={request.nudges} controls={nudge} now={now} />
        )}
      </section>
    );
  }

  return (
    <>
      <h1 className="mt-5 text-2xl font-bold leading-snug sm:text-[28px]">
        {sender} nhờ bạn xem giúp một giao dịch có dấu hiệu lừa đảo
      </h1>
      <p className="mt-1 flex items-center gap-1.5 text-base text-slate-600">
        <Clock className="h-4 w-4 shrink-0" aria-hidden="true" /> {describeSentTime(request.createdAt, now)}
      </p>

      {senderOnCall && (
        <p className="mt-4 flex items-start gap-2 rounded-2xl border-2 border-amber-400 bg-amber-50 p-4 font-semibold text-amber-950">
          <PhoneOff className="mt-1 h-6 w-6 shrink-0" aria-hidden="true" />
          <span>
            {sender} đang nghe điện thoại với người lạ. Kẻ gian thường giữ máy để không ai gọi chen vào được, nên bạn
            gọi có thể bị báo máy bận.
          </span>
        </p>
      )}

      {/* Mã đối chiếu: cách để người thân tự kiểm chứng link này đúng là của người gửi. */}
      <section className="mt-4 rounded-2xl border-2 border-teal-300 bg-teal-50 p-4">
        <p className="flex items-center gap-2 font-bold text-teal-900">
          <PhoneCall className="h-5 w-5 shrink-0" aria-hidden="true" /> Nếu gọi được cho {sender}
        </p>
        <p className="mt-1 text-base text-teal-900">
          Gọi bằng số bạn đã lưu sẵn (không dùng số trong tin nhắn) và hỏi mã trên màn hình của {sender}:
        </p>
        <p className="mt-2 text-center">
          <span className="sr-only">Mã đối chiếu: </span>
          <span className="inline-block rounded-lg bg-white px-5 py-2 font-mono text-4xl font-bold tracking-[0.3em] text-slate-900 ring-1 ring-teal-300">
            {request.verificationCode}
          </span>
        </p>
        <p className="mt-2 text-base text-teal-900">
          Nếu mã <strong>không khớp</strong> hoặc {sender} không biết gì về yêu cầu này: đây không phải tin từ {sender}, hãy
          bỏ qua trang này.
        </p>
      </section>

      <section className="mt-4 rounded-2xl border-2 border-rose-200 bg-white p-5">
        {request.amountVnd > 0 && (
          <p className="text-slate-700">
            Số tiền định chuyển: <strong className="text-[22px] text-slate-900">{formatVnd(request.amountVnd)}</strong>
          </p>
        )}
        {riskLine && (
          <p className="mt-2 flex items-start gap-2 text-[20px] font-bold text-rose-700">
            <TriangleAlert className="mt-1 h-6 w-6 shrink-0" aria-hidden="true" />
            FinShield đánh giá: {riskLine}
          </p>
        )}
        {evidence.length > 0 && (
          <>
            <p className="mt-4 font-semibold text-slate-800">Dấu hiệu phát hiện được:</p>
            <ul className="mt-1 list-disc space-y-1 pl-6 text-slate-800">
              {evidence.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </>
        )}
      </section>

      {/* Trường hợp hay gặp nhất lúc nguy hiểm: không gọi được vì kẻ gian đang giữ máy người gửi. */}
      <section className="mt-4 rounded-2xl border-2 border-slate-200 bg-white p-5">
        <h2 className="flex items-center gap-2 text-[20px] font-bold">
          <PhoneOff className="h-6 w-6 shrink-0 text-slate-600" aria-hidden="true" /> Không gọi được hoặc máy bận?
        </h2>
        <ul className="mt-2 list-disc space-y-2 pl-6 text-slate-800">
          <li>
            Máy bận có thể là do {sender} đang bị kẻ gian giữ máy. <strong>Đó là dấu hiệu xấu</strong>, đừng chờ.
          </li>
          <li>
            Bấm nút <strong>“Khuyên {sender} DỪNG giao dịch”</strong> ở dưới: lời khuyên hiện ngay trên màn hình
            FinShield của {sender}, kể cả khi {sender} đang nghe điện thoại. Nút này chỉ gửi lời khuyên, không làm gì khác.
          </li>
          <li>Nhắn tin hoặc gọi qua Zalo/Messenger, nhờ người đang ở gần {sender}, hoặc đến tận nơi nếu được.</li>
          <li>
            Nếu {sender} đã lỡ chuyển tiền: gọi ngay tổng đài ngân hàng của {sender} để yêu cầu phong tỏa giao dịch, và báo
            công an qua số <strong>113</strong>.
          </li>
        </ul>
        <NudgePanel sender={sender} sent={request.nudges} controls={nudge} now={now} />
      </section>

      <p className="mt-4 text-base text-slate-600">
        Kẻ gian thường dọa nạt, giục làm ngay và đòi giữ bí mật. Link này có hiệu lực 30 phút.
      </p>

      {/* Nút cố định ở cuối màn hình để người lớn tuổi không phải cuộn tìm. */}
      <div className="fixed inset-x-0 bottom-0 border-t border-slate-200 bg-white/95 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
        <div className="mx-auto max-w-xl space-y-2">
          {sendError && (
            <p role="alert" className="text-center text-base text-rose-700">
              {sendError}
            </p>
          )}
          <p className="text-center text-sm text-slate-600">
            Hiện ngay trên màn hình của {sender}, kể cả khi đang nghe điện thoại.
          </p>
          <button
            type="button"
            onClick={() => onRespond('REJECTED_STOP_TRANSFER')}
            disabled={sending !== null}
            className="w-full rounded-2xl bg-rose-600 px-4 py-4 text-[20px] font-bold text-white shadow-sm hover:bg-rose-700 focus:outline-none focus:ring-4 focus:ring-rose-300 disabled:opacity-70"
          >
            {sending === 'REJECTED_STOP_TRANSFER' ? 'Đang gửi…' : `🛑 Khuyên ${sender} DỪNG giao dịch`}
          </button>
          <button
            type="button"
            onClick={() => onRespond('APPROVED')}
            disabled={sending !== null}
            className="w-full rounded-xl px-4 py-2.5 text-base font-semibold text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50 disabled:opacity-70"
          >
            {sending === 'APPROVED' ? 'Đang gửi…' : `Tôi đã gọi nói chuyện với ${sender}`}
          </button>
        </div>
      </div>
    </>
  );
}
