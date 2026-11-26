import { randomUUID } from 'node:crypto';
import type { DeterministicResult } from '@/lib/detectors';
import type { PolicyRuleAST, RiskVerdict } from '@/shared/types';
import { RISK_LEVEL_LABELS_VI } from '@/shared/constants';

export function buildDeterministicFallbackVerdict(
  layer: DeterministicResult, rules: PolicyRuleAST[] = [], fallbackUsed = true,
): RiskVerdict {
  const block = rules.some(r => r.effect === 'BLOCK') || layer.policyOverride === 'BLOCK';
  const guardian = rules.some(r => r.effect === 'REQUIRE_GUARDIAN') || layer.policyOverride === 'REQUIRE_GUARDIAN';
  const riskScore = Math.max(layer.riskScore, block || guardian ? 85 : rules.length || fallbackUsed ? 25 : 0);
  const riskLevel = riskScore >= 80 ? 'CRITICAL' : riskScore >= 55 ? 'HIGH' : riskScore >= 25 ? 'CAUTION' : 'SAFE';
  const recommendedAction = block ? 'BLOCK_RECOMMENDED' : guardian ? 'REQUIRE_GUARDIAN_COSIGN'
    : riskLevel === 'CRITICAL' ? 'BLOCK_RECOMMENDED' : riskLevel === 'HIGH' ? 'REQUIRE_GUARDIAN_COSIGN'
    : riskLevel === 'CAUTION' ? 'COOLING_OFF_15S' : 'PROCEED';
  const advice = {
    PROCEED: 'Kiểm tra lại người nhận và số tiền trước khi xác nhận.',
    COOLING_OFF_15S: 'Tạm dừng 15 giây. Hãy xác minh yêu cầu qua kênh liên hệ bạn đã biết.',
    REQUIRE_GUARDIAN_COSIGN: 'Tạm dừng giao dịch và nhờ người thân đáng tin cậy cùng xác minh.',
    BLOCK_RECOMMENDED: 'Dừng giao dịch. Liên hệ trực tiếp tổ chức qua kênh chính thức để xác minh.',
  };
  return {
    verdictId: randomUUID(), riskScore, riskLevel, typology: layer.preliminaryTypology,
    headline: RISK_LEVEL_LABELS_VI[riskLevel], plainAdviceVi: advice[recommendedAction], recommendedAction,
    coolingOffQuestions: recommendedAction === 'COOLING_OFF_15S'
      ? ['Bạn đã tự xác minh người nhận chưa?', 'Có ai đang thúc giục bạn chuyển tiền không?'] : undefined,
    matchedPolicyIds: [...new Set([...layer.matchedPolicyIds, ...rules.map(r => r.id)])],
    signals: [...layer.signals], piiRedactedPreview: layer.piiRedactedPreview, decodedQr: layer.decodedQr,
    telemetry: { fastFilterMs: layer.fastFilterMs, totalMs: layer.fastFilterMs, modelUsed: 'deterministic',
      estimatedCostVnd: 0, fallbackUsed },
  };
}
