import type { RecommendedAction, RiskVerdict } from '@/shared/types';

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

/** Bật phanh khi AI khuyên từ COOLING_OFF_15S trở lên. */
export function shouldOfferCoolingOff(verdict: Pick<RiskVerdict, 'recommendedAction'>): boolean {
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

/**
 * Câu hỏi kiểm chứng "đã … chưa?" (vd "Bạn đã tự mở ứng dụng ngân hàng kiểm tra lại chưa?"):
 * trả lời "Rồi" mới là tốt, "Chưa" là dấu hiệu đáng lo — NGƯỢC với câu dạng "Có ai đang giục bạn … không?".
 */
export function isVerificationQuestion(question: string): boolean {
  return /chưa\s*\??\s*$/i.test(question.trim());
}

/** Câu trả lời này có phải dấu hiệu đáng lo không, tùy loại câu hỏi. */
export function isRedFlagAnswer(question: string, answer: 'yes' | 'no'): boolean {
  return isVerificationQuestion(question) ? answer === 'no' : answer === 'yes';
}

/** Số giây còn lại, tính theo đồng hồ thật để không bị lệch khi tab bị ẩn. */
export function secondsLeft(startedAtMs: number, nowMs: number, totalSeconds = COOLING_OFF_SECONDS): number {
  const elapsed = Math.max(0, nowMs - startedAtMs) / 1000;
  return Math.max(0, Math.ceil(totalSeconds - elapsed));
}
