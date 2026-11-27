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
export const PRESET_DEMO_SENDER_ALIAS = 'Cô Hoa (Demo)';
export const PRESET_DEMO_GUARDIAN_NAME = 'Anh Minh (Demo)';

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
    // Browser blocked storage
  }
}

/** Không cho đóng khung lời nhắn trong mấy giây đầu: kẻ gian đang giữ máy sẽ bảo nạn nhân "bấm X đi". */
const NUDGE_ALERT_LOCK_MS = 5_000;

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
  const [secondsLocked, setSecondsLocked] = useState(Math.ceil(NUDGE_ALERT_LOCK_MS / 1000));
  useEffect(() => {
    // Mỗi lời nhắn mới khóa lại từ đầu.
    setSecondsLocked(Math.ceil(NUDGE_ALERT_LOCK_MS / 1000));
    const id = window.setInterval(() => setSecondsLocked((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => window.clearInterval(id);
  }, [nudge.sentAt, nudge.code]);

  return (
    <div role="alert" className="fixed inset-x-0 top-16 z-50 flex justify-center px-3">
      <div className="animate-zen-pop w-full max-w-xl rounded-2xl border-2 border-[var(--fs-danger-border)] bg-[var(--fs-danger)] p-4 text-[var(--fs-on-danger)] shadow-[var(--fs-shadow-4)]">
        <div className="flex items-start gap-3">
          <MessageSquareWarning className="mt-1 h-7 w-7 shrink-0" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-wide opacity-90">{guardianName} nhắn cho bạn</p>
            <p className="mt-1 text-xl font-semibold leading-snug">{nudgeTextForSender(nudge.code, guardianName)}</p>
          </div>
          {secondsLocked > 0 ? (
            <span className="shrink-0 rounded-full bg-black/15 px-2.5 py-1 text-xs font-semibold tabular-nums" aria-hidden="true">
              {secondsLocked}s
            </span>
          ) : (
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng lời nhắn"
              className="pressable zen-focus flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black/15 text-[var(--fs-on-danger)] hover:bg-black/25"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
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
    <div className="rounded-2xl border border-[var(--fs-danger-border)] bg-[var(--fs-danger-soft)] p-3.5 text-[var(--fs-danger-ink)]">
      <p className="flex items-center gap-2 text-xs font-semibold">
        <MessageSquareWarning className="h-4 w-4 shrink-0 text-[var(--fs-danger)]" aria-hidden="true" /> Lời nhắn từ {guardianName}
      </p>
      <ul className="mt-1.5 space-y-1">
        {[...nudges].reverse().map((n, i) => (
          <li key={`${n.sentAt}-${i}`} className={`text-[13.5px] ${i === 0 ? 'font-semibold' : 'opacity-90'}`}>
            {nudgeTextForSender(n.code, guardianName)}{' '}
            <span className="text-xs font-normal opacity-75">· {describeAgo(n.sentAt, now)}</span>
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
  verificationCode: string;
}

export function GuardianCoSign({
  verdict,
  senderOnCall = false,
  presetDemo = false,
  onEngaged,
  onRequested,
}: {
  verdict: RiskVerdict;
  senderOnCall?: boolean;
  /**
   * Kết quả từ "Thử nhanh dữ liệu mẫu": điền sẵn tên demo và hiện sẵn nút "Mở thử góc nhìn Người thân"
   * cho giám khảo (người dùng thật chỉ thấy nút đó sau khi tự bấm "Hiện link").
   */
  presetDemo?: boolean;
  onEngaged?: () => void;
  onRequested?: () => void;
}) {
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
        onOpen={() => {
          onEngaged?.();
          onRequested?.();
          setOpen(true);
        }}
        onNewLink={() => {
          setLink(null);
          seenNudges.current = 0;
          onRequested?.();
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
          if (e.target === dialogRef.current) setOpen(false);
        }}
        className="mx-auto mb-0 mt-auto w-full max-w-lg rounded-t-[28px] border border-[var(--fs-border-subtle)] bg-[var(--fs-surface)] p-0 text-[var(--fs-ink-strong)] shadow-[var(--fs-shadow-4)] backdrop:bg-[var(--fs-overlay)] backdrop:backdrop-blur-md sm:m-auto sm:rounded-[28px]"
      >
        <div className="max-h-[88dvh] overflow-y-auto p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="inline-flex items-center gap-1.5 rounded-full bg-[var(--fs-brand-soft)] px-2.5 py-0.5 text-[11.5px] font-semibold text-[var(--fs-brand-ink)]">
                <Users className="h-3.5 w-3.5 text-[var(--fs-brand)]" aria-hidden="true" />
                Người thân Đồng duyệt 1 chạm
              </p>
              <h2
                id="guardian-title"
                className="mt-2 text-[20px] font-semibold leading-snug tracking-[-0.025em] text-[var(--fs-ink-strong)]"
              >
                Nhờ người thân xem giúp trước khi chuyển
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Đóng"
              className="pressable zen-focus flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--fs-ink-muted)] hover:bg-[var(--fs-neutral-soft)] hover:text-[var(--fs-ink-strong)]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {link ? (
            <LinkPanel link={link} wait={wait} presetDemo={presetDemo} />
          ) : (
            <CreateForm
              verdict={verdict}
              senderOnCall={senderOnCall}
              presetDemo={presetDemo}
              onCreated={(created) => {
                onEngaged?.();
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
  // Sau khi có câu trả lời vẫn phải xem lại được cặp từ (người thân gọi hỏi) và gửi cho người khác
  // (nếu kẻ gian chộp link và bấm trước, nạn nhân không bị khóa cứng).
  // Khi người thân đã khuyên DỪNG thì KHÔNG cho "gửi người thân khác": tạo link mới sẽ xóa khung DỪNG
  // khỏi màn hình, kẻ gian có thể xúi bấm để che lời khuyên đó.
  const followUp = (allowNewLink: boolean) => link && (
    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-black/10 pt-3 text-[12.5px]">
      <span>
        Cặp từ đối chiếu: <strong className="text-[14px]">{link.verificationCode}</strong>
      </span>
      <button
        type="button"
        onClick={onOpen}
        className="pressable zen-focus rounded-full border border-[var(--fs-border-subtle)] bg-[var(--fs-surface)] px-3 py-1.5 font-semibold text-[var(--fs-ink-strong)]"
      >
        Xem lại link
      </button>
      {allowNewLink && (
        <button
          type="button"
          onClick={onNewLink}
          className="pressable zen-focus rounded-full border border-[var(--fs-border-subtle)] bg-[var(--fs-surface)] px-3 py-1.5 font-semibold text-[var(--fs-ink-strong)]"
        >
          Gửi người thân khác
        </button>
      )}
    </div>
  );
  if (answer?.status === 'REJECTED_STOP_TRANSFER') {
    return (
      <div
        role="alert"
        className="animate-zen-pop rounded-2xl border-2 border-[var(--fs-danger-border)] bg-[var(--fs-danger-soft)] p-4 text-[var(--fs-danger-ink)]"
      >
        <p className="flex items-start gap-2.5 text-[15.5px] font-semibold">
          <OctagonX className="mt-0.5 h-5 w-5 shrink-0 text-[var(--fs-danger)]" aria-hidden="true" />
          {answer.guardianName} khuyên bạn DỪNG GIAO DỊCH NGAY!
        </p>
        <p className="mt-1 text-[13.5px] leading-relaxed">
          Đừng chuyển tiền. Hãy gọi lại ngay cho {answer.guardianName} để nói chuyện trực tiếp.
        </p>
        {followUp(false)}
      </div>
    );
  }
  if (answer?.status === 'APPROVED') {
    return (
      <div
        role="status"
        className="rounded-2xl border border-[var(--fs-warn-border)] bg-[var(--fs-warn-soft)] p-4 text-[var(--fs-warn-ink)]"
      >
        <p className="flex items-start gap-2 font-semibold">
          <PhoneCall className="mt-0.5 h-5 w-5 shrink-0 text-[var(--fs-warn)]" aria-hidden="true" />
          {answer.guardianName} báo đã gọi nói chuyện với bạn.
        </p>
        <p className="mt-1 text-[13px] leading-relaxed">
          Cảnh báo của FinShield vẫn giữ nguyên. Chỉ chuyển tiền khi chính bạn đã tự kiểm tra trong ứng dụng ngân hàng
          và không còn ai đang giục bạn. Nếu {answer.guardianName} chưa hề gọi cho bạn, có thể ai khác đã bấm: hãy gửi
          cho người thân khác.
        </p>
        {followUp(true)}
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-[var(--fs-brand-border)] bg-[var(--fs-brand-soft)] p-3.5 sm:flex-row sm:items-center">
      <p className="min-w-0 flex-1 text-[13.5px] leading-snug text-[var(--fs-brand-ink)]">
        {expired
          ? 'Link nhờ người thân đã hết hạn. Tạo link mới nếu bạn vẫn cần tham khảo.'
          : link
            ? `Đang chờ ${link.guardianName} phản hồi Realtime…`
            : '89% nạn nhân chỉ kể với người thân sau khi đã mất tiền. Gọi điện cho người thân, FinShield gửi kèm chi tiết và cặp từ đối chiếu.'}
      </p>
      <button
        type="button"
        onClick={expired ? onNewLink : onOpen}
        className="pressable zen-focus inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-[var(--fs-radius-control)] bg-[var(--fs-brand)] px-4 py-2 text-[13px] font-semibold text-[var(--fs-on-brand)] hover:bg-[var(--fs-brand-hover)] sm:ml-auto"
      >
        <Users className="h-4 w-4" aria-hidden="true" />
        {expired ? 'Tạo link mới' : link ? 'Xem link & QR' : 'Nhờ người thân duyệt'}
      </button>
    </div>
  );
}

function CreateForm({
  verdict,
  senderOnCall,
  presetDemo,
  onCreated,
}: {
  verdict: RiskVerdict;
  senderOnCall: boolean;
  presetDemo: boolean;
  onCreated: (link: CreatedLink) => void;
}) {
  const [sender, setSender] = useState(() => (presetDemo ? PRESET_DEMO_SENDER_ALIAS : ''));
  const [guardian, setGuardian] = useState(() => (presetDemo ? PRESET_DEMO_GUARDIAN_NAME : ''));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const saved = readSavedSender();
    if (saved) setSender(saved);
    else if (presetDemo) setSender(PRESET_DEMO_SENDER_ALIAS);
    if (presetDemo) setGuardian((current) => current || PRESET_DEMO_GUARDIAN_NAME);
  }, [presetDemo]);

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
          amountVnd: 0,
          riskSummary: verdict.headline.slice(0, 500),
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
      className="mt-4 space-y-3.5"
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) void submit();
      }}
    >
      <p className="text-[14px] leading-relaxed text-[var(--fs-ink-muted)]">
        FinShield tạo 1 link riêng (hiệu lực 30 phút) kèm{' '}
        <strong className="font-semibold text-[var(--fs-ink-strong)]">cặp từ đối chiếu</strong> (vd “Mèo Vàng”) để người
        thân biết chắc link đúng là của bạn.
      </p>
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-[var(--fs-ink-muted)]">Tên của bạn (người thân sẽ thấy)</span>
        <input
          value={sender}
          onChange={(e) => setSender(e.target.value)}
          maxLength={80}
          placeholder="Ví dụ: Cô Hoa"
          autoComplete="nickname"
          className="min-h-[44px] w-full rounded-[var(--fs-radius-input)] border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] px-3.5 py-2.5 text-[14.5px] text-[var(--fs-ink-strong)] outline-none focus:border-[var(--fs-border-active)] focus:bg-[var(--fs-surface)]"
        />
      </label>
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-[var(--fs-ink-muted)]">Gửi cho người thân nào?</span>
        <input
          value={guardian}
          onChange={(e) => setGuardian(e.target.value)}
          maxLength={80}
          placeholder="Ví dụ: Anh Minh, Con trai Nam"
          className="min-h-[44px] w-full rounded-[var(--fs-radius-input)] border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] px-3.5 py-2.5 text-[14.5px] text-[var(--fs-ink-strong)] outline-none focus:border-[var(--fs-border-active)] focus:bg-[var(--fs-surface)]"
        />
      </label>
      {error && (
        <p role="alert" className="text-xs font-medium text-[var(--fs-danger-ink)]">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={!ready}
        className="pressable zen-focus inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[var(--fs-radius-control)] bg-[var(--fs-brand)] px-5 py-3 text-[15px] font-semibold text-[var(--fs-on-brand)] hover:bg-[var(--fs-brand-hover)] disabled:opacity-40"
      >
        {busy ? <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" /> : <Send className="h-4 w-4" aria-hidden="true" />}
        Tạo link &amp; cặp từ đối chiếu
      </button>
    </form>
  );
}

function LinkPanel({
  link,
  wait,
  presetDemo,
}: {
  link: CreatedLink;
  wait: ReturnType<typeof useGuardianStatus>;
  presetDemo: boolean;
}) {
  const [qr, setQr] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const message = buildGuardianMessage(link);

  useEffect(() => {
    let alive = true;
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
      <div className="rounded-2xl border border-[var(--fs-safe-border)] bg-[var(--fs-safe-soft)] p-4">
        <p className="flex items-center gap-2 text-[14.5px] font-semibold text-[var(--fs-safe-ink)]">
          <PhoneCall className="h-4 w-4 shrink-0 text-[var(--fs-safe)]" aria-hidden="true" />
          Bước 1: Gọi cho {link.guardianName} &amp; đọc cặp từ đối chiếu
        </p>
        <p className="mt-1 text-xs leading-relaxed text-[var(--fs-safe-ink)]/90">
          Trang {link.guardianName} mở ra cũng hiện đúng cặp từ này để biết link là thật. Đây là chữ, không phải mã OTP.
        </p>
        <div className="mt-3 text-center">
          <span className="sr-only">Cặp từ đối chiếu: </span>
          <span className="inline-block rounded-2xl border border-[var(--fs-safe-border)] bg-[var(--fs-surface)] px-5 py-2 text-2xl font-bold text-[var(--fs-ink-strong)] shadow-[var(--fs-shadow-1)]">
            {link.verificationCode}
          </span>
        </div>
      </div>

      <div>
        <p className="text-[13px] font-semibold text-[var(--fs-ink-strong)]">
          Bước 2: Gửi chi tiết cho {link.guardianName}
        </p>
        <div className="mt-2.5 flex flex-col items-center gap-3 sm:flex-row sm:items-start">
          {revealed && (
            <div className="flex h-36 w-36 shrink-0 items-center justify-center rounded-2xl border border-[var(--fs-border-pale)] bg-white p-2 shadow-[var(--fs-shadow-1)]">
              {qr ? (
                <img src={qr} alt={`Mã QR mở link cho ${link.guardianName}`} className="h-full w-full" />
              ) : (
                <LoaderCircle className="h-6 w-6 animate-spin text-slate-400" aria-hidden="true" />
              )}
            </div>
          )}
          <div className="min-w-0 flex-1 space-y-2.5 text-xs">
            {/* Ẩn link & QR mặc định: kẻ gian đang xem màn hình (chia sẻ màn hình) không lấy được link để tự bấm. */}
            {revealed ? (
              <p className="rounded-xl border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] p-2.5 leading-relaxed text-[var(--fs-ink-base)] [overflow-wrap:anywhere]">
                {message}
              </p>
            ) : (
              <div className="rounded-xl border border-dashed border-[var(--fs-border-subtle)] bg-[var(--fs-surface-subtle)] p-2.5 leading-relaxed text-[var(--fs-ink-base)]">
                <p>
                  Link và mã QR đang được <strong>ẩn</strong> để người khác nhìn màn hình của bạn (kể cả qua chia sẻ màn
                  hình) không lấy được. Bấm “Sao chép tin nhắn” hoặc “Zalo / Messenger” để gửi thẳng.
                </p>
                <button
                  type="button"
                  onClick={() => setRevealed(true)}
                  className="pressable zen-focus mt-2 inline-flex items-center gap-1 rounded-full border border-[var(--fs-border-subtle)] bg-[var(--fs-surface)] px-3 py-1.5 font-semibold text-[var(--fs-ink-strong)]"
                >
                  Hiện link &amp; mã QR
                </button>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void copy()}
                className="pressable zen-focus inline-flex items-center gap-1.5 rounded-full bg-[var(--fs-neutral-solid)] px-3.5 py-2 text-xs font-semibold text-[var(--fs-on-neutral)] hover:bg-[var(--fs-neutral-hover)]"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-[var(--fs-safe)]" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                {copied ? 'Đã sao chép' : 'Sao chép tin nhắn'}
              </button>
              {canShare && (
                <button
                  type="button"
                  onClick={() => void navigator.share({ text: message }).catch(() => {})}
                  className="pressable zen-focus inline-flex items-center gap-1.5 rounded-full border border-[var(--fs-border-subtle)] bg-[var(--fs-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--fs-ink-strong)]"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  Zalo / Messenger
                </button>
              )}
              {/* Chỉ cho mẫu thử (giám khảo) hoặc khi người dùng đã tự bấm "Hiện link": tránh việc kẻ gian đang
                  xem màn hình xúi nạn nhân mở trang người thân ngay trên máy mình. */}
              {(presetDemo || revealed) && (
                <a
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pressable zen-focus inline-flex items-center gap-1.5 rounded-full border border-[var(--fs-brand-border)] bg-[var(--fs-brand-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--fs-brand-ink)]"
                >
                  Mở thử góc nhìn Người thân
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] p-3 text-xs" aria-live="polite">
        {answered ? (
          <p className="font-semibold text-[var(--fs-ink-strong)]">
            {wait.request.guardianName} đã phản hồi. Đóng hộp thoại để xem kết quả.
          </p>
        ) : wait.phase === 'expired' || wait.phase === 'missing' ? (
          <p className="font-semibold text-[var(--fs-ink-strong)]">Link đã hết hạn. Đóng cửa sổ và tạo link mới.</p>
        ) : (
          <p className="flex items-center gap-2 text-[var(--fs-ink-base)]">
            <LoaderCircle className="h-3.5 w-3.5 animate-spin text-[var(--fs-brand)]" aria-hidden="true" />
            Đang chờ {link.guardianName} trả lời Realtime · hiệu lực còn khoảng{' '}
            <strong className="font-mono tabular-nums">{minutesLeft} phút</strong>
          </p>
        )}
      </div>
    </div>
  );
}
