import type { ForensicsSignal, RiskVerdict } from '@/shared/types';

export const POLICY_FAST_BLOCK_LABEL = 'Chặn ngay bằng luật phòng vệ — 0đ, không cần gọi AI';

/**
 * Tách các tín hiệu từ tầng `VISION_AI` (ưu tiên `id === 'ai-reason'` lên đầu)
 * để hiển thị thành khối "AI giải thích" nổi bật trên VerdictHeroCard.
 */
export function getVisionAiSignals(verdict: Pick<RiskVerdict, 'signals'>): ForensicsSignal[] {
  const vision = verdict.signals.filter((s) => s.layer === 'VISION_AI');
  if (vision.length <= 1) return vision;
  return [...vision].sort((a, b) => {
    if (a.id === 'ai-reason' && b.id !== 'ai-reason') return -1;
    if (b.id === 'ai-reason' && a.id !== 'ai-reason') return 1;
    return 0;
  });
}

/** Các tín hiệu còn lại (không thuộc `VISION_AI`) để tránh lặp lại nguyên văn bên dưới khối "AI giải thích". */
export function getNonVisionSignals(verdict: Pick<RiskVerdict, 'signals'>): ForensicsSignal[] {
  return verdict.signals.filter((s) => s.layer !== 'VISION_AI');
}

/**
 * Đúng khi verdict bị chặn ngay tại tầng luật phòng vệ xác định (không cần gọi LLM),
 * khớp contract T-030: có signal `policy-override` và `telemetry.modelUsed === 'deterministic'`.
 */
export function isPolicyFastBlocked(
  verdict: Pick<RiskVerdict, 'signals' | 'telemetry'> | null | undefined,
): boolean {
  if (!verdict) return false;
  return (
    verdict.telemetry.modelUsed === 'deterministic' &&
    verdict.signals.some((s) => s.id === 'policy-override')
  );
}
