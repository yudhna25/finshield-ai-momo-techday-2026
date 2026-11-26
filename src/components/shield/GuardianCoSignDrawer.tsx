'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  LoaderCircle,
  MessageSquareWarning,
  OctagonX,
  PhoneCall,
  Send,
  Users,
  X,
} from 'lucide-react';
import type { RiskVerdict } from '@/shared/types';
import type { GuardianPublicView } from '@/app/api/shield/_lib/guardian';
import { useGuardianStatus } from './useGuardianStatus';
import { buildGuardianMessage, describeAgo } from './guardian-message';
import { nudgeTextForSender, type GuardianNudge } from './guardian-nudges';

const SENDER_KEY = 'finshield.senderAlias';

function readSavedSender(): string {
  try {
    return window.localStorage.getItem(SENDER_KEY) ?? '';
  } catch {
    return '';
  }
}

function saveSender(name: string) {
  try {
    window.localStorage.setItem(SENDER_KEY, name);
  } catch {
    // trình duyệt chặn lưu trữ: chỉ mất tiện ích nhớ tên
  }
}

/** Khung lớn cố định trên đầu màn hình khi người thân vừa gửi lời nhắn. Ở lại tới khi người gửi bấm đóng. */
function GuardianNudgeAlert({
  nudge,
  guardianName,
  onClose,
}: {
  nudge: GuardianNudge;
  guardianName: string;
  onClose: () => void;
}) {
  return (
    <div role="alert" className="fixed inset-x-0 top-16 z-50 flex justify-center px-3">
      <div className="w-full max-w-xl rounded-2xl border-2 border-rose-400 bg-rose-600 p-4 text-white shadow-2xl">
        <div className="flex items-start gap-3">
          <MessageSquareWarning className="mt-1 h-7 w-7 shrink-0" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold uppercase tracking-wide text-rose-100">{guardianName} nhắn cho bạn</p>
            <p className="mt-1 text-xl font-bold leading-snug">{nudgeTextForSender(nudge.code, guardianName)}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng lời nhắn"
            className="h-9 w-9 shrink-0 rounded-lg text-rose-100 hover:bg-rose-700 hover:text-white"
          >
            <X className="mx-auto h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

/** Danh sách lời nhắn trong thẻ kết quả, mới nhất lên đầu. */
function NudgeList({ nudges, guardianName }: { nudges: GuardianNudge[]; guardianName: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <div className="rounded-xl border-2 border-rose-200 bg-rose-50 p-3">
      <p className="flex items-center gap-2 text-sm font-semibold text-rose-800">
        <MessageSquareWarning className="h-4 w-4" aria-hidden="true" /> Lời nhắn từ {guardianName}
      </p>
      <ul className="mt-1 space-y-1">
        {[...nudges].reverse().map((n, i) => (
          <li key={`${n.sentAt}-${i}`} className={`text-sm ${i === 0 ? 'font-bold text-rose-900' : 'text-rose-800'}`}>
            {nudgeTextForSender(n.code, guardianName)}{' '}
            <span className="font-normal text-rose-600">· {describeAgo(n.sentAt, now)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

interface CreatedLink {
  token: string;
  url: string;
  expiresAt: string;
  guardianName: string;
  senderAlias: string;
  amountVnd: number;
  /** Mã 4 số cùng hiện ở trang người thân: đọc cho nhau qua điện thoại để chắc link là thật. */
  verificationCode: string;
}


/**
 * "Nhờ người thân đồng duyệt 1 chạm": khối trong thẻ kết quả + ngăn kéo tạo link thật
 * `/guardian/[token]`, mã QR quét bằng điện thoại thứ 2, nút sao chép / chia sẻ, và chờ câu trả lời.
 */
export function GuardianCoSign({ verdict, senderOnCall = false }: { verdict: RiskVerdict; senderOnCall?: boolean }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [link, setLink] = useState<CreatedLink | null>(null);
  const wait = useGuardianStatus(link?.token ?? null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const answer = wait.phase === 'answered' ? wait.request : null;
  const answerStatus = answer?.status;
  const latestRequest = wait.phase === 'pending' || wait.phase === 'answered' ? wait.request : null;
  const nudges = latestRequest?.nudges ?? [];

  // Người thân vừa trả lời -> đóng ngăn kéo để người gửi thấy ngay khối kết quả lớn trong thẻ.
  // Phụ thuộc vào TRẠNG THÁI (không phải object, vì object mới sau mỗi lần hỏi lại 2 giây).
  useEffect(() => {
    if (answerStatus) setOpen(false);
  }, [answerStatus]);

  // Lời nhắn mới -> hiện khung lớn cố định trên đầu màn hình (kể cả khi đang mở ngăn kéo).
  const seenNudges = useRef(0);
  const [alertNudge, setAlertNudge] = useState<GuardianNudge | null>(null);
  useEffect(() => {
    if (nudges.length > seenNudges.current) {
      seenNudges.current = nudges.length;
      setAlertNudge(nudges[nudges.length - 1]);
      setOpen(false);
      try {
        navigator.vibrate?.([300, 150, 300]);
      } catch {
        // trình duyệt không hỗ trợ rung
      }
    }
  }, [nudges]);

  return (
    <>
      {alertNudge && link && (
        <GuardianNudgeAlert nudge={alertNudge} guardianName={link.guardianName} onClose={() => setAlertNudge(null)} />
      )}
      <GuardianStatusBlock
        link={link}
        answer={answer}
        expired={wait.phase === 'expired' || wait.phase === 'missing'}
        onOpen={() => setOpen(true)}
        onNewLink={() => {
          setLink(null);
          seenNudges.current = 0;
          setOpen(true);
        }}
      />
      {link && nudges.length > 0 && <NudgeList nudges={nudges} guardianName={link.guardianName} />}

      <dialog
        ref={dialogRef}
        aria-labelledby="guardian-title"
        onCancel={(e) => {
          e.preventDefault();
          setOpen(false);
        }}
        onClick={(e) => {
          if (e.target === dialogRef.current) setOpen(false); // bấm ra nền mờ để đóng
        }}
        className="mx-auto mb-0 mt-auto w-full max-w-lg rounded-t-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-xl backdrop:bg-slate-900/50 sm:m-auto sm:rounded-2xl"
      >
        <div className="max-h-[85dvh] overflow-y-auto p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="flex items-center gap-2 text-sm font-semibold text-[#B0206F]">
                <Users className="h-4 w-4" aria-hidden="true" /> Người thân xem giúp
              </p>
              <h2 id="guardian-title" className="mt-1 text-xl font-bold leading-snug">
                Nhờ người thân xem giúp trước khi chuyển
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Đóng"
              className="h-9 w-9 shrink-0 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            >
              <X className="mx-auto h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {link ? (
            <LinkPanel link={link} wait={wait} />
          ) : (
            <CreateForm
              verdict={verdict}
              senderOnCall={senderOnCall}
              onCreated={(created) => {
                setLink(created);
              }}
            />
          )}
        </div>
      </dialog>
    </>
  );
}

function GuardianStatusBlock({
  link,
  answer,
  expired,
  onOpen,
  onNewLink,
}: {
  link: CreatedLink | null;
  answer: GuardianPublicView | null;
  expired: boolean;
  onOpen: () => void;
  onNewLink: () => void;
}) {
  if (answer?.status === 'REJECTED_STOP_TRANSFER') {
    return (
      <div role="alert" className="rounded-xl border-2 border-rose-300 bg-rose-50 p-3 text-rose-800">
        <p className="flex items-start gap-2 text-base font-bold">
          <OctagonX className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          {answer.guardianName} khuyên bạn DỪNG GIAO DỊCH NGAY!
        </p>
        <p className="mt-1 text-sm">Đừng chuyển tiền. Hãy gọi lại cho {answer.guardianName} để nói chuyện trực tiếp.</p>
      </div>
    );
  }
  if (answer?.status === 'APPROVED') {
    // "Đã gọi nói chuyện" — cố ý KHÔNG dùng màu xanh hay chữ "an toàn": kẻ gian có thể tự bấm
    // nếu ép nạn nhân gửi link cho chúng, nên câu trả lời này không được xóa cảnh báo của FinShield.
    return (
      <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-950">
        <p className="flex items-start gap-2 font-semibold">
          <PhoneCall className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          {answer.guardianName} báo đã gọi nói chuyện với bạn.
        </p>
        <p className="mt-1 text-sm">
          Cảnh báo của FinShield vẫn giữ nguyên. Chỉ chuyển tiền khi chính bạn đã kiểm tra lại trong ứng dụng ngân hàng
          và không còn ai đang giục bạn. Nếu người vừa trả lời không phải người thân bạn đã gọi điện, đừng chuyển.
        </p>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-pink-200 bg-pink-50 p-3 sm:flex-row sm:items-center">
      <p className="text-sm text-[#7A1650]">
        {expired
          ? 'Link nhờ người thân đã hết hạn. Tạo link mới nếu bạn vẫn định chuyển tiền.'
          : link
            ? `Đang chờ ${link.guardianName} trả lời…`
            : 'Gọi điện hỏi ý kiến người thân trước khi chuyển. FinShield giúp bạn gửi kèm chi tiết cảnh báo và mã đối chiếu.'}
      </p>
      <button
        type="button"
        onClick={expired ? onNewLink : onOpen}
        className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#D82D8B] px-3 py-2 text-sm font-semibold text-white hover:bg-[#c0257a] sm:ml-auto"
      >
        <Users className="h-4 w-4" aria-hidden="true" />
        {expired ? 'Tạo link mới' : link ? 'Xem link' : 'Nhờ người thân'}
      </button>
    </div>
  );
}

function CreateForm({
  verdict,
  senderOnCall,
  onCreated,
}: {
  verdict: RiskVerdict;
  senderOnCall: boolean;
  onCreated: (link: CreatedLink) => void;
}) {
  const [sender, setSender] = useState('');
  const [guardian, setGuardian] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setSender(readSavedSender()), []);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/shield/guardian', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          alertId: verdict.verdictId,
          senderAlias: sender.trim(),
          guardianName: guardian.trim(),
          amountVnd: 0, // máy chủ lấy số tiền từ kết quả đã lưu
          riskSummary: verdict.headline.slice(0, 500),
          // Để người thân hiểu vì sao gọi không được (máy đang bận với kẻ gian).
          isOnSuspiciousCall: senderOnCall,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        shareToken?: string;
        expiresAt?: string;
        request?: GuardianPublicView;
        error?: string;
      } | null;
      if (!res.ok || !data?.shareToken || !data.expiresAt || !data.request) {
        setError(data?.error ?? 'Chưa tạo được link. Vui lòng thử lại.');
        return;
      }
      saveSender(sender.trim());
      onCreated({
        token: data.shareToken,
        url: `${window.location.origin}/guardian/${data.shareToken}`,
        expiresAt: data.expiresAt,
        guardianName: data.request.guardianName,
        senderAlias: data.request.senderAlias,
        amountVnd: data.request.amountVnd,
        verificationCode: data.request.verificationCode,
      });
    } catch {
      setError('Mất kết nối mạng. Kiểm tra mạng rồi thử lại.');
    } finally {
      setBusy(false);
    }
  };

  const ready = sender.trim() && guardian.trim() && !busy;

  return (
    <form
      className="mt-4 space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) void submit();
      }}
    >
      <p className="text-[15px] leading-relaxed text-slate-600">
        Cách tốt nhất là <strong className="text-slate-900">gọi điện</strong> cho người thân. FinShield tạo thêm 1 link
        (hiệu lực 30 phút) để họ xem mức rủi ro và bằng chứng, kèm <strong className="text-slate-900">mã đối chiếu</strong>{' '}
        để họ biết link đúng là của bạn.
      </p>
      <label className="block">
        <span className="mb-1 block text-sm font-medium text-slate-700">Tên của bạn (người thân sẽ thấy)</span>
        <input
          value={sender}
          onChange={(e) => setSender(e.target.value)}
          maxLength={80}
          placeholder="Ví dụ: Cô Hoa"
          autoComplete="nickname"
          className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-[15px] outline-none focus:border-slate-400 focus:ring-4 focus:ring-slate-100"
        />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-medium text-slate-700">Gửi cho ai?</span>
        <input
          value={guardian}
          onChange={(e) => setGuardian(e.target.value)}
          maxLength={80}
          placeholder="Ví dụ: Anh Minh, Con trai Nam"
          className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-[15px] outline-none focus:border-slate-400 focus:ring-4 focus:ring-slate-100"
        />
      </label>
      {error && (
        <p role="alert" className="text-sm text-rose-700">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={!ready}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#D82D8B] px-5 py-3 text-base font-semibold text-white hover:bg-[#c0257a] disabled:cursor-not-allowed disabled:bg-slate-300"
      >
        {busy ? <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" /> : <Send className="h-5 w-5" aria-hidden="true" />}
        Tạo link nhờ người thân
      </button>
    </form>
  );
}

function LinkPanel({ link, wait }: { link: CreatedLink; wait: ReturnType<typeof useGuardianStatus> }) {
  const [qr, setQr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const message = buildGuardianMessage(link);

  useEffect(() => {
    let alive = true;
    // Thư viện QR chỉ tải khi cần.
    import('qrcode')
      .then((QR) => QR.toDataURL(link.url, { margin: 1, width: 360, errorCorrectionLevel: 'M' }))
      .then((dataUrl) => alive && setQr(dataUrl))
      .catch(() => alive && setQr(null));
    return () => {
      alive = false;
    };
  }, [link.url]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(id);
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const minutesLeft = Math.max(0, Math.ceil((new Date(link.expiresAt).getTime() - now) / 60_000));
  const answered = wait.phase === 'answered';

  return (
    <div className="mt-4 space-y-4">
      {/* Bước 1: gọi điện — tin nhắn có link lạ rất dễ bị người cẩn thận nghi là lừa đảo. */}
      <div className="rounded-xl border-2 border-teal-200 bg-teal-50 p-4">
        <p className="flex items-center gap-2 text-base font-bold text-teal-900">
          <PhoneCall className="h-5 w-5 shrink-0" aria-hidden="true" /> Bước 1: Gọi điện cho {link.guardianName} ngay
        </p>
        <p className="mt-1 text-sm text-teal-900">
          Đọc cho {link.guardianName} mã đối chiếu dưới đây. Trang {link.guardianName} mở ra cũng hiện đúng mã này, nhờ vậy
          họ biết link là của bạn chứ không phải của kẻ mạo danh.
        </p>
        <p className="mt-2 text-center">
          <span className="sr-only">Mã đối chiếu: </span>
          <span className="inline-block rounded-lg bg-white px-4 py-1.5 font-mono text-3xl font-bold tracking-[0.3em] text-slate-900 ring-1 ring-teal-200">
            {link.verificationCode}
          </span>
        </p>
      </div>

      <div>
        <p className="text-sm font-semibold text-slate-800">Bước 2: Gửi chi tiết để {link.guardianName} xem</p>
        <div className="mt-2 flex flex-col items-center gap-3 sm:flex-row sm:items-start">
          <div className="flex h-36 w-36 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white p-2">
            {qr ? (
              <img src={qr} alt={`Mã QR mở link cho ${link.guardianName}`} className="h-full w-full" />
            ) : (
              <LoaderCircle className="h-6 w-6 animate-spin text-slate-400" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-2 text-sm">
            <p className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-slate-700">{message}</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void copy()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 font-semibold text-white hover:bg-slate-800"
              >
                {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
                {copied ? 'Đã sao chép' : 'Sao chép tin nhắn'}
              </button>
              {canShare && (
                <button
                  type="button"
                  onClick={() => void navigator.share({ text: message }).catch(() => {})}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 font-semibold text-slate-800 ring-1 ring-slate-200 hover:bg-slate-50"
                >
                  <Send className="h-4 w-4" aria-hidden="true" /> Gửi qua Zalo/Messenger
                </button>
              )}
              <a
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 font-semibold text-[#B0206F] ring-1 ring-pink-200 hover:bg-pink-50"
              >
                Mở thử góc nhìn Người thân <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl bg-slate-50 p-3 text-sm" aria-live="polite">
        {answered ? (
          <p className="font-semibold text-slate-900">
            {wait.request.guardianName} đã trả lời. Đóng cửa sổ này để xem.
          </p>
        ) : wait.phase === 'expired' || wait.phase === 'missing' ? (
          <p className="font-semibold text-slate-900">Link đã hết hạn. Đóng cửa sổ và tạo link mới nếu cần.</p>
        ) : (
          <p className="flex items-center gap-2 text-slate-700">
            <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
            Đang chờ {link.guardianName} trả lời · link còn hiệu lực khoảng {minutesLeft} phút
          </p>
        )}
      </div>
    </div>
  );
}
