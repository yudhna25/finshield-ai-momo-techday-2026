'use client';

import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Code2,
  Loader2,
  Radio,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import type { PolicyEffect, PolicyRuleAST } from '@/shared/types';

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
      <section className="flex flex-col rounded-2xl border border-slate-800/90 bg-[#0F172A]/85 p-4 shadow-xl backdrop-blur">
        <div className="flex items-center gap-2 border-b border-slate-800/80 pb-3">
          <UserCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-white">
            Cổng Duyệt Luật Human-in-the-Loop
          </h2>
        </div>

        <div className="my-auto flex flex-col items-center justify-center py-14 text-center">
          <ShieldCheck className="h-9 w-9 text-slate-700" aria-hidden="true" />
          <p className="mt-3 text-xs font-medium text-slate-300">
            Chưa có bản nháp chính sách nào chờ duyệt
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Bấm &ldquo;Điều tra bằng 3 AI Agents&rdquo; để Policy Drafter Agent đề xuất luật chặn xác định.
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
    <section className="flex flex-col rounded-2xl border border-slate-800/90 bg-[#0F172A]/85 p-4 shadow-xl backdrop-blur">
      <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
        <div className="flex items-center gap-2">
          <UserCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-white">Cổng Duyệt Luật HITL</h2>
        </div>
        <button
          type="button"
          onClick={() => setShowRawJson((v) => !v)}
          className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-[10px] text-slate-300 hover:bg-slate-800"
        >
          <Code2 className="h-3 w-3 text-cyan-400" aria-hidden="true" />
          {showRawJson ? 'Dạng đọc' : 'JSON AST'}
        </button>
      </div>

      {/* Governance Banner */}
      {activePolicy ? (
        <div className="mt-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
            <Radio className="h-4 w-4 animate-pulse" aria-hidden="true" />
            ĐÃ PHÁT TRỰC TUYẾN TỚI CONSUMER SHIELD &amp; API V1
          </div>
          <p className="mt-1 text-[11px] text-emerald-100/90">
            Người ký duyệt: <strong className="font-mono">{activePolicy.approvedByHuman}</strong> ·{' '}
            <span className="font-mono">{formatCountdown(activePolicy.expiresAt)}</span>
          </p>
        </div>
      ) : (
        <div className="mt-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-amber-300">
            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
            CHỜ CON NGƯỜI PHÊ DUYỆT
          </div>
          <p className="mt-1 text-[11px] text-amber-100/90">
            AI không có quyền tự phát hành luật. Luật thử nghiệm sẽ tự hết hạn sau{' '}
            <strong className="font-mono">6 giờ</strong>.
          </p>
        </div>
      )}

      {/* Policy Summary or Raw AST JSON */}
      <div className="mt-3 space-y-3">
        <div>
          <div className="flex items-center justify-between gap-2">
            <code className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] font-bold text-cyan-300">
              {draftPolicy.code}
            </code>
            <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-400">
              <Clock className="h-3 w-3" aria-hidden="true" />
              TTL 6h
            </span>
          </div>
          <h3 className="mt-1.5 text-xs font-semibold text-white">{draftPolicy.name}</h3>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
            {draftPolicy.description}
          </p>
        </div>

        {/* Impact Forecast (Honest Provenance — P2 #7) */}
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-slate-800 bg-[#090D16] p-2.5">
            <div className="text-[10px] text-slate-400">Dự kiến chặn thêm</div>
            <div className="mt-0.5 font-mono text-sm font-bold text-emerald-400">
              {hasEvalImpact ? `+${caughtScams} ca` : 'Chưa đo Eval'}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#090D16] p-2.5">
            <div className="text-[10px] text-slate-400">Chặn nhầm ước tính</div>
            <div className="mt-0.5 font-mono text-sm font-bold text-cyan-300">
              {hasEvalImpact ? `${falsePositives}%` : 'Chưa đo Eval'}
            </div>
          </div>
        </div>

        {showRawJson ? (
          <pre className="max-h-56 overflow-auto rounded-xl border border-slate-800 bg-[#090D16] p-3 font-mono text-[10px] leading-relaxed text-cyan-200">
            {JSON.stringify(activePolicy ?? draftPolicy, null, 2)}
          </pre>
        ) : (
          <div className="space-y-2 rounded-xl border border-slate-800 bg-[#090D16] p-3 text-[11px]">
            <div className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
              Điều kiện khớp (Deterministic AST)
            </div>

            {draftPolicy.conditions.domainPatterns && (
              <div>
                <span className="text-slate-400">Domain: </span>
                <span className="font-mono text-amber-300">
                  {draftPolicy.conditions.domainPatterns.join(', ')}
                </span>
              </div>
            )}

            {draftPolicy.conditions.accountHashes && (
              <div>
                <span className="text-slate-400">Account Hash: </span>
                <span className="font-mono text-rose-300">
                  {draftPolicy.conditions.accountHashes.map((h) => `${h.slice(0, 12)}…`).join(', ')}
                </span>
              </div>
            )}

            {draftPolicy.conditions.keywords && (
              <div>
                <span className="text-slate-400">Từ khóa: </span>
                <span className="font-mono text-cyan-200">
                  {draftPolicy.conditions.keywords.join(', ')}
                </span>
              </div>
            )}

            {draftPolicy.conditions.typologies && (
              <div>
                <span className="text-slate-400">Thủ đoạn: </span>
                <span className="font-mono text-slate-200">
                  {draftPolicy.conditions.typologies.join(', ')}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Analyst Override Controls */}
        {!activePolicy && (
          <div className="space-y-2.5 rounded-xl border border-slate-800/80 bg-[#090D16]/70 p-3">
            <div>
              <label
                htmlFor="ops-policy-effect"
                className="block text-[11px] font-medium text-slate-300"
              >
                Hành động áp dụng (Chuyên viên có thể chỉnh)
              </label>
              <select
                id="ops-policy-effect"
                value={effect}
                onChange={(e) => setEffect(e.target.value as PolicyEffect)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#0F172A] px-2.5 py-1.5 font-mono text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
              >
                <option value="BLOCK">BLOCK — Chặn ngay</option>
                <option value="REQUIRE_GUARDIAN">REQUIRE_GUARDIAN — Bắt buộc Người thân duyệt</option>
                <option value="COOLING_OFF">COOLING_OFF — Phanh nhận thức 15s</option>
                <option value="WARN">WARN — Cảnh báo nổi bật</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="ops-policy-min-vnd"
                className="block text-[11px] font-medium text-slate-300"
              >
                Ngưỡng tiền tối thiểu VNĐ (để trống = áp dụng mọi giao dịch)
              </label>
              <input
                id="ops-policy-min-vnd"
                type="text"
                inputMode="numeric"
                value={minAmountInput}
                onChange={(e) => setMinAmountInput(e.target.value)}
                placeholder="VD: 2000000"
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#0F172A] px-2.5 py-1.5 font-mono text-xs text-slate-100 placeholder:text-slate-600 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
            {error}
          </div>
        )}

        {!activePolicy ? (
          <button
            type="button"
            disabled={submitting}
            onClick={handleApprove}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-emerald-950/50 transition hover:bg-emerald-500 disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            )}
            ✓ Duyệt &amp; Phát Luật Trực tuyến
          </button>
        ) : (
          <div className="rounded-xl border border-emerald-500/20 bg-[#090D16] px-3 py-2 text-center font-mono text-[11px] text-emerald-300">
            Đã ghi dấu vết `approved_by_human` vào audit_logs
          </div>
        )}
      </div>
    </section>
  );
}
