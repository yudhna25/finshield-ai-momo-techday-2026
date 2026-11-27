import type { RecommendedAction, RiskLevel, RiskVerdict, ScanChannel, ScamTypology } from '@/shared/types';

/** Thời gian "phanh nhận thức" theo spec. */
export const COOLING_OFF_SECONDS = 15;
/** Sau ngần này giây mới hiện nút "Bỏ qua" — đủ để đọc câu hỏi, không làm phiền người test nhiều lần. */
export const COOLING_OFF_SKIP_AFTER_SECONDS = 3;

const ACTION_RANK: Record<RecommendedAction, number> = {
  PROCEED: 0,
  COOLING_OFF_15S: 1,
  REQUIRE_GUARDIAN_COSIGN: 2,
  BLOCK_RECOMMENDED: 3,
};

/**
 * Cho phép kích hoạt Phanh 15 giây khi người dùng bấm "Tiếp tục chuyển" trên verdict ≥ CAUTION
 * (ADR-007 §3). Ẩn đối với kênh kiểm tra biên lai nhận tiền (RECEIPT_CHECK / FAKE_RECEIPT)
 * vì người dùng là bên nhận bill, không phải người đang chuyển tiền.
 */
export function shouldOfferCoolingOff(
  verdict: Pick<RiskVerdict, 'recommendedAction'> & { riskLevel?: RiskLevel; typology?: ScamTypology },
  channel?: ScanChannel,
): boolean {
  if (channel === 'RECEIPT_CHECK' || verdict.typology === 'FAKE_RECEIPT') return false;
  if (verdict.riskLevel) return verdict.riskLevel !== 'SAFE';
  return ACTION_RANK[verdict.recommendedAction] >= ACTION_RANK.COOLING_OFF_15S;
}

/** 2 câu hỏi mặc định trong spec, dùng khi AI không trả về câu hỏi riêng. */
export const DEFAULT_COOLING_OFF_QUESTIONS: [string, string] = [
  'Có ai đang gọi điện giục bạn làm ngay hoặc dọa mất tiền, phạt nguội không?',
  'Bạn đã tự mở ứng dụng ngân hàng hoặc ứng dụng chính thức để kiểm tra lại chưa?',
];

export function getCoolingOffQuestions(verdict: Pick<RiskVerdict, 'coolingOffQuestions'>): [string, string] {
  const [first, second] = verdict.coolingOffQuestions ?? [];
  return [first?.trim() || DEFAULT_COOLING_OFF_QUESTIONS[0], second?.trim() || DEFAULT_COOLING_OFF_QUESTIONS[1]];
}

/** Số giây còn lại, tính theo đồng hồ thật để không bị lệch khi tab bị ẩn. */
export function secondsLeft(startedAtMs: number, nowMs: number, totalSeconds = COOLING_OFF_SECONDS): number {
  const elapsed = Math.max(0, nowMs - startedAtMs) / 1000;
  return Math.max(0, Math.ceil(totalSeconds - elapsed));
}
