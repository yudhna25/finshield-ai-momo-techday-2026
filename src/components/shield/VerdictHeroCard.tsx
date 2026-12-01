'use client';

import React, { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { animate } from 'animejs';
import { Info, Lock, QrCode, ShieldCheck } from 'lucide-react';
import { RISK_LEVEL_LABELS_VI } from '@/shared/constants';
import { adviceVi, typologyLabelVi } from '@/lib/typology-display';
import type { ForensicsSignal, RiskLevel, RiskVerdict, ScanChannel } from '@/shared/types';
import type { PublicPolicySummary } from '@/app/api/shield/_lib/policies';
import { useFinShieldTheme } from '@/components/shared/ThemeProvider';
import { plainDuration, plainEvidence, plainFreeText, plainTitle, plainTypology } from '@/components/shared/plain-copy';
import { describeMatchedPolicies } from './policy-names';
import { ScamKillChainBar } from './ScamKillChainBar';
import {
  RECEIPT_CHECK_PRIMARY_ACTION_VI,
  extractCommunityClusterCount,
  getCommunityClusterSignal,
  getNonVisionSignals,
  getVisionAiSignals,
  isPolicyFastBlocked,
  isReceiptCheckVerdict,
} from './verdict-display';

/** Chữ lớn mở đầu phán quyết — câu hành động, không phải nhãn. */
const LEVEL_WORD: Record<RiskLevel, string> = {
  SAFE: 'Chưa thấy dấu hiệu lừa.',
  CAUTION: 'Cẩn thận.',
  HIGH: 'Rủi ro cao.',
  CRITICAL: 'Dừng lại.',
};

const LEVEL_INK: Record<RiskLevel, string> = {
  SAFE: 'text-[var(--fs-safe)]',
  CAUTION: 'text-[var(--fs-warn)]',
  HIGH: 'text-[var(--fs-danger)]',
  CRITICAL: 'text-[var(--fs-danger)]',
};

const LEVEL_CHIP: Record<RiskLevel, string> = {
  SAFE: 'bg-[var(--fs-safe-soft)] text-[var(--fs-safe-ink)]',
  CAUTION: 'bg-[var(--fs-warn-soft)] text-[var(--fs-warn-ink)]',
  HIGH: 'bg-[var(--fs-danger-soft)] text-[var(--fs-danger-ink)]',
  CRITICAL: 'bg-[var(--fs-danger-soft)] text-[var(--fs-danger-ink)]',
};

const ACTION_LABEL_VI: Record<RiskVerdict['recommendedAction'], string> = {
  PROCEED: 'Có thể tiếp tục. Nhớ xem kỹ tên người nhận',
  COOLING_OFF_15S: 'Dừng 15 giây, kiểm tra lại rồi hãy chuyển',
  REQUIRE_GUARDIAN_COSIGN: 'Gọi hỏi người thân trước khi chuyển',
  BLOCK_RECOMMENDED: 'Tuyệt đối KHÔNG chuyển tiền',
};

/** Nguồn của từng lý do, bằng lời thường (thay cho L1–L4). */
const LAYER_TAG: Record<ForensicsSignal['layer'], { tag: string; name: string }> = {
  DETERMINISTIC: { tag: '1', name: 'Kiểm tra nhanh' },
  THREAT_KB: { tag: '2', name: 'Vụ lừa đã biết' },
  VISION_AI: { tag: '3', name: 'AI đọc ảnh' },
  POLICY_ENGINE: { tag: '4', name: 'Quy tắc chặn' },
};

/** Thang chồng khối cùng dải màu với bàn soi (tối/sáng). */
const STACK_RAMP = {
  dark: [[0, '#2e2e2e'], [20, '#6b6b6b'], [40, '#bdbdbd'], [70, '#f5f5f5'], [85, '#ff4040']],
  light: [[0, '#cfcfcf'], [20, '#9a9a9a'], [40, '#5c5c5c'], [70, '#262626'], [85, '#d11f1f']],
} as const;

function formatVnd(amount: number) {
  return `${amount.toLocaleString('vi-VN')}đ`;
}

function RiskStack({ score, level, typology }: { score: number; level: RiskLevel; typology: string | null }) {
  const { theme } = useFinShieldTheme();
  const numRef = useRef<HTMLSpanElement>(null);
  const ramp = STACK_RAMP[theme === 'light' ? 'light' : 'dark'];

  useEffect(() => {
    const el = numRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.textContent = String(score);
      return;
    }
    const counter = { v: 0 };
    const anim = animate(counter, {
      v: score,
      duration: 1100,
      ease: 'outExpo',
      onUpdate: () => {
        el.textContent = String(Math.round(counter.v));
      },
    });
    return () => {
      anim.pause();
    };
  }, [score]);

  return (
    <div className="flex flex-col gap-3 lg:items-end" aria-label={`Mức nguy hiểm ${score} trên 100`}>
      <div className="flex w-full gap-[3px] lg:h-[200px] lg:w-[44px] lg:flex-col-reverse" aria-hidden="true">
        {Array.from({ length: 20 }, (_, k) => {
          const v = k * 5 + 5;
          let color: string = 'var(--fs-surface-elevated)';
          if (v <= score) for (const [t, c] of ramp) if (v >= t) color = c;
          return (
            <span
              key={k}
              className="h-[14px] flex-1 rounded-[2px] lg:h-auto"
              style={{ background: color, transition: 'background 400ms', transitionDelay: `${k * 35}ms` }}
            />
          );
        })}
      </div>
      <div className="lg:text-right">
        <span className="text-base font-medium text-[var(--fs-ink-muted)]">Mức nguy hiểm</span>
        <p className="fs-num mt-1 text-[clamp(56px,6vw,96px)] font-bold leading-[0.9] text-[var(--fs-ink-strong)]">
          <span ref={numRef}>{score}</span>
          <span className="text-[24px] text-[var(--fs-ink-muted)]">/100</span>
        </p>
        <span className={`mt-3 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-base font-bold ${LEVEL_CHIP[level]}`}>
          {/* Không bao giờ ghi "An toàn": tầng nhanh có thể bỏ sót kịch bản mới, nên chỉ nói điều chắc chắn. */}
          {level === 'SAFE' ? 'Chưa thấy bất thường' : RISK_LEVEL_LABELS_VI[level]}
          {typology ? ` · ${typology}` : ''}
        </span>
      </div>
    </div>
  );
}

function EvidenceRow({ signal }: { signal: ForensicsSignal }) {
  const layer = LAYER_TAG[signal.layer];
  return (
    <li className="grid grid-cols-[44px_minmax(0,1fr)] gap-x-3 gap-y-1 border-t border-[var(--fs-border-pale)] py-3.5 sm:grid-cols-[44px_minmax(0,1fr)_minmax(0,10ch)]">
      <span
        className="fs-num row-span-2 flex h-7 items-center justify-center rounded-md border border-[var(--fs-border-subtle)] bg-[var(--fs-surface-elevated)] text-base font-bold text-[var(--fs-ink-base)] sm:row-span-1"
        title={layer.name}
      >
        {layer.tag}
      </span>
      <div className="min-w-0">
        <p className="text-base font-semibold leading-snug text-[var(--fs-ink-strong)]">{plainTitle(signal.title)}</p>
        <p className="mt-1 break-words text-base leading-relaxed text-[var(--fs-ink-muted)]">{plainEvidence(signal.evidence)}</p>
      </div>
      <span className="col-start-2 pt-0.5 text-base text-[var(--fs-ink-muted)] sm:col-auto">{layer.name}</span>
    </li>
  );
}

/** Tối đa 3 lý do hiện sẵn; phần còn lại mở bằng một nút để màn kết quả không ngợp. */
function EvidenceList({ signals }: { signals: ForensicsSignal[] }) {
  const [all, setAll] = useState(false);
  const shown = all ? signals : signals.slice(0, 3);
  return (
    <>
      <ul>
        {shown.map((signal) => (
          <EvidenceRow key={signal.id} signal={signal} />
        ))}
      </ul>
      {signals.length > 3 && (
        <button
          type="button"
          onClick={() => setAll((v) => !v)}
          aria-expanded={all}
          className="pressable zen-focus mb-2 inline-flex min-h-[48px] items-center text-base font-semibold text-[var(--fs-ink-strong)] underline decoration-[var(--fs-border-strong)] underline-offset-4"
        >
          {all ? 'Thu gọn' : `Xem thêm ${signals.length - 3} lý do`}
        </button>
      )}
    </>
  );
}

interface VerdictHeroCardProps {
  verdict: RiskVerdict;
  channel?: ScanChannel;
  onContinue?: () => void;
  policyRules?: Pick<PublicPolicySummary, 'id' | 'name'>[];
  /** Bàn soi nổi khối (và lớp ELA nếu có ảnh) hiển thị ở cột trái. */
  stage?: React.ReactNode;
  children?: React.ReactNode;
}

/**
 * Màn phán quyết (ADR-009): chữ lớn theo mức rủi ro + thang chồng khối; cột trái là bàn soi
 * và chuỗi thao túng 4 pha; cột phải là bằng chứng theo tầng và các hành động có con người.
 * GSAP dàn nhịp lộ dần (tôn trọng reduced-motion); anime.js đếm điểm.
 */
export function VerdictHeroCard({ verdict, channel, onContinue, policyRules = [], stage, children }: VerdictHeroCardProps) {
  const rootRef = useRef<HTMLElement>(null);
  const level = verdict.riskLevel;
  const safe = level === 'SAFE';
  const matchedPolicies = describeMatchedPolicies(verdict.matchedPolicyIds, policyRules);
  const isSimulated = verdict.telemetry.modelUsed.includes('mock');
  const visionSignals = getVisionAiSignals(verdict);
  const communitySignal = getCommunityClusterSignal(verdict);
  const communityClusterCount = extractCommunityClusterCount(communitySignal);
  const evidenceSignals = getNonVisionSignals(verdict).filter((s) => s.id !== communitySignal?.id);
  const policyFastBlocked = isPolicyFastBlocked(verdict);
  const receiptCheck = isReceiptCheckVerdict(verdict, channel);
  const communityHot = communitySignal?.severity === 'HIGH' || communitySignal?.severity === 'CRITICAL';

  useEffect(() => {
    const root = rootRef.current;
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = gsap.context(() => {
      gsap.from('[data-reveal]', { opacity: 0, y: 18, duration: 0.7, ease: 'expo.out', stagger: 0.08 });
    }, root);
    return () => ctx.revert();
  }, [verdict.verdictId]);

  return (
    <section ref={rootRef} aria-live="polite" className="space-y-6">
      <header
        data-reveal
        className="grid gap-6 border-b border-[var(--fs-border-pale)] pb-7 lg:grid-cols-[1fr_auto] lg:items-end"
      >
        <div className="min-w-0">
          <h2 className={`fs-display text-[clamp(48px,7vw,108px)] ${LEVEL_INK[level]}`}>{LEVEL_WORD[level]}</h2>
          <p className="mt-4 max-w-[46ch] text-[clamp(18px,1.6vw,22px)] font-semibold leading-snug text-[var(--fs-ink-strong)]">
            {/* Kết quả SAFE không dùng tiêu đề của AI/tầng nhanh (có thể là "An toàn"): không bao giờ bảo chứng giao dịch. */}
            {safe ? 'Chưa thấy dấu hiệu bất thường trong nội dung này.' : verdict.headline}
          </p>
          <p className="mt-3 max-w-[62ch] text-base leading-relaxed text-[var(--fs-ink-muted)]">{adviceVi(verdict)}</p>
          <p className="mt-3 text-base">
            <span className="text-[var(--fs-ink-muted)]">Khuyến nghị: </span>
            <b className={LEVEL_INK[level]}>
              {receiptCheck ? RECEIPT_CHECK_PRIMARY_ACTION_VI : ACTION_LABEL_VI[verdict.recommendedAction]}
            </b>
          </p>
        </div>
        <RiskStack score={verdict.riskScore} level={level} typology={safe ? null : plainTypology(typologyLabelVi(verdict))} />
      </header>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Điện thoại: lý do và hành động trước, bàn soi + chuỗi thao túng xuống sau (review 01/12: "cho thấy vì sao" trước). */}
        <div data-reveal className="order-2 space-y-4 lg:order-none lg:col-span-7">
          {stage}
          <ScamKillChainBar verdict={verdict} />
        </div>

        <div data-reveal className="order-1 space-y-4 lg:order-none lg:col-span-5">
          {visionSignals.length > 0 && (
            <div className="zen-card p-5">
              <p className="flex items-center gap-2.5 text-base font-bold text-[var(--fs-ink-strong)]">
                <span className="h-[9px] w-[9px] rounded-[2px] bg-[var(--fs-uv)]" aria-hidden="true" />
                AI giải thích
              </p>
              <div className="mt-2.5 space-y-2">
                {visionSignals.map((signal) => (
                  <div key={signal.id}>
                    {signal.title && signal.title !== 'AI giải thích' && (
                      <p className="text-base font-semibold leading-snug text-[var(--fs-ink-strong)]">{plainTitle(signal.title)}</p>
                    )}
                    <p className="break-words text-base leading-relaxed text-[var(--fs-ink-base)]">{plainFreeText(signal.evidence)}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {communitySignal && (
            <div
              role="status"
              className="rounded-[var(--fs-radius-card)] border border-[var(--fs-border-pale)] bg-[var(--fs-surface)] p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
                <p className="fs-heading min-w-0 text-[17px] text-[var(--fs-ink-strong)]">{communitySignal.title}</p>
                {communityClusterCount !== null && (
                  <span
                    className={`rounded-md border px-2 py-0.5 text-base font-bold ${
                      communityHot
                        ? 'border-[var(--fs-danger-border)] text-[var(--fs-danger-ink)]'
                        : 'border-[var(--fs-warn-border)] text-[var(--fs-warn-ink)]'
                    }`}
                  >
                    <span className="fs-num">{communityClusterCount}</span> lần bị báo cáo
                  </span>
                )}
              </div>
              <p className="mt-2 break-words text-base leading-relaxed text-[var(--fs-ink-base)]">{plainEvidence(communitySignal.evidence)}</p>
              <p className="mt-2.5 inline-flex items-start gap-1.5 text-base text-[var(--fs-ink-muted)]">
                <Lock className="mt-1 h-3.5 w-3.5 shrink-0 text-[var(--fs-ink-muted)]" aria-hidden="true" />
                Từ báo cáo ẩn danh của cộng đồng
              </p>
            </div>
          )}

          {verdict.typology === 'FAKE_RECEIPT' && (
            <p className="flex items-start gap-2.5 rounded-[var(--fs-radius-card)] border border-[var(--fs-border-pale)] bg-[var(--fs-surface)] p-4 text-base leading-relaxed text-[var(--fs-ink-base)]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--fs-info)]" aria-hidden="true" />
              <span>
                Ảnh bill không chứng minh được tiền đã về. Hãy mở app ngân hàng xem số dư.
              </span>
            </p>
          )}

          {matchedPolicies.length > 0 && (
            <div className="rounded-[var(--fs-radius-card)] border border-[var(--fs-border-pale)] bg-[var(--fs-surface)] p-5 text-base text-[var(--fs-ink-base)]">
              <p className="fs-heading text-[17px] text-[var(--fs-ink-strong)]">Trùng với quy tắc chặn do chuyên gia duyệt</p>
              <ul className="mt-2 list-disc space-y-1 pl-5 marker:text-[var(--fs-brand-ink)]">
                {matchedPolicies.map((p) => (
                  <li key={p.id}>{plainFreeText(p.name)}</li>
                ))}
              </ul>
            </div>
          )}

          {evidenceSignals.length > 0 && (
            <div className="zen-card px-5 pb-2 pt-4">
              <h3 className="pb-2 text-base font-bold text-[var(--fs-ink-strong)]">
                {safe ? 'Những gì đã kiểm tra' : `Lý do cảnh báo (${evidenceSignals.length})`}
              </h3>
              <EvidenceList signals={evidenceSignals} />
            </div>
          )}

          {verdict.decodedQr && (
            <div className="zen-card p-5 text-base">
              <p className="flex items-center gap-2 font-bold text-[var(--fs-ink-strong)]">
                <QrCode className="h-4 w-4 text-[var(--fs-info)]" aria-hidden="true" />
                Thông tin trong mã QR
              </p>
              <dl className="mt-2.5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 break-words text-[var(--fs-ink-base)]">
                {verdict.decodedQr.bankName && (
                  <>
                    <dt className="text-[var(--fs-ink-muted)]">Ngân hàng</dt>
                    <dd className="font-medium text-[var(--fs-ink-strong)]">{verdict.decodedQr.bankName}</dd>
                  </>
                )}
                {verdict.decodedQr.accountNumber && (
                  <>
                    <dt className="text-[var(--fs-ink-muted)]">Tài khoản</dt>
                    <dd className="fs-num font-medium text-[var(--fs-ink-strong)]">{verdict.decodedQr.accountNumber}</dd>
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
                    <dd className="fs-num font-semibold text-[var(--fs-ink-strong)]">{formatVnd(verdict.decodedQr.amountVnd)}</dd>
                  </>
                )}
              </dl>
            </div>
          )}

          {children}

          {safe && onContinue && (
            <div className="space-y-2.5">
              {/* Không "bảo chứng" giao dịch: tầng nhanh có thể bỏ sót kịch bản mới, nên chỉ nói điều chắc chắn. */}
              <p className="text-base leading-relaxed text-[var(--fs-ink-base)]">
                Chưa thấy dấu hiệu bất thường. Vẫn kiểm tra kỹ tên và số tài khoản người nhận trước khi chuyển, và đừng
                chuyển nếu có ai đang giục bạn.
              </p>
              <button
                type="button"
                onClick={onContinue}
                className="pressable zen-focus inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[var(--fs-radius-control)] bg-[var(--fs-brand)] px-5 py-3 text-base font-bold text-[var(--fs-on-brand)] hover:bg-[var(--fs-brand-hover)]"
              >
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                Kiểm tra giao dịch khác
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[var(--fs-border-pale)] pt-3 text-base text-[var(--fs-ink-muted)]">
            {policyFastBlocked ? (
              <span className="font-semibold text-[var(--fs-safe-ink)]">Đã chặn ngay bằng quy tắc có sẵn</span>
            ) : (
              <span>Kiểm tra xong trong {plainDuration(verdict.telemetry.totalMs)}</span>
            )}
            {verdict.telemetry.fallbackUsed && (
              <span className="text-[var(--fs-warn-ink)]">AI tạm thời không phản hồi, kết quả từ kiểm tra cơ bản</span>
            )}
            {isSimulated && (
              <span className="font-semibold text-[var(--fs-warn-ink)]">Dữ liệu mô phỏng (chưa nối AI thật)</span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
