'use client';

import React from 'react';
import {
  Bot,
  CheckCircle2,
  Info,
  Lock,
  QrCode,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
  Users,
} from 'lucide-react';
import { RISK_LEVEL_LABELS_VI, SCAM_TYPOLOGY_LABELS_VI } from '@/shared/constants';
import type { ForensicsSignal, RiskLevel, RiskVerdict, ScanChannel } from '@/shared/types';
import type { PublicPolicySummary } from '@/app/api/shield/_lib/policies';
import { RiskRadialGauge } from '@/components/shared/ZenPrimitives';
import { describeMatchedPolicies } from './policy-names';
import { ScamKillChainBar } from './ScamKillChainBar';
import {
  POLICY_FAST_BLOCK_LABEL,
  RECEIPT_CHECK_PRIMARY_ACTION_VI,
  extractCommunityClusterCount,
  formatAiCostVnd,
  getCommunityClusterSignal,
  getNonVisionSignals,
  getVisionAiSignals,
  isPolicyFastBlocked,
  isReceiptCheckVerdict,
} from './verdict-display';

const LEVEL_TOKENS: Record<
  RiskLevel,
  { border: string; headerBg: string; badge: string; actionInk: string }
> = {
  SAFE: {
    border: 'border-[var(--fs-safe-border)]',
    headerBg: 'bg-[var(--fs-safe-soft)]',
    badge: 'bg-[var(--fs-safe)] text-[var(--fs-on-safe)]',
    actionInk: 'text-[var(--fs-safe-ink)]',
  },
  CAUTION: {
    border: 'border-[var(--fs-warn-border)]',
    headerBg: 'bg-[var(--fs-warn-soft)]',
    badge: 'bg-[var(--fs-warn-solid)] text-[#111111]',
    actionInk: 'text-[var(--fs-warn-ink)]',
  },
  HIGH: {
    border: 'border-[var(--fs-danger-border)]',
    headerBg: 'bg-[var(--fs-danger-soft)]',
    badge: 'bg-[var(--fs-danger)] text-[var(--fs-on-danger)]',
    actionInk: 'text-[var(--fs-danger-ink)]',
  },
  CRITICAL: {
    border: 'border-[var(--fs-danger-border)]',
    headerBg: 'bg-[var(--fs-danger-soft)]',
    badge: 'bg-[var(--fs-danger)] text-[var(--fs-on-danger)]',
    actionInk: 'text-[var(--fs-danger-ink)]',
  },
};

const ACTION_LABEL_VI: Record<RiskVerdict['recommendedAction'], string> = {
  PROCEED: 'Có thể tiếp tục, vẫn luôn đối chiếu kỹ tên người nhận',
  COOLING_OFF_15S: 'Dừng lại 15 giây và tự kiểm chứng trước khi chuyển',
  REQUIRE_GUARDIAN_COSIGN: 'Gọi hỏi ý kiến người thân trước khi chuyển tiền',
  BLOCK_RECOMMENDED: 'Tuyệt đối KHÔNG chuyển tiền',
};

const LAYER_LABELS: Record<ForensicsSignal['layer'], string> = {
  DETERMINISTIC: 'Lọc nhanh L1',
  THREAT_KB: 'Kho thủ đoạn',
  VISION_AI: 'Vision AI',
  POLICY_ENGINE: 'Luật Ops',
};

function formatVnd(amount: number) {
  return `${amount.toLocaleString('vi-VN')}đ`;
}

function SignalItem({ signal }: { signal: ForensicsSignal }) {
  const safe = signal.severity === 'SAFE';
  const warn = signal.severity === 'CAUTION';

  return (
    <li className="flex items-start gap-3 rounded-2xl border border-[var(--fs-border-pale)] bg-[var(--fs-surface)] p-3.5 transition-colors hover:border-[var(--fs-border-subtle)]">
      <span
        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${
          safe
            ? 'bg-[var(--fs-safe-soft)] text-[var(--fs-safe)]'
            : warn
              ? 'bg-[var(--fs-warn-soft)] text-[var(--fs-warn)]'
              : 'bg-[var(--fs-danger-soft)] text-[var(--fs-danger)]'
        }`}
        aria-hidden="true"
      >
        {safe ? <CheckCircle2 className="h-4 w-4" /> : <TriangleAlert className="h-4 w-4" />}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[13.5px] font-semibold leading-snug text-[var(--fs-ink-strong)]">
            {signal.title}
          </p>
          <div className="flex items-center gap-1.5 font-mono text-[10px]">
            <span className="rounded-full bg-[var(--fs-surface-subtle)] px-2 py-0.5 text-[var(--fs-ink-muted)]">
              {LAYER_LABELS[signal.layer]}
            </span>
            {typeof signal.latencyMs === 'number' && signal.latencyMs > 0 && (
              <span className="tabular-nums text-[var(--fs-ink-subtle)]">{signal.latencyMs}ms</span>
            )}
          </div>
        </div>
        <p className="mt-1 break-words text-[13px] leading-relaxed text-[var(--fs-ink-muted)]">
          {signal.evidence}
        </p>
      </div>
    </li>
  );
}

interface VerdictHeroCardProps {
  verdict: RiskVerdict;
  channel?: ScanChannel;
  onContinue?: () => void;
  policyRules?: Pick<PublicPolicySummary, 'id' | 'name'>[];
  children?: React.ReactNode;
}

/**
 * Verdict-First + ZEN Kaiz `AIInsightCard` Anatomy:
 * - Animated RiskRadialGauge (0..100)
 * - Recessed "Vì sao FinShield đánh giá như vậy?" reasoning panel
 * - Matched Realtime Ops Policy Banner + Human-Centered Action Deck slot
 */
export function VerdictHeroCard({ verdict, channel, onContinue, policyRules = [], children }: VerdictHeroCardProps) {
  const tone = LEVEL_TOKENS[verdict.riskLevel];
  const matchedPolicies = describeMatchedPolicies(verdict.matchedPolicyIds, policyRules);
  const safe = verdict.riskLevel === 'SAFE';
  const isSimulated = verdict.telemetry.modelUsed.includes('mock');
  const visionSignals = getVisionAiSignals(verdict);
  const communitySignal = getCommunityClusterSignal(verdict);
  const communityClusterCount = extractCommunityClusterCount(communitySignal);
  const evidenceSignals = getNonVisionSignals(verdict).filter((s) => s.id !== communitySignal?.id);
  const policyFastBlocked = isPolicyFastBlocked(verdict);
  const receiptCheck = isReceiptCheckVerdict(verdict, channel);

  return (
    <section
      aria-live="polite"
      className={`zen-card animate-zen-fade-up overflow-hidden border ${tone.border}`}
    >
      {/* Top Verdict Band */}
      <div className={`p-5 sm:p-6 ${tone.headerBg}`}>
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
          <RiskRadialGauge score={verdict.riskScore} riskLevel={verdict.riskLevel} />

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${tone.badge}`}>
                {safe ? (
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {/* Không bao giờ ghi "An toàn": tầng nhanh có thể bỏ sót kịch bản mới, nên chỉ nói điều chắc chắn. */}
                {safe ? 'Chưa thấy bất thường' : RISK_LEVEL_LABELS_VI[verdict.riskLevel]}
              </span>
              {!safe && (
                <span className="rounded-full border border-[var(--fs-border-pale)] bg-[var(--fs-surface)] px-2.5 py-0.5 text-[11.5px] font-medium text-[var(--fs-ink-base)]">
                  {SCAM_TYPOLOGY_LABELS_VI[verdict.typology]}
                </span>
              )}
            </div>

            <h2 className="mt-2.5 text-[19px] font-semibold leading-snug tracking-[-0.025em] text-[var(--fs-ink-strong)] sm:text-[22px]">
              {verdict.headline}
            </h2>

            {safe && (
              <p className="mt-1.5 text-[13.5px] font-medium text-[var(--fs-safe-ink)]">
                {verdict.headline.toLowerCase().includes('chưa phát hiện') ? '' : 'Chưa phát hiện dấu hiệu lừa đảo · '}
                Hoàn tất trong{' '}
                <span className="font-mono tabular-nums">{verdict.telemetry.totalMs} ms</span> (
                {verdict.telemetry.estimatedCostVnd <= 0
                  ? '0đ chi phí AI'
                  : formatAiCostVnd(verdict.telemetry.estimatedCostVnd)}
                )
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Body: ZEN AIInsightCard Transparency Panel + Evidence + Actions */}
      <div className="space-y-4 p-5 sm:p-6">
        {/* ZEN AIInsightCard Reasoning Box */}
        <div className="rounded-2xl border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] p-4">
          <div className="flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[var(--fs-brand-ink)]">
            <Sparkles className="h-3.5 w-3.5 text-[var(--fs-brand)]" aria-hidden="true" />
            Vì sao FinShield đánh giá như vậy?
          </div>
          <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--fs-ink-strong)]">
            {verdict.plainAdviceVi}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--fs-border-pale)] pt-2.5 text-[13px]">
            <span className="font-medium text-[var(--fs-ink-muted)]">Khuyến nghị:</span>
            <span className={`font-semibold ${tone.actionInk}`}>
              {receiptCheck ? RECEIPT_CHECK_PRIMARY_ACTION_VI : ACTION_LABEL_VI[verdict.recommendedAction]}
            </span>
          </div>
        </div>

        {visionSignals.length > 0 && (
          <div className="rounded-2xl border border-[var(--fs-info-border)] bg-[var(--fs-info-soft)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.04em] text-[var(--fs-info-ink)]">
                <Bot className="h-4 w-4 shrink-0 text-[var(--fs-info)]" aria-hidden="true" />
                AI giải thích
              </div>
              <span className="rounded-full bg-[var(--fs-surface)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--fs-info-ink)]">
                Vision AI
              </span>
            </div>
            <div className="mt-2 space-y-2">
              {visionSignals.map((signal) => (
                <div key={signal.id} className="space-y-0.5">
                  {signal.title && signal.title !== 'AI giải thích' && (
                    <p className="text-[13px] font-semibold leading-snug text-[var(--fs-ink-strong)]">
                      {signal.title}
                    </p>
                  )}
                  <p className="break-words text-[14px] leading-relaxed text-[var(--fs-ink-strong)]">
                    {signal.evidence}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* A1 — Privacy-Preserving Community Intelligence Block (`community-cluster`) */}
        {communitySignal && (
          <div
            role="status"
            className={`rounded-2xl border p-4 shadow-[var(--fs-shadow-1)] ${
              communitySignal.severity === 'HIGH' || communitySignal.severity === 'CRITICAL'
                ? 'border-[var(--fs-danger-border)] bg-[var(--fs-danger-soft)]'
                : 'border-[var(--fs-warn-border)] bg-[var(--fs-warn-soft)]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                className={`flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.04em] ${
                  communitySignal.severity === 'HIGH' || communitySignal.severity === 'CRITICAL'
                    ? 'text-[var(--fs-danger-ink)]'
                    : 'text-[var(--fs-warn-ink)]'
                }`}
              >
                <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
                Trí tuệ cộng đồng (Ẩn danh)
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {communityClusterCount !== null && (
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                      communitySignal.severity === 'HIGH' || communitySignal.severity === 'CRITICAL'
                        ? 'bg-[var(--fs-danger)] text-[var(--fs-on-danger)]'
                        : 'bg-[var(--fs-warn-solid)] text-[#111111]'
                    }`}
                  >
                    Cụm {communityClusterCount} cảnh báo
                  </span>
                )}
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--fs-border-pale)] bg-[var(--fs-surface)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--fs-ink-muted)]">
                  <Lock className="h-3 w-3 text-[var(--fs-safe)]" aria-hidden="true" />
                  HMAC · Không lộ STK
                </span>
              </div>
            </div>
            <p className="mt-2 text-[14.5px] font-semibold leading-snug text-[var(--fs-ink-strong)]">
              {communitySignal.title}
            </p>
            <p className="mt-1 break-words text-[13.5px] leading-relaxed text-[var(--fs-ink-base)]">
              {communitySignal.evidence}
            </p>
          </div>
        )}

        {/* A2 — 4-Phase Scam Kill-Chain Progress Indicator (mapped from `psych-*` signals) */}
        <ScamKillChainBar verdict={verdict} />

        {verdict.typology === 'FAKE_RECEIPT' && (
          <p className="flex items-start gap-2.5 rounded-2xl border border-[var(--fs-info-border)] bg-[var(--fs-info-soft)] p-3.5 text-[13px] leading-relaxed text-[var(--fs-info-ink)]">
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Ảnh chụp biên lai không bao giờ đủ để xác nhận tiền đã vào tài khoản. Cách chắc chắn duy nhất là mở trực
              tiếp ứng dụng ngân hàng/ví của bạn để kiểm tra biến động số dư thật.
            </span>
          </p>
        )}

        {matchedPolicies.length > 0 && (
          <div className="rounded-2xl border border-[var(--fs-brand-border)] bg-[var(--fs-brand-soft)] px-4 py-3 text-[13px] text-[var(--fs-brand-ink)]">
            <p className="flex items-center gap-1.5 font-semibold">
              <Shield className="h-4 w-4 shrink-0 text-[var(--fs-brand)]" aria-hidden="true" />
              Đã khớp Luật Phòng vệ Realtime từ Đội An ninh Ops
            </p>
            <ul className="mt-1.5 list-disc space-y-0.5 pl-5 font-medium">
              {matchedPolicies.map((p) => (
                <li key={p.id}>{p.name}</li>
              ))}
            </ul>
          </div>
        )}

        {evidenceSignals.length > 0 && (
          <div>
            <h3 className="text-[12.5px] font-semibold uppercase tracking-[0.04em] text-[var(--fs-ink-muted)]">
              {safe ? 'Tín hiệu đã kiểm định' : `Bằng chứng phát hiện (${evidenceSignals.length})`}
            </h3>
            <ul className="mt-2.5 space-y-2">
              {evidenceSignals.map((signal) => (
                <SignalItem key={signal.id} signal={signal} />
              ))}
            </ul>
          </div>
        )}

        {verdict.decodedQr && (
          <div className="rounded-2xl border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] p-4 text-[13px]">
            <p className="flex items-center gap-1.5 font-semibold text-[var(--fs-ink-strong)]">
              <QrCode className="h-4 w-4 text-[var(--fs-info)]" aria-hidden="true" />
              Thông tin VietQR giải mã được (EMVCo)
            </p>
            <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[var(--fs-ink-base)]">
              {verdict.decodedQr.bankName && (
                <>
                  <dt className="text-[var(--fs-ink-muted)]">Ngân hàng</dt>
                  <dd className="font-medium text-[var(--fs-ink-strong)]">{verdict.decodedQr.bankName}</dd>
                </>
              )}
              {verdict.decodedQr.accountNumber && (
                <>
                  <dt className="text-[var(--fs-ink-muted)]">Tài khoản</dt>
                  <dd className="font-mono font-medium tabular-nums text-[var(--fs-ink-strong)]">
                    {verdict.decodedQr.accountNumber}
                  </dd>
                </>
              )}
              {verdict.decodedQr.merchantName && (
                <>
                  <dt className="text-[var(--fs-ink-muted)]">Người thụ hưởng</dt>
                  <dd className="font-medium text-[var(--fs-ink-strong)]">{verdict.decodedQr.merchantName}</dd>
                </>
              )}
              {verdict.decodedQr.amountVnd !== undefined && (
                <>
                  <dt className="text-[var(--fs-ink-muted)]">Số tiền</dt>
                  <dd className="font-mono font-semibold tabular-nums text-[var(--fs-ink-strong)]">
                    {formatVnd(verdict.decodedQr.amountVnd)}
                  </dd>
                </>
              )}
            </dl>
          </div>
        )}

        {/* Human-Centered Actions Slot (Cooling-Off, Guardian Co-Sign, Report to Ops) */}
        {children}

        {safe && onContinue && (
          <div className="space-y-2.5">
            {/* Không "bảo chứng" giao dịch: tầng nhanh có thể bỏ sót kịch bản mới, nên chỉ nói điều chắc chắn. */}
            <p className="rounded-2xl border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] px-3.5 py-2.5 text-[13.5px] leading-relaxed text-[var(--fs-ink-base)]">
              Chưa thấy dấu hiệu bất thường. Vẫn kiểm tra kỹ tên và số tài khoản người nhận trước khi chuyển, và đừng
              chuyển nếu có ai đang giục bạn.
            </p>
            <button
              type="button"
              onClick={onContinue}
              className="pressable zen-focus inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[var(--fs-radius-control)] border border-[var(--fs-border-subtle)] bg-[var(--fs-surface)] px-5 py-3 text-[15px] font-semibold text-[var(--fs-ink-strong)] shadow-[var(--fs-shadow-1)] hover:border-[var(--fs-border-strong)]"
            >
              <ShieldCheck className="h-5 w-5 text-[var(--fs-safe)]" aria-hidden="true" />
              Đã hiểu · Kiểm tra nội dung khác
            </button>
          </div>
        )}

        {/* Transparent Telemetry Strip */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[var(--fs-border-pale)] pt-3 font-mono text-[11px] tabular-nums text-[var(--fs-ink-muted)]">
          {policyFastBlocked ? (
            <span className="rounded-full bg-[var(--fs-safe-soft)] px-2.5 py-0.5 font-sans font-semibold text-[var(--fs-safe-ink)]">
              {POLICY_FAST_BLOCK_LABEL}
            </span>
          ) : (
            <>
              <span>Tổng {verdict.telemetry.totalMs} ms</span>
              <span>Lọc nhanh {verdict.telemetry.fastFilterMs} ms</span>
              <span>Chi phí AI {formatAiCostVnd(verdict.telemetry.estimatedCostVnd)}</span>
            </>
          )}
          {verdict.telemetry.fallbackUsed && (
            <span className="rounded bg-[var(--fs-warn-soft)] px-1.5 py-0.5 text-[var(--fs-warn-ink)]">
              Chế độ dự phòng
            </span>
          )}
          {isSimulated && (
            <span className="rounded bg-[var(--fs-warn-soft)] px-1.5 py-0.5 font-sans font-semibold text-[var(--fs-warn-ink)]">
              Dữ liệu mô phỏng (chờ nối AI thật)
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
