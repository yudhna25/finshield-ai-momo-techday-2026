import type { ForensicsSignal, RiskVerdict, ScanChannel } from '@/shared/types';

export const POLICY_FAST_BLOCK_LABEL = 'Chặn ngay bằng luật phòng vệ — 0đ, không cần gọi AI';
export const RECEIPT_CHECK_PRIMARY_ACTION_VI =
  'Không hoàn tiền — mở app ngân hàng kiểm tra biến động số dư';

/**
 * Định dạng chi phí AI theo đồng nguyên (VNĐ) để tránh hiểu nhầm số thập phân
 * (vd 23.666đ trong locale vi-VN dễ đọc nhầm thành 23 nghìn đồng).
 */
export function formatAiCostVnd(costVnd: number): string {
  if (!Number.isFinite(costVnd) || costVnd <= 0) return '0đ';
  if (costVnd < 1) return '< 1đ';
  return `~${Math.round(costVnd).toLocaleString('vi-VN')}đ`;
}

/**
 * Đúng khi người dùng đang kiểm tra biên lai nhận tiền có rủi ro (chủ shop/người nhận),
 * không phải người sắp chuyển tiền.
 */
export function isReceiptCheckVerdict(
  verdict: Pick<RiskVerdict, 'riskLevel' | 'typology'>,
  channel?: ScanChannel,
): boolean {
  if (verdict.riskLevel === 'SAFE') return false;
  return channel === 'RECEIPT_CHECK' || verdict.typology === 'FAKE_RECEIPT';
}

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

export const COMMUNITY_CLUSTER_SIGNAL_ID = 'community-cluster';

/**
 * Trích xuất tín hiệu trí tuệ cộng đồng (`id === 'community-cluster'`) từ verdict (ADR-008 A1).
 * Trả `null` khi không có khớp cụm cảnh báo hoặc backend chưa bật tính năng.
 */
export function getCommunityClusterSignal(
  verdict: Pick<RiskVerdict, 'signals'> | null | undefined,
): ForensicsSignal | null {
  if (!verdict) return null;
  return verdict.signals.find((s) => s.id === COMMUNITY_CLUSTER_SIGNAL_ID) ?? null;
}

/**
 * Trích số lượng cảnh báo ẩn danh trong cụm từ chuỗi evidence (`cụm N cảnh báo`).
 */
export function extractCommunityClusterCount(
  signal: Pick<ForensicsSignal, 'evidence'> | null | undefined,
): number | null {
  if (!signal?.evidence) return null;
  const match = signal.evidence.match(/(\d+)\s+cảnh báo/i);
  if (!match) return null;
  const n = Number.parseInt(match[1], 10);
  return Number.isFinite(n) && n > 0 ? n : null;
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
