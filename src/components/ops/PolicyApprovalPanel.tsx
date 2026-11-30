'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Code2,
  Loader2,
  Radio,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import type { PolicyEffect, PolicyRuleAST } from '@/shared/types';
import { JsonHighlight } from '@/components/shared/ZenPrimitives';

interface PolicyApprovalPanelProps {
  draftPolicy: PolicyRuleAST | null;
  analystName: string | null;
  onRequireAnalyst: () => void;
  onPolicyApproved: (policy: PolicyRuleAST, containedAlertIds?: string[]) => void;
}

function formatCountdown(expiresAt?: string | null): string {
  if (!expiresAt) return 'Không hết hạn (Luật nền)';
  const remainMs = new Date(expiresAt).getTime() - Date.now();
  if (remainMs <= 0) return 'Đã hết hạn';
  const hrs = Math.floor(remainMs / 3_600_000);
  const mins = Math.floor((remainMs % 3_600_000) / 60_000);
  return `Còn ${hrs}g ${mins}p (TTL 6h)`;
}

/**
 * ZEN Kaiz `AIInsightCard` Human-in-the-Loop Governance Gatekeeper:
 * - Unmistakable visual shift from dashed DRAFT_BY_AI -> solid ACTIVE LIVE
 * - Contextual closed-loop verification links directly to `/kiem-tra` and `/developers` after approval.
 */
export function PolicyApprovalPanel({
  draftPolicy,
  analystName,
  onRequireAnalyst,
  onPolicyApproved,
}: PolicyApprovalPanelProps) {
  const [showRawJson, setShowRawJson] = useState(false);
  const [effect, setEffect] = useState<PolicyEffect>(draftPolicy?.effect ?? 'BLOCK');
  const [minAmountInput, setMinAmountInput] = useState<string>(
    draftPolicy?.conditions.minAmountVnd ? String(draftPolicy.conditions.minAmountVnd) : '',
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [approvedPolicy, setApprovedPolicy] = useState<PolicyRuleAST | null>(null);

  useEffect(() => {
    setEffect(draftPolicy?.effect ?? 'BLOCK');
    setMinAmountInput(
      draftPolicy?.conditions.minAmountVnd ? String(draftPolicy.conditions.minAmountVnd) : '',
    );
    setApprovedPolicy(draftPolicy?.status === 'ACTIVE' ? draftPolicy : null);
    setError(null);
  }, [draftPolicy?.id, draftPolicy?.status, draftPolicy?.effect, draftPolicy?.conditions.minAmountVnd]);

  if (!draftPolicy) {
    return (
      <section className="zen-card flex flex-col p-4">
        <div className="flex items-center gap-2 border-b border-[var(--fs-border-pale)] pb-3.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--fs-safe-soft)] text-[var(--fs-safe)]">
            <UserCheck className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-[13.5px] font-semibold tracking-[-0.015em] text-[var(--fs-ink-strong)]">
              Cổng Duyệt Luật HITL
            </h2>
            <p className="text-[0.8125rem] text-[var(--fs-ink-muted)]">Con người giữ quyền ký duyệt cuối</p>
          </div>
        </div>

        <div className="my-auto flex flex-col items-center justify-center py-14 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--fs-surface-subtle)] text-[var(--fs-ink-muted)]">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="mt-3 text-[13px] font-semibold text-[var(--fs-ink-strong)]">
            Chưa có bản nháp chính sách nào chờ duyệt
          </p>
          <p className="mt-1 max-w-[230px] text-[0.8125rem] leading-relaxed text-[var(--fs-ink-muted)]">
            Chạy &ldquo;Điều tra bằng 3 AI Agents&rdquo; để Policy Drafter soạn luật phòng vệ xác định.
          </p>
        </div>
      </section>
    );
  }

  const activePolicy = approvedPolicy ?? (draftPolicy.status === 'ACTIVE' ? draftPolicy : null);
  const hasEvalImpact = Boolean(draftPolicy.estimatedImpact);
  const caughtScams = draftPolicy.estimatedImpact?.caughtScams;
  const falsePositives = draftPolicy.estimatedImpact?.falsePositives;

  const handleApprove = async () => {
    const signer = analystName?.trim();
    if (!signer) {
      setError('Phiên chuyên viên chưa được xác thực. Vui lòng đăng nhập chế độ Chuyên viên.');
      onRequireAnalyst();
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const parsedMin = minAmountInput.trim()
        ? Number.parseInt(minAmountInput.replace(/\D/g, ''), 10)
        : undefined;

      const res = await fetch('/api/ops/policies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          policyId: draftPolicy.id,
          action: 'APPROVE',
          analystName: signer,
          overrideEffect: effect,
          ...(parsedMin !== undefined && Number.isFinite(parsedMin)
            ? { overrideMinAmountVnd: parsedMin }
            : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.message || 'Không thể phê duyệt luật.');
        return;
      }

      if (data.policy) {
        setApprovedPolicy(data.policy);
        onPolicyApproved(
          data.policy,
          Array.isArray(data.containedAlertIds) ? data.containedAlertIds : [],
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi kết nối khi duyệt luật.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      className={`zen-card flex flex-col p-4 transition-colors ${
        activePolicy
          ? 'border-[var(--fs-safe-border)]'
          : 'border-dashed border-[var(--fs-warn-border)]'
      }`}
    >
      <div className="flex items-center justify-between gap-2 border-b border-[var(--fs-border-pale)] pb-3">
        <div className="flex items-center gap-2">
          <span
            className={`flex h-7 w-7 items-center justify-center rounded-lg ${
              activePolicy
                ? 'bg-[var(--fs-safe-soft)] text-[var(--fs-safe)]'
                : 'bg-[var(--fs-brand-soft)] text-[var(--fs-brand)]'
            }`}
          >
            {activePolicy ? (
              <UserCheck className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            )}
          </span>
          <h2 className="text-[13.5px] font-semibold tracking-[-0.015em] text-[var(--fs-ink-strong)]">
            Cổng Duyệt Luật HITL
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setShowRawJson((v) => !v)}
          className="pressable zen-focus inline-flex h-7 items-center gap-1 rounded-lg border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] px-2 font-mono text-[0.8125rem] font-medium text-[var(--fs-ink-base)] hover:border-[var(--fs-border-subtle)] hover:text-[var(--fs-ink-strong)]"
        >
          <Code2 className="h-3 w-3 text-[var(--fs-info)]" aria-hidden="true" />
          {showRawJson ? 'Dạng đọc' : 'JSON AST'}
        </button>
      </div>

      {/* Governance Status Banner */}
      {activePolicy ? (
        <div className="animate-zen-pop mt-3 rounded-xl border border-[var(--fs-safe-border)] bg-[var(--fs-safe-soft)] p-3">
          <div className="flex items-center gap-2 text-[0.8125rem] font-semibold text-[var(--fs-safe-ink)]">
            <Radio className="h-3.5 w-3.5 shrink-0 animate-pulse text-[var(--fs-safe)] motion-reduce:animate-none" aria-hidden="true" />
            ĐÃ PHÁT TRỰC TUYẾN TỚI / &amp; API V1
          </div>
          <p className="mt-1 text-[0.8125rem] text-[var(--fs-safe-ink)]/90">
            Ký duyệt: <strong className="font-mono">{activePolicy.approvedByHuman}</strong> ·{' '}
            <span className="font-mono tabular-nums">{formatCountdown(activePolicy.expiresAt)}</span>
          </p>
        </div>
      ) : (
        <div className="mt-3 rounded-xl border border-[var(--fs-warn-border)] bg-[var(--fs-warn-soft)] p-3">
          <div className="flex items-center gap-1.5 text-[0.8125rem] font-semibold uppercase tracking-[0.04em] text-[var(--fs-warn-ink)]">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[var(--fs-warn)]" aria-hidden="true" />
            CHỜ CON NGƯỜI PHÊ DUYỆT
          </div>
          <p className="mt-1 text-[0.8125rem] leading-relaxed text-[var(--fs-warn-ink)]/90">
            AI không có quyền tự phát hành luật. Luật thử nghiệm tự hết hạn sau{' '}
            <strong className="font-mono">6 giờ</strong>.
          </p>
        </div>
      )}

      {/* Policy Summary */}
      <div className="mt-3.5 space-y-3">
        <div>
          <div className="flex items-center justify-between gap-2">
            <code className="rounded-md border border-[var(--fs-info-border)] bg-[var(--fs-info-soft)] px-2 py-0.5 font-mono text-[0.8125rem] font-semibold text-[var(--fs-info-ink)]">
              {draftPolicy.code}
            </code>
            <span className="inline-flex items-center gap-1 font-mono text-[0.8125rem] text-[var(--fs-ink-muted)]">
              <Clock className="h-3 w-3" aria-hidden="true" />
              TTL 6h
            </span>
          </div>
          <h3 className="mt-2 text-[13px] font-semibold leading-snug text-[var(--fs-ink-strong)]">
            {draftPolicy.name}
          </h3>
          <p className="mt-1 text-[0.8125rem] leading-relaxed text-[var(--fs-ink-muted)]">
            {draftPolicy.description}
          </p>
        </div>

        {/* Impact Forecast (Honest Provenance) */}
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] p-2.5">
            <div className="text-[0.8125rem] text-[var(--fs-ink-muted)]">Dự kiến chặn thêm</div>
            <div className="mt-0.5 font-mono text-[13.5px] font-semibold tabular-nums text-[var(--fs-safe)]">
              {hasEvalImpact ? `+${caughtScams} ca` : 'Chưa đo Eval'}
            </div>
          </div>
          <div className="rounded-xl border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] p-2.5">
            <div className="text-[0.8125rem] text-[var(--fs-ink-muted)]">Chặn nhầm ước tính</div>
            <div className="mt-0.5 font-mono text-[13.5px] font-semibold tabular-nums text-[var(--fs-info)]">
              {hasEvalImpact ? `${falsePositives}%` : 'Chưa đo Eval'}
            </div>
          </div>
        </div>

        {/* Deterministic AST Preview */}
        {showRawJson ? (
          <div className="max-h-56 overflow-auto rounded-xl border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] p-3">
            <JsonHighlight code={JSON.stringify(activePolicy ?? draftPolicy, null, 2)} className="text-[0.8125rem]" />
          </div>
        ) : (
          <div className="space-y-2 rounded-xl border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] p-3 text-[0.8125rem]">
            <div className="font-mono text-[0.8125rem] font-semibold uppercase tracking-[0.06em] text-[var(--fs-ink-muted)]">
              Điều kiện khớp (Deterministic AST)
            </div>

            {draftPolicy.conditions.domainPatterns && (
              <div>
                <span className="text-[var(--fs-ink-muted)]">Domain: </span>
                <span className="font-mono text-[var(--fs-warn-ink)]">
                  {draftPolicy.conditions.domainPatterns.join(', ')}
                </span>
              </div>
            )}

            {draftPolicy.conditions.accountHashes && (
              <div>
                <span className="text-[var(--fs-ink-muted)]">Account Hash: </span>
                <span className="font-mono text-[var(--fs-danger-ink)]">
                  {draftPolicy.conditions.accountHashes.map((h) => `${h.slice(0, 12)}…`).join(', ')}
                </span>
              </div>
            )}

            {draftPolicy.conditions.keywords && (
              <div>
                <span className="text-[var(--fs-ink-muted)]">Từ khoá: </span>
                <span className="font-mono text-[var(--fs-info-ink)]">
                  {draftPolicy.conditions.keywords.join(', ')}
                </span>
              </div>
            )}

            {draftPolicy.conditions.typologies && (
              <div>
                <span className="text-[var(--fs-ink-muted)]">Thủ đoạn: </span>
                <span className="font-mono text-[var(--fs-ink-strong)]">
                  {draftPolicy.conditions.typologies.join(', ')}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Analyst Override Controls */}
        {!activePolicy && (
          <div className="space-y-2.5 rounded-xl border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] p-3">
            <div>
              <label
                htmlFor="ops-policy-effect"
                className="block text-[0.8125rem] font-medium text-[var(--fs-ink-muted)]"
              >
                Hành động áp dụng (Chuyên viên có thể điều chỉnh)
              </label>
              <select
                id="ops-policy-effect"
                value={effect}
                onChange={(e) => setEffect(e.target.value as PolicyEffect)}
                className="mt-1 min-h-[48px] w-full rounded-lg border border-[var(--fs-border-subtle)] bg-[var(--fs-surface)] px-2.5 font-mono text-xs text-[var(--fs-ink-strong)] outline-none focus:border-[var(--fs-border-active)]"
              >
                <option value="BLOCK">BLOCK: Chặn ngay</option>
                <option value="REQUIRE_GUARDIAN">REQUIRE_GUARDIAN: Bắt buộc Người thân duyệt</option>
                <option value="COOLING_OFF">COOLING_OFF: Phanh nhận thức 15s</option>
                <option value="WARN">WARN: Cảnh báo nổi bật</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="ops-policy-min-vnd"
                className="block text-[0.8125rem] font-medium text-[var(--fs-ink-muted)]"
              >
                Ngưỡng tiền tối thiểu VNĐ (để trống = áp dụng mọi GD)
              </label>
              <input
                id="ops-policy-min-vnd"
                type="text"
                inputMode="numeric"
                value={minAmountInput}
                onChange={(e) => setMinAmountInput(e.target.value)}
                placeholder="VD: 2000000"
                className="mt-1 h-9 w-full rounded-lg border border-[var(--fs-border-subtle)] bg-[var(--fs-surface)] px-2.5 font-mono text-xs tabular-nums text-[var(--fs-ink-strong)] placeholder:text-[var(--fs-ink-subtle)] outline-none focus:border-[var(--fs-border-active)]"
              />
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-[var(--fs-danger-border)] bg-[var(--fs-danger-soft)] px-3 py-2 text-xs text-[var(--fs-danger-ink)]">
            {error}
          </div>
        )}

        {!activePolicy ? (
          <button
            type="button"
            disabled={submitting}
            onClick={handleApprove}
            className="pressable zen-focus inline-flex h-10 w-full items-center justify-center gap-2 rounded-[var(--fs-radius-control)] bg-[var(--fs-safe)] px-4 text-xs font-semibold text-[var(--fs-on-safe)] shadow-[var(--fs-shadow-1)] hover:bg-[var(--fs-safe-hover)] disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            )}
            Duyệt &amp; Phát Luật Trực tuyến
          </button>
        ) : (
          <div className="space-y-2">
            <div className="rounded-xl border border-[var(--fs-safe-border)] bg-[var(--fs-surface-subtle)] px-3 py-2 text-center font-mono text-[0.8125rem] text-[var(--fs-safe-ink)]">
              Đã ghi dấu vết approved_by_human vào audit_logs
            </div>
            {/* Contextual Closed-Loop Bridges */}
            <div className="grid grid-cols-1 gap-1.5">
              <Link
                href="/kiem-tra"
                className="pressable zen-focus inline-flex h-8 items-center justify-between rounded-[var(--fs-radius-control)] border border-[var(--fs-border-subtle)] bg-[var(--fs-surface)] px-3 text-[0.8125rem] font-semibold text-[var(--fs-ink-strong)] hover:border-[var(--fs-border-strong)]"
              >
                <span>Kiểm chứng luật tại Consumer (/kiem-tra)</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[var(--fs-brand)]" aria-hidden="true" />
              </Link>
              <Link
                href="/developers"
                className="pressable zen-focus inline-flex h-8 items-center justify-between rounded-[var(--fs-radius-control)] border border-[var(--fs-border-subtle)] bg-[var(--fs-surface)] px-3 text-[0.8125rem] font-semibold text-[var(--fs-ink-strong)] hover:border-[var(--fs-border-strong)]"
              >
                <span>Test luật qua Public API v1</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[var(--fs-safe)]" aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
