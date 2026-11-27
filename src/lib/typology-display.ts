import { SCAM_TYPOLOGY_LABELS_VI } from '@/shared/constants';
import type { ForensicsSignal, RiskLevel, ScamTypology } from '@/shared/types';

/**
 * Nhãn và lời khuyên hiển thị cho lừa đảo mua bán online (ADR-008 Tier B2).
 * `src/shared` chưa có typology riêng, nên tin rao dùng `URGENCY_IMPERSONATION`;
 * chỉ đổi phần hiển thị, giữ nguyên `typology` trong verdict và API.
 */
export const MARKETPLACE_SIGNAL_PREFIX = 'psych-marketplace-';
export const MARKETPLACE_TYPOLOGY_LABEL_VI = 'Lừa đảo mua bán online · Ép cọc, chuyển khoản trước';
export const MARKETPLACE_ADVICE_VI =
  'Đừng đặt cọc hay chuyển khoản trước cho người bán lạ. Chỉ mua qua sàn có thanh toán đảm bảo, '
  + 'hoặc nhận và kiểm hàng rồi mới trả tiền (COD). Giữ trao đổi trên sàn, không chuyển sang Zalo/Telegram riêng.';

interface TypologyDisplayInput {
  riskLevel: RiskLevel;
  typology: ScamTypology;
  signals: ReadonlyArray<Pick<ForensicsSignal, 'id'>>;
}

export function isMarketplaceScam(verdict: TypologyDisplayInput): boolean {
  return verdict.riskLevel !== 'SAFE'
    && verdict.typology === 'URGENCY_IMPERSONATION'
    && verdict.signals.some((signal) => signal.id.startsWith(MARKETPLACE_SIGNAL_PREFIX));
}

export function typologyLabelVi(verdict: TypologyDisplayInput): string {
  return isMarketplaceScam(verdict) ? MARKETPLACE_TYPOLOGY_LABEL_VI : SCAM_TYPOLOGY_LABELS_VI[verdict.typology];
}

export function adviceVi(verdict: TypologyDisplayInput & { plainAdviceVi: string }): string {
  return isMarketplaceScam(verdict) ? MARKETPLACE_ADVICE_VI : verdict.plainAdviceVi;
}
