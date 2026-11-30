'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Check,
  ExternalLink,
  PhoneCall,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { getContacts, type OfficialContact } from '@/lib/official-data';
import {
  RECOVERY_COMPOSER_PREFILL_KEY,
  buildCommunityWarningDraft,
  buildRecoveryPlan,
  formatContactSourceLine,
  getReportPoliceExtras,
  readRecoveryChecklist,
  toTelHref,
  writeRecoveryChecklist,
  type RecoveryAnswers,
  type RecoveryChannelKind,
  type RecoveryElapsed,
  type RecoveryExposure,
  type RecoveryStepId,
} from '@/lib/assistant/recovery';

export interface RecoveryPlanProps {
  initialAnswers?: Partial<RecoveryAnswers>;
  compact?: boolean;
  onDraftToCommunity?: (draft: { title: string; body: string }) => void;
}

const DEFAULT_ANSWERS: RecoveryAnswers = {
  channel: { kind: 'BANK' },
  elapsed: 'UNDER_30_MIN',
  exposed: [],
};

const ELAPSED_OPTIONS: ReadonlyArray<{ value: RecoveryElapsed; label: string }> = [
  { value: 'UNDER_30_MIN', label: 'Dưới 30 phút' },
  { value: 'UNDER_24_H', label: 'Từ 30 phút đến 24 giờ' },
  { value: 'OVER_24_H', label: 'Trên 24 giờ' },
];

const EXPOSURE_OPTIONS: ReadonlyArray<{ value: RecoveryExposure; label: string }> = [
  { value: 'PASSWORD', label: 'Mật khẩu' },
  { value: 'OTP', label: 'Mã OTP' },
  { value: 'ID_PHOTO', label: 'Ảnh căn cước' },
  { value: 'STRANGE_APP', label: 'Cài ứng dụng lạ' },
];

function OfficialContactCard({ contact }: { contact: OfficialContact }) {
  return (
    <div className="mt-3 rounded-[var(--fs-radius-card-sm)] border border-[var(--fs-border-subtle)] bg-[var(--fs-surface-subtle)] p-4">
      <p className="text-base font-semibold leading-snug text-[var(--fs-ink-strong)]">{contact.name}</p>
      {contact.note && (
        <p className="mt-1 text-base leading-relaxed text-[var(--fs-ink-muted)]">{contact.note}</p>
      )}
      <div className="mt-3 flex flex-wrap gap-2.5">
        {contact.phone && (
          <a
            href={toTelHref(contact.phone)}
            className="pressable zen-focus inline-flex min-h-[48px] items-center gap-2 rounded-[var(--fs-radius-control)] border border-[var(--fs-border-strong)] bg-[var(--fs-surface)] px-4 py-2 text-base font-bold text-[var(--fs-ink-strong)] hover:bg-[var(--fs-neutral-soft)]"
          >
            <PhoneCall className="h-4 w-4 shrink-0 text-[var(--fs-brand-ink)]" aria-hidden="true" />
            <span>Gọi</span>
            <span className="font-mono tabular-nums">{contact.phone}</span>
          </a>
        )}
        {contact.url && (
          <a
            href={contact.url}
            target="_blank"
            rel="noopener noreferrer"
            className="pressable zen-focus inline-flex min-h-[48px] items-center gap-2 rounded-[var(--fs-radius-control)] border border-[var(--fs-border-strong)] bg-[var(--fs-surface)] px-4 py-2 text-base font-semibold text-[var(--fs-ink-strong)] hover:bg-[var(--fs-neutral-soft)]"
          >
            <ExternalLink className="h-4 w-4 shrink-0 text-[var(--fs-uv)]" aria-hidden="true" />
            <span>Trang chính thức</span>
          </a>
        )}
      </div>
      <div className="mt-2">
        <a
          href={contact.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="zen-focus inline-flex min-h-[48px] items-center text-base leading-snug text-[var(--fs-ink-muted)] underline underline-offset-4 hover:text-[var(--fs-ink-strong)]"
        >
          {formatContactSourceLine(contact)}
        </a>
      </div>
    </div>
  );
}

/**
 * Thẻ kế hoạch xử lý "Lỡ bị lừa?" dùng chung cho `/tu-ve` và trợ lý AI:
 * - 3 câu hỏi chọn bằng nút chạm lớn (≥ 48px), chữ ≥ 16px, lời thường.
 * - Danh sách việc có ô đánh dấu lưu trên máy (localStorage trong try/catch).
 * - Số điện thoại & cổng trình báo chỉ lấy từ `official-contacts.json` kèm ngày tra và link nguồn.
 */
export function RecoveryPlan({ initialAnswers, compact = false, onDraftToCommunity }: RecoveryPlanProps) {
  const router = useRouter();
  const hasExplicitInitial = Boolean(initialAnswers);

  const [answers, setAnswers] = useState<RecoveryAnswers>(() => ({
    channel: initialAnswers?.channel ?? DEFAULT_ANSWERS.channel,
    elapsed: initialAnswers?.elapsed ?? DEFAULT_ANSWERS.elapsed,
    exposed: initialAnswers?.exposed ?? DEFAULT_ANSWERS.exposed,
  }));
  const [checkedIds, setCheckedIds] = useState<RecoveryStepId[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const banks = useMemo(() => getContacts('BANK'), []);
  const wallets = useMemo(() => getContacts('WALLET'), []);
  const policeExtras = useMemo(() => getReportPoliceExtras(), []);

  useEffect(() => {
    try {
      const saved = readRecoveryChecklist();
      if (saved) {
        if (!hasExplicitInitial) {
          setAnswers(saved.answers);
        }
        setCheckedIds(saved.checkedIds);
      }
    } catch {
      // Bỏ qua nếu trình duyệt chặn bộ nhớ cục bộ.
    } finally {
      setHydrated(true);
    }
  }, [hasExplicitInitial]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      writeRecoveryChecklist({ answers, checkedIds });
    } catch {
      // Giữ giao diện chạy bình thường khi lưu thất bại.
    }
  }, [answers, checkedIds, hydrated]);

  const steps = useMemo(() => buildRecoveryPlan(answers), [answers]);
  const checkedSet = useMemo(() => new Set(checkedIds), [checkedIds]);
  const completedCount = useMemo(
    () => steps.filter((step) => checkedSet.has(step.id)).length,
    [steps, checkedSet],
  );

  const channelContacts = answers.channel.kind === 'BANK' ? banks : wallets;

  const setChannelKind = useCallback((kind: RecoveryChannelKind) => {
    setAnswers((prev) => ({
      ...prev,
      channel: {
        kind,
        contactId: prev.channel.kind === kind ? prev.channel.contactId : undefined,
      },
    }));
  }, []);

  const setChannelContact = useCallback((contactId?: string) => {
    setAnswers((prev) => ({
      ...prev,
      channel: { ...prev.channel, contactId },
    }));
  }, []);

  const setElapsed = useCallback((elapsed: RecoveryElapsed) => {
    setAnswers((prev) => ({ ...prev, elapsed }));
  }, []);

  const toggleExposed = useCallback((item: RecoveryExposure) => {
    setAnswers((prev) => {
      const exists = prev.exposed.includes(item);
      return {
        ...prev,
        exposed: exists ? prev.exposed.filter((entry) => entry !== item) : [...prev.exposed, item],
      };
    });
  }, []);

  const clearExposed = useCallback(() => {
    setAnswers((prev) => ({ ...prev, exposed: [] }));
  }, []);

  const toggleStep = useCallback((id: RecoveryStepId) => {
    setCheckedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  }, []);

  const resetChecked = useCallback(() => {
    setCheckedIds([]);
  }, []);

  const handlePublishWarning = useCallback(() => {
    const draft = buildCommunityWarningDraft(answers);
    try {
      window.sessionStorage.setItem(RECOVERY_COMPOSER_PREFILL_KEY, JSON.stringify(draft));
    } catch {
      // Vẫn chuyển trang ngay cả khi sessionStorage bị chặn.
    }
    if (onDraftToCommunity) {
      onDraftToCommunity(draft);
      return;
    }
    router.push('/?soan-canh-bao=1');
  }, [answers, onDraftToCommunity, router]);

  return (
    <section
      aria-labelledby="recovery-plan-heading"
      className={`zen-card ${compact ? 'p-4' : 'p-5 sm:p-6'}`}
    >
      <div className="flex items-start gap-3">
        <ShieldAlert className="mt-1 h-5 w-5 shrink-0 text-[var(--fs-danger)]" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <h2 id="recovery-plan-heading" className="fs-heading text-[1.375rem] text-[var(--fs-ink-strong)]">
            Lỡ bị lừa hoặc lỡ chuyển tiền?
          </h2>
          <p className="mt-1.5 text-base leading-relaxed text-[var(--fs-ink-muted)]">
            Trả lời 3 câu hỏi ngắn bên dưới để xem thứ tự việc cần làm ngay cùng số tổng đài và cổng trình báo chính
            thức.
          </p>
        </div>
      </div>

      {/* 3 câu hỏi dạng nút chọn lớn (vùng chạm >= 48px) */}
      <div className="mt-5 space-y-5">
        <fieldset className="space-y-3">
          <legend className="text-base font-semibold text-[var(--fs-ink-strong)]">
            1. Bạn chuyển tiền qua đâu?
          </legend>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { kind: 'BANK', label: 'Ngân hàng' },
                { kind: 'WALLET', label: 'Ví điện tử' },
              ] as const
            ).map((opt) => {
              const selected = answers.channel.kind === opt.kind;
              return (
                <button
                  key={opt.kind}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setChannelKind(opt.kind)}
                  className={`pressable zen-focus min-h-[48px] rounded-full border px-4 py-2 text-base font-semibold ${
                    selected
                      ? 'border-[var(--fs-neutral-solid)] bg-[var(--fs-neutral-solid)] text-[var(--fs-on-neutral)]'
                      : 'border-[var(--fs-border-subtle)] bg-[var(--fs-surface)] text-[var(--fs-ink-strong)] hover:border-[var(--fs-border-strong)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Chọn ngân hàng hoặc ví điện tử cụ thể">
            <button
              type="button"
              aria-pressed={!answers.channel.contactId}
              onClick={() => setChannelContact(undefined)}
              className={`pressable zen-focus min-h-[48px] rounded-full border px-4 py-2 text-base font-medium ${
                !answers.channel.contactId
                  ? 'border-[var(--fs-neutral-solid)] bg-[var(--fs-neutral-solid)] text-[var(--fs-on-neutral)]'
                  : 'border-[var(--fs-border-subtle)] bg-[var(--fs-surface)] text-[var(--fs-ink-base)] hover:border-[var(--fs-border-strong)]'
              }`}
            >
              {answers.channel.kind === 'BANK' ? 'Ngân hàng khác' : 'Ví khác'}
            </button>
            {channelContacts.map((contact) => {
              const selected = answers.channel.contactId === contact.id;
              return (
                <button
                  key={contact.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setChannelContact(contact.id)}
                  className={`pressable zen-focus min-h-[48px] rounded-full border px-4 py-2 text-base font-medium ${
                    selected
                      ? 'border-[var(--fs-neutral-solid)] bg-[var(--fs-neutral-solid)] text-[var(--fs-on-neutral)]'
                      : 'border-[var(--fs-border-subtle)] bg-[var(--fs-surface)] text-[var(--fs-ink-base)] hover:border-[var(--fs-border-strong)]'
                  }`}
                >
                  {contact.name}
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="text-base font-semibold text-[var(--fs-ink-strong)]">
            2. Việc chuyển tiền xảy ra bao lâu rồi?
          </legend>
          <div className="flex flex-wrap gap-2">
            {ELAPSED_OPTIONS.map((opt) => {
              const selected = answers.elapsed === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setElapsed(opt.value)}
                  className={`pressable zen-focus min-h-[48px] rounded-full border px-4 py-2 text-base font-medium ${
                    selected
                      ? 'border-[var(--fs-neutral-solid)] bg-[var(--fs-neutral-solid)] text-[var(--fs-on-neutral)]'
                      : 'border-[var(--fs-border-subtle)] bg-[var(--fs-surface)] text-[var(--fs-ink-base)] hover:border-[var(--fs-border-strong)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="text-base font-semibold text-[var(--fs-ink-strong)]">
            3. Bạn có lỡ lộ thêm thông tin nào không? (chọn nhiều nếu có)
          </legend>
          <div className="flex flex-wrap gap-2">
            {EXPOSURE_OPTIONS.map((opt) => {
              const selected = answers.exposed.includes(opt.value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleExposed(opt.value)}
                  className={`pressable zen-focus min-h-[48px] rounded-full border px-4 py-2 text-base font-medium ${
                    selected
                      ? 'border-[var(--fs-neutral-solid)] bg-[var(--fs-neutral-solid)] text-[var(--fs-on-neutral)]'
                      : 'border-[var(--fs-border-subtle)] bg-[var(--fs-surface)] text-[var(--fs-ink-base)] hover:border-[var(--fs-border-strong)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
            <button
              type="button"
              aria-pressed={answers.exposed.length === 0}
              onClick={clearExposed}
              className={`pressable zen-focus min-h-[48px] rounded-full border px-4 py-2 text-base font-medium ${
                answers.exposed.length === 0
                  ? 'border-[var(--fs-neutral-solid)] bg-[var(--fs-neutral-solid)] text-[var(--fs-on-neutral)]'
                  : 'border-[var(--fs-border-subtle)] bg-[var(--fs-surface)] text-[var(--fs-ink-base)] hover:border-[var(--fs-border-strong)]'
              }`}
            >
              Chưa lộ thêm gì
            </button>
          </div>
        </fieldset>
      </div>

      {/* Danh sách việc cần làm */}
      <div className="mt-6 border-t border-[var(--fs-border-pale)] pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="fs-heading text-[1.25rem] text-[var(--fs-ink-strong)]">Việc cần làm ngay</h3>
          <div className="flex items-center gap-3">
            <span className="text-base font-semibold text-[var(--fs-ink-muted)]">
              <span className="font-mono tabular-nums">{completedCount}/{steps.length}</span> đã xong
            </span>
            {completedCount > 0 && (
              <button
                type="button"
                onClick={resetChecked}
                className="zen-focus inline-flex min-h-[48px] items-center gap-1.5 text-base font-semibold text-[var(--fs-ink-muted)] underline underline-offset-4 hover:text-[var(--fs-ink-strong)]"
              >
                <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Bỏ đánh dấu</span>
              </button>
            )}
          </div>
        </div>

        <ol className="mt-4 space-y-3">
          {steps.map((step, index) => {
            const isChecked = checkedSet.has(step.id);
            const stepNumber = String(index + 1).padStart(2, '0');
            const isUrgentCall = index === 0 && step.id === 'CALL_BANK';
            const isSecondScamWarn = step.id === 'BEWARE_RECOVERY_SCAM';

            return (
              <li
                key={step.id}
                className={`rounded-[var(--fs-radius-card-sm)] border p-4 transition-colors ${
                  isChecked
                    ? 'border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)]'
                    : 'border-[var(--fs-border-subtle)] bg-[var(--fs-surface)]'
                }`}
              >
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={isChecked}
                  onClick={() => toggleStep(step.id)}
                  className="zen-focus flex min-h-[48px] w-full items-start gap-3 text-left"
                >
                  <span
                    className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] border transition-colors ${
                      isChecked
                        ? 'border-[var(--fs-safe)] bg-[var(--fs-safe)] text-[var(--fs-on-safe)]'
                        : 'border-[var(--fs-border-strong)] bg-[var(--fs-surface)] text-transparent'
                    }`}
                    aria-hidden="true"
                  >
                    <Check className="h-4 w-4" strokeWidth={3} />
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-base font-semibold tabular-nums text-[var(--fs-ink-muted)]">
                        {stepNumber}
                      </span>
                      {isUrgentCall && (
                        <span className="rounded-full bg-[var(--fs-danger-soft)] px-3 py-0.5 text-base font-bold text-[var(--fs-danger-ink)]">
                          Làm ngay
                        </span>
                      )}
                      {isSecondScamWarn && (
                        <span className="rounded-full bg-[var(--fs-warn-soft)] px-3 py-0.5 text-base font-bold text-[var(--fs-warn-ink)]">
                          Cảnh giác lần hai
                        </span>
                      )}
                    </span>
                    <span
                      className={`mt-1 block text-base font-bold leading-snug ${
                        isChecked ? 'text-[var(--fs-ink-muted)] line-through' : 'text-[var(--fs-ink-strong)]'
                      }`}
                    >
                      {step.title}
                    </span>
                  </span>
                </button>

                <p className="mt-2 text-base leading-relaxed text-[var(--fs-ink-base)] sm:pl-10">{step.detail}</p>

                {step.contact && (
                  <div className="sm:pl-10">
                    <OfficialContactCard contact={step.contact} />
                  </div>
                )}

                {step.id === 'REPORT_POLICE' && policeExtras.length > 0 && (
                  <details className="mt-3 sm:pl-10">
                    <summary className="zen-focus inline-flex min-h-[48px] cursor-pointer items-center text-base font-semibold text-[var(--fs-uv-ink)] underline underline-offset-4 hover:text-[var(--fs-ink-strong)]">
                      Xem thêm số khẩn cấp và cổng báo tin chính thức
                    </summary>
                    <div className="space-y-2">
                      {policeExtras.map((extra) => (
                        <OfficialContactCard key={extra.id} contact={extra} />
                      ))}
                    </div>
                  </details>
                )}

                {step.id === 'WARN_COMMUNITY' && (
                  <div className="mt-4 sm:pl-10">
                    <button
                      type="button"
                      onClick={handlePublishWarning}
                      className="pressable zen-focus inline-flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-[var(--fs-radius-control)] bg-[var(--fs-brand)] px-5 py-3 text-base font-bold text-[var(--fs-on-brand)] hover:bg-[var(--fs-brand-hover)]"
                    >
                      <span className="h-2.5 w-2.5 shrink-0 rounded-[2px] bg-[var(--fs-on-brand)]" aria-hidden="true" />
                      <span>Đăng cảnh báo cho cộng đồng</span>
                      <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
