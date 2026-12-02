'use client';

import React, { useEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { Send, X } from 'lucide-react';
import { z } from 'zod';
import { useDialogA11y } from '@/components/ops/useDialogA11y';
import { useAppShell } from '@/components/shared/AppShell';
import { getOrCreateDeviceId } from '@/components/community/device-profile';
import { COMPOSER_PREFILL_KEY } from '@/components/community/community-copy';
import type { CommunityDraft } from '@/components/community/draft-from-verdict';
import { getCharityAccounts } from '@/lib/official-data';
import { INTENTS, type Intent } from '@/lib/assistant/router';
import { sanitizeAssistantDraft } from '@/lib/assistant/privacy';
import { createAssistantConversation } from './conversation';
import { RecoveryPlan } from './RecoveryPlan';
import styles from './assistant.module.css';

const ReplySchema = z.object({
  intent: z.enum(INTENTS), reply: z.string().max(5000),
  card: z.object({ kind: z.enum(['VERDICT', 'CHARITY', 'PLAN', 'DRAFT']), data: z.unknown() }).optional(),
  // Server actions are deliberately not used as browser hrefs.
  actions: z.array(z.object({ label: z.string().max(100) })).max(4).optional(),
});
const VerdictSchema = z.object({
  riskScore: z.number().min(0).max(100), riskLevel: z.enum(['SAFE', 'CAUTION', 'HIGH', 'CRITICAL']),
  title: z.string().max(2000), advice: z.string().max(2000), typologyLabel: z.string().max(200),
  evidence: z.array(z.string().max(2000)).max(4), fallback: z.boolean(),
  analysisSource: z.enum(['MODEL_ASSISTED', 'DETERMINISTIC', 'AI_UNAVAILABLE']),
});
const DraftSchema = z.object({ title: z.string().max(120), body: z.string().max(1000) });
const CharitySchema = z.object({ verdict: VerdictSchema, match: z.object({
  status: z.enum(['MATCH_ACTIVE', 'MATCH_EXPIRED', 'IMPERSONATION', 'NOT_LISTED']),
  account: z.object({ id: z.string() }).optional(),
}) });
type Reply = z.infer<typeof ReplySchema>;
type ChatMessage = { role: 'user' | 'assistant'; text: string; response?: Reply };
const chips: { intent: Intent; label: string }[] = [
  { intent: 'RECOVERY', label: 'Tôi vừa bị lừa' },
  { intent: 'ANALYZE', label: 'Kiểm tra tin nhắn' },
  { intent: 'CHARITY', label: 'Quyên góp có thật không?' },
];
const button = 'zen-focus inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[var(--fs-radius-control)] border border-[var(--fs-border-strong)] bg-[var(--fs-surface)] px-4 py-2 text-base font-semibold text-[var(--fs-ink-strong)] hover:bg-[var(--fs-surface-subtle)] disabled:opacity-50';
const knownLinks: Record<string, string> = {
  'Mở Kiểm tra': '/kiem-tra', 'Xem chi tiết tại Kiểm tra': '/kiem-tra', 'Mở Kiểm tra quyên góp': '/kiem-tra',
  'Xem bài học Tự vệ': '/tu-ve', 'Mở kế hoạch tại Tự vệ': '/tu-ve', 'Mở bảng tin': '/',
};
class AssistantRequestError extends Error {
  constructor(readonly status: number) { super('Assistant request failed'); }
}

function ResultCard({ response, onDraft }: { response: Reply; onDraft: (draft: CommunityDraft) => void }) {
  if (response.card?.kind === 'DRAFT') {
    const parsed = DraftSchema.safeParse(response.card.data);
    if (!parsed.success) return null;
    const draft = sanitizeAssistantDraft(parsed.data);
    return <div className="mt-3 space-y-3 rounded-[var(--fs-radius-card)] border border-[var(--fs-border-subtle)] p-4">
      <h3 className="fs-heading text-lg">Bản nháp cảnh báo</h3>
      <p className="font-semibold">{draft.title}</p>
      <p className="whitespace-pre-wrap break-words">{draft.body}</p>
      <button type="button" className={button} onClick={() => onDraft(draft)}>Xem và sửa trước khi đăng</button>
    </div>;
  }
  const charity = response.card?.kind === 'CHARITY' ? CharitySchema.safeParse(response.card.data) : undefined;
  const verdict = response.card?.kind === 'VERDICT' ? VerdictSchema.safeParse(response.card.data) : undefined;
  const data = charity?.success ? charity.data.verdict : verdict?.success ? verdict.data : null;
  if (!data) return null;
  const official = charity?.success ? getCharityAccounts().find((a) => a.id === charity.data.match.account?.id) : undefined;
  const matchLabels = { MATCH_ACTIVE: 'Khớp tài khoản đã công bố', MATCH_EXPIRED: 'Chiến dịch đã kết thúc',
    IMPERSONATION: 'Có dấu hiệu giả danh tổ chức', NOT_LISTED: 'Không có trong danh sách chính thức' };
  const risks = { SAFE: 'Chưa thấy dấu hiệu rõ', CAUTION: 'Cần cẩn thận', HIGH: 'Rủi ro cao', CRITICAL: 'Rất nguy hiểm' };
  const riskStyle = data.riskLevel === 'SAFE' ? 'bg-[var(--fs-safe-soft)] text-[var(--fs-safe-ink)]'
    : data.riskLevel === 'CAUTION' ? 'bg-[var(--fs-warn-soft)] text-[var(--fs-warn-ink)]' : 'bg-[var(--fs-danger-soft)] text-[var(--fs-danger-ink)]';
  return <div className="mt-3 space-y-3 rounded-[var(--fs-radius-card)] border border-[var(--fs-border-subtle)] p-4">
    <span className={`inline-flex rounded-full px-3 py-1 font-semibold ${riskStyle}`}>{risks[data.riskLevel]}</span>
    <h3 className="fs-heading text-lg">{data.title}</h3>
    {charity?.success && <p className="font-semibold">{matchLabels[charity.data.match.status]}</p>}
    <p>{data.typologyLabel}</p>
    <ul className="list-disc space-y-2 pl-5">{data.evidence.map((s, i) => <li key={i}>{s}</li>)}</ul>
    {official && <p>{official.organization} · tra ngày {official.checkedAt}<br />
      <a href={official.sourceUrl} target="_blank" rel="noopener noreferrer" className={`${button} mt-2`}>Xem nguồn chính thức</a>
    </p>}
    {charity?.success && <p>Khớp danh sách không bảo đảm an toàn. Hãy tự đối chiếu tên người nhận trong ứng dụng ngân hàng trước khi chuyển.</p>}
    {data.fallback && <p>Đang dùng bộ kiểm tra có sẵn vì AI chưa trả lời được. Kết quả có thể chưa đầy đủ.</p>}
    {data.analysisSource === 'MODEL_ASSISTED' && <p>AI đã hỗ trợ đánh giá mức rủi ro. Hướng dẫn ở đây là lời khuyên có sẵn.</p>}
    <p>Kết quả chỉ hỗ trợ nhận biết dấu hiệu, không bảo đảm giao dịch an toàn.</p>
  </div>;
}

export default function AssistantPanel({ open, onClose, onDraftToCommunity, returnFocusRef }: {
  open: boolean; onClose: () => void; onDraftToCommunity: (draft: CommunityDraft) => void;
  returnFocusRef: RefObject<HTMLButtonElement | null>;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const controller = useRef<AbortController | null>(null);
  const conversation = useRef(createAssistantConversation(async (body) => {
    const response = await fetch('/api/assistant', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      signal: controller.current?.signal, body: JSON.stringify(body) });
    if (!response.ok) throw new AssistantRequestError(response.status);
    return ReplySchema.parse(await response.json());
  })).current;
  const sending = useRef(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [mode, setMode] = useState<Intent>();
  const [activeIntent, setActiveIntent] = useState<Intent>();
  const { openQrScanner } = useAppShell();
  useDialogA11y(open, onClose, ref, { returnFocusRef });

  useEffect(() => {
    if (!open) { controller.current?.abort(); return; }
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { controller.current?.abort(); document.body.style.overflow = overflow; };
  }, [open]);
  useEffect(() => {
    // Bring the newest message's start into view: a long recovery plan must open at its urgent first step, not its end.
    const log = logRef.current;
    const last = listRef.current?.lastElementChild;
    if (open && log && last) log.scrollTop += last.getBoundingClientRect().top - log.getBoundingClientRect().top - 16;
  }, [open, messages.length]);

  const approveDraft = (raw: CommunityDraft) => {
    const draft = sanitizeAssistantDraft(raw);
    try { window.sessionStorage.setItem(COMPOSER_PREFILL_KEY, JSON.stringify(draft)); } catch { /* in-place callback still works */ }
    onClose();
    onDraftToCommunity(draft);
  };
  const send = async (chip?: Intent) => {
    const message = chip ? '' : input.trim();
    if (sending.current || (!message && !chip)) return;
    sending.current = true;
    setBusy(true);
    setError('');
    const abort = new AbortController();
    controller.current = abort;
    const label = chip ? chips.find((c) => c.intent === chip)?.label ?? 'Soạn cảnh báo' : message;
    const history = messages.slice(-8).map((m) => ({ role: m.role, text: m.text.slice(0, 1000) }));
    setMessages((items) => [...items, { role: 'user', text: label }]);
    if (!chip) setInput('');
    if (chip) { conversation.select(chip); setMode(conversation.mode); setActiveIntent(chip); }
    const timeout = window.setTimeout(() => abort.abort(), 45_000);
    try {
      const reply = await conversation.send({ deviceId: getOrCreateDeviceId(), ...(message ? { message } : {}), ...(chip ? { chip } : {}), history });
      if (abort.signal.aborted) return;
      setMode(conversation.mode);
      setMessages((items) => [...items, { role: 'assistant', text: reply.reply, response: reply }]);
      setActiveIntent(reply.intent);
    } catch (err) {
      if (err instanceof AssistantRequestError && err.status === 429) setError('Bạn đã hỏi nhiều lần. Hãy đợi một phút rồi thử lại.');
      else if (!abort.signal.aborted) setError('Chưa nhận được câu trả lời. Bạn thử lại nhé. Kế hoạch ở Tự vệ vẫn dùng được.');
      else if (controller.current === abort) setError('Đã dừng chờ trả lời. Bạn có thể gửi lại hoặc mở Tự vệ.');
      if (message) setInput((current) => current || message);
    } finally {
      window.clearTimeout(timeout);
      sending.current = false;
      setBusy(false);
    }
  };

  if (!open) return null;
  return createPortal(<div className="fixed inset-0 z-[90] flex items-end justify-end bg-black/40 sm:p-4">
    <div ref={ref} role="dialog" aria-modal="true" aria-labelledby="assistant-title" id="assistant-panel" tabIndex={-1}
      className={`${styles.panel} flex max-h-[94dvh] w-full flex-col rounded-t-[var(--fs-radius-modal)] border border-[var(--fs-border-subtle)] bg-[var(--fs-surface)] text-base text-[var(--fs-ink-base)] shadow-xl sm:max-w-[480px] sm:rounded-[var(--fs-radius-modal)]`}>
      <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[var(--fs-border-subtle)] p-4">
        <div><h2 id="assistant-title" className="fs-heading text-xl text-[var(--fs-ink-strong)]">Trợ lý FinShield</h2>
          <p className="mt-2 text-base">Bạn có thể nhờ mình kiểm tra hoặc kể chuyện đang làm bạn lo.</p></div>
        <button type="button" aria-label="Đóng trợ lý" className={`${button} min-w-[48px] shrink-0 px-2`} onClick={onClose}><X aria-hidden="true" className="h-5 w-5" /></button>
      </div>
      <div ref={logRef} className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4">
        <p className="text-base leading-relaxed text-[var(--fs-ink-muted)]">Mình không chuyển tiền hay gọi ngân hàng thay bạn. Hội thoại chỉ giữ trong phiên đang mở, không lưu ở máy chủ.</p>
        <div className="flex flex-wrap gap-2">{chips.map((c, i) => <button key={c.intent} type="button" disabled={busy} className={`${button} fs-rise`} style={{ animationDelay: `${120 + i * 60}ms` }} onClick={() => void send(c.intent)}>{c.label}</button>)}</div>
        <div ref={listRef} role="log" aria-label="Hội thoại với trợ lý" aria-live="polite" aria-relevant="additions" className="space-y-4">
          {messages.map((message, i) => <div key={i} className={`fs-rise break-words rounded-[var(--fs-radius-card)] p-4 ${message.role === 'user' ? 'ml-auto max-w-[85%] bg-[var(--fs-ink-strong)] text-[var(--fs-canvas)]' : 'border border-[var(--fs-border-subtle)]'}`}>
            <p className={`mb-2 text-base font-semibold ${message.role === 'user' ? 'opacity-70' : 'text-[var(--fs-ink-muted)]'}`}>{message.role === 'user' ? 'Bạn' : 'Trợ lý'}</p>
            <p className="whitespace-pre-wrap text-base leading-relaxed">{message.role === 'assistant' && i === messages.length - 1 ? <TypeReveal text={message.text} /> : message.text}</p>
            {message.response && <ResultCard response={message.response} onDraft={approveDraft} />}
            {message.response?.actions?.map((action) => action.label === 'Mở quét QR'
              ? <button key={action.label} type="button" className={`${button} mt-3`} onClick={() => { onClose(); openQrScanner(returnFocusRef.current); }}>Mở quét QR</button>
              : knownLinks[action.label] ? <Link key={action.label} onClick={onClose} className={`${button} mt-3`} href={knownLinks[action.label]}>{action.label}</Link> : null)}
          </div>)}
        </div>
        {activeIntent === 'RECOVERY' && <RecoveryPlan compact onDraftToCommunity={approveDraft} />}
        {busy && <p role="status" className="fs-rise inline-flex items-center gap-1.5 rounded-full border border-[var(--fs-border-subtle)] px-4 py-3" aria-label="Trợ lý đang trả lời">
          {[0, 1, 2].map((d) => <span key={d} aria-hidden="true" className="h-2 w-2 rounded-full bg-[var(--fs-ink-strong)] animate-[fs-dot_1s_ease-in-out_infinite]" style={{ animationDelay: `${d * 150}ms` }} />)}
          <span className="sr-only">Đang xem câu hỏi của bạn…</span>
        </p>}
        {error && <p role="alert" className="text-base">{error} <Link href="/tu-ve" onClick={onClose} className={`${button} mt-2`}>Mở Tự vệ</Link></p>}
      </div>
      <form onSubmit={(event) => { event.preventDefault(); void send(); }} className="shrink-0 space-y-3 border-t border-[var(--fs-border-subtle)] p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <label className="block text-base font-semibold" htmlFor="assistant-message">{mode === 'CHARITY' ? 'Lời kêu gọi cần kiểm tra' : mode === 'ANALYZE' ? 'Nội dung cần kiểm tra' : mode === 'DRAFT_POST' ? 'Chuyện bạn muốn cảnh báo' : 'Tin nhắn của bạn'}</label>
        <textarea id="assistant-message" value={input} onChange={(event) => setInput(event.target.value)} maxLength={3000} rows={2}
          className="zen-focus min-h-[72px] w-full resize-y rounded-[var(--fs-radius-control)] border border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] p-3 text-base text-[var(--fs-ink-strong)]" placeholder="Không gửi mật khẩu hay mã OTP" />
        <div className="flex flex-wrap gap-2">
          <button type="submit" disabled={busy || !input.trim()} className={button}><Send aria-hidden="true" className="h-5 w-5" />Gửi</button>
          <button type="button" disabled={busy} className={button} onClick={() => { conversation.select(mode ? undefined : 'DRAFT_POST'); setMode(conversation.mode); setActiveIntent(undefined); setError(''); }}>{mode ? 'Hỏi chuyện khác' : 'Soạn cảnh báo'}</button>
        </div>
      </form>
    </div>
  </div>, document.body);
}

/** Hiện câu trả lời dần từng chữ (bỏ qua khi "giảm chuyển động"). */
function TypeReveal({ text }: { text: string }) {
  const [n, setN] = React.useState(0);
  React.useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setN(text.length); return; }
    setN(0);
    const step = Math.max(2, Math.ceil(text.length / 90));
    const id = window.setInterval(() => setN((v) => { const next = v + step; if (next >= text.length) window.clearInterval(id); return Math.min(text.length, next); }), 16);
    return () => window.clearInterval(id);
  }, [text]);
  return <>{text.slice(0, n)}{n < text.length && <span aria-hidden="true" className="fs-caret" />}</>;
}
