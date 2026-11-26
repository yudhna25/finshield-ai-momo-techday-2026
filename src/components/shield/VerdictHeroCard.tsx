'use client';

import React from 'react';
import { Info, Shield, ShieldAlert, ShieldCheck, TriangleAlert } from 'lucide-react';
import { RISK_LEVEL_LABELS_VI, SCAM_TYPOLOGY_LABELS_VI } from '@/shared/constants';
import type { ForensicsSignal, RiskLevel, RiskVerdict } from '@/shared/types';
import type { PublicPolicySummary } from '@/app/api/shield/_lib/policies';
import { describeMatchedPolicies } from './policy-names';

const LEVEL_STYLE: Record<RiskLevel, { ring: string; bg: string; text: string; bar: string; chip: string }> = {
  SAFE: {
    ring: 'border-emerald-200',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    bar: 'bg-[#059669]',
    chip: 'bg-emerald-100 text-emerald-800',
  },
  CAUTION: {
    ring: 'border-amber-200',
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    bar: 'bg-[#D97706]',
    chip: 'bg-amber-100 text-amber-800',
  },
  HIGH: {
    ring: 'border-rose-200',
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    bar: 'bg-[#E11D48]',
    chip: 'bg-rose-100 text-rose-800',
  },
  CRITICAL: {
    ring: 'border-rose-300',
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    bar: 'bg-[#E11D48]',
    chip: 'bg-rose-600 text-white',
  },
};

const ACTION_LABEL_VI: Record<RiskVerdict['recommendedAction'], string> = {
  PROCEED: 'Có thể tiếp tục, nhưng luôn kiểm tra lại người nhận',
  COOLING_OFF_15S: 'Dừng lại 15 giây và tự kiểm chứng trước khi chuyển',
  REQUIRE_GUARDIAN_COSIGN: 'Hỏi ý kiến người thân trước khi chuyển tiền',
  BLOCK_RECOMMENDED: 'Không nên chuyển tiền',
};

function formatVnd(amount: number) {
  return `${amount.toLocaleString('vi-VN')}đ`;
}

function SignalItem({ signal }: { signal: ForensicsSignal }) {
  const safe = signal.severity === 'SAFE';
  return (
    <li className="flex gap-3 rounded-xl border border-slate-200 bg-white p-3">
      {safe ? (
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
      ) : (
        <TriangleAlert
          className={`mt-0.5 h-4 w-4 shrink-0 ${signal.severity === 'CAUTION' ? 'text-amber-600' : 'text-rose-600'}`}
          aria-hidden="true"
        />
      )}
      <div className="min-w-0">
        <p className="text-sm font-semibold text-slate-900">{signal.title}</p>
        <p className="mt-0.5 break-words text-sm text-slate-600">{signal.evidence}</p>
      </div>
    </li>
  );
}

interface VerdictHeroCardProps {
  verdict: RiskVerdict;
  /** Chỉ hiện với kết quả SAFE: đóng kết quả để kiểm tra nội dung khác. */
  onContinue?: () => void;
  /** Luật đang hiệu lực (id + tên) để đổi `matchedPolicyIds` thành tên dễ hiểu. */
  policyRules?: Pick<PublicPolicySummary, 'id' | 'name'>[];
  children?: React.ReactNode;
}

export function VerdictHeroCard({ verdict, onContinue, policyRules = [], children }: VerdictHeroCardProps) {
  const style = LEVEL_STYLE[verdict.riskLevel];
  const matchedPolicies = describeMatchedPolicies(verdict.matchedPolicyIds, policyRules);
  const safe = verdict.riskLevel === 'SAFE';
  const isSimulated = verdict.telemetry.modelUsed.includes('mock');
  const score = Math.max(0, Math.min(100, Math.round(verdict.riskScore)));

  return (
    <section aria-live="polite" className={`overflow-hidden rounded-2xl border bg-white shadow-sm ${style.ring}`}>
      <div className={`p-4 sm:p-5 ${style.bg}`}>
        <div className="flex items-start gap-4">
          <div className="shrink-0 text-center">
            <div className={`font-mono text-4xl font-bold leading-none ${style.text}`}>{score}</div>
            <div className="mt-1 text-[11px] font-medium text-slate-500">/100 rủi ro</div>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${style.chip}`}>
                {RISK_LEVEL_LABELS_VI[verdict.riskLevel]}
              </span>
              {!safe && (
                <span className="text-xs font-medium text-slate-600">
                  {SCAM_TYPOLOGY_LABELS_VI[verdict.typology]}
                </span>
              )}
            </div>
            <h2 className="mt-2 flex items-start gap-2 text-lg font-bold leading-snug text-slate-900 sm:text-xl">
              {safe ? (
                <ShieldCheck className="mt-1 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
              ) : (
                <ShieldAlert className="mt-1 h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
              )}
              {verdict.headline}
            </h2>
            {safe && (
              <p className="mt-1 text-sm text-emerald-800">
                {/* Không lặp lại nếu tiêu đề đã nói câu này. */}
                {verdict.headline.toLowerCase().includes('chưa phát hiện') ? '' : 'Chưa phát hiện dấu hiệu lừa đảo · '}
                Kiểm tra nhanh trong {verdict.telemetry.totalMs} ms (
                {verdict.telemetry.estimatedCostVnd === 0
                  ? '0đ chi phí AI'
                  : `~${formatVnd(verdict.telemetry.estimatedCostVnd)} chi phí AI`}
                )
              </p>
            )}
          </div>
        </div>
        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-white/80" aria-hidden="true">
          <div className={`h-full rounded-full ${style.bar}`} style={{ width: `${Math.max(score, 3)}%` }} />
        </div>
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        <div>
          <p className="text-[15px] leading-relaxed text-slate-800">{verdict.plainAdviceVi}</p>
          <p className="mt-2 text-sm font-semibold text-slate-900">
            Nên làm: <span className={safe ? 'text-emerald-700' : 'text-rose-700'}>{ACTION_LABEL_VI[verdict.recommendedAction]}</span>
          </p>
        </div>

        {verdict.typology === 'FAKE_RECEIPT' && (
          <p className="flex gap-2 rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
            Ảnh chụp bill không đủ để khẳng định thật hay giả. Cách chắc chắn duy nhất là mở app ngân hàng/ví của bạn và
            xem số dư đã thực sự tăng chưa.
          </p>
        )}

        {matchedPolicies.length > 0 && (
          <div className="rounded-xl border border-pink-200 bg-pink-50 px-3 py-2.5 text-sm text-[#B0206F]">
            <p className="flex items-center gap-1.5 font-semibold">
              <Shield className="h-4 w-4 shrink-0" aria-hidden="true" />
              Khớp luật phòng vệ của đội An ninh
            </p>
            <ul className="mt-1 list-disc space-y-0.5 pl-6 font-medium">
              {matchedPolicies.map((p) => (
                <li key={p.id}>{p.name}</li>
              ))}
            </ul>
          </div>
        )}

        {verdict.signals.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold text-slate-800">
              {safe ? 'Đã kiểm tra' : `Bằng chứng (${verdict.signals.length})`}
            </h3>
            <ul className="mt-2 space-y-2">
              {verdict.signals.map((signal) => (
                <SignalItem key={signal.id} signal={signal} />
              ))}
            </ul>
          </div>
        )}

        {verdict.decodedQr && (
          <div className="rounded-xl border border-slate-200 p-3 text-sm">
            <p className="font-semibold text-slate-800">Mã QR giải mã được</p>
            <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-slate-600">
              {verdict.decodedQr.bankName && (<><dt>Ngân hàng</dt><dd>{verdict.decodedQr.bankName}</dd></>)}
              {verdict.decodedQr.accountNumber && (<><dt>Tài khoản</dt><dd className="font-mono">{verdict.decodedQr.accountNumber}</dd></>)}
              {verdict.decodedQr.merchantName && (<><dt>Tên</dt><dd>{verdict.decodedQr.merchantName}</dd></>)}
              {verdict.decodedQr.amountVnd !== undefined && (<><dt>Số tiền</dt><dd>{formatVnd(verdict.decodedQr.amountVnd)}</dd></>)}
            </dl>
          </div>
        )}

        {children}

        {safe && onContinue && (
          <button
            type="button"
            onClick={onContinue}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#059669] px-5 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-4 focus:ring-emerald-200"
          >
            <ShieldCheck className="h-5 w-5" aria-hidden="true" /> Tiếp tục an tâm
          </button>
        )}

        <p className="flex flex-wrap gap-x-3 gap-y-1 border-t border-slate-100 pt-3 font-mono text-[11px] text-slate-500">
          <span>Tổng {verdict.telemetry.totalMs} ms</span>
          <span>Lọc nhanh {verdict.telemetry.fastFilterMs} ms</span>
          <span>Chi phí AI ~{formatVnd(verdict.telemetry.estimatedCostVnd)}</span>
          {verdict.telemetry.fallbackUsed && <span>Chế độ dự phòng</span>}
          {isSimulated && <span className="font-sans font-semibold text-amber-700">Dữ liệu mô phỏng (AI thật chưa bật)</span>}
        </p>
      </div>
    </section>
  );
}
