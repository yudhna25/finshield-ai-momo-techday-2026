import type { ForensicsSignal, RiskVerdict } from '@/shared/types';

export type KillChainPhaseId = 'lure' | 'isolation' | 'urgency' | 'takeover';

export interface KillChainPhase {
  id: KillChainPhaseId;
  step: 1 | 2 | 3 | 4;
  label: string;
  shortDesc: string;
  active: boolean;
  matchedSignals: ForensicsSignal[];
}

export interface ScamKillChainSummary {
  phases: KillChainPhase[];
  activeCount: number;
  highestActiveStep: 0 | 1 | 2 | 3 | 4;
}

const PHASE_DEFINITIONS: ReadonlyArray<{
  id: KillChainPhaseId;
  step: 1 | 2 | 3 | 4;
  label: string;
  shortDesc: string;
  signalIds: ReadonlySet<string>;
}> = [
  {
    id: 'lure',
    step: 1,
    label: 'Mồi nhử',
    shortDesc: 'Giả danh, đe dọa phạt hoặc dụ nộp phí / hoàn tiền',
    signalIds: new Set([
      'psych-coercion',
      'psych-authority-request',
      'psych-withdrawal-fee',
      'psych-account-rental',
      'psych-refund',
      'psych-deposit',
      'psych-marketplace-price',
      'psych-marketplace-upfront',
    ]),
  },
  {
    id: 'isolation',
    step: 2,
    label: 'Cô lập',
    shortDesc: 'Giữ cuộc gọi liên tục, ép giữ bí mật, tách khỏi người thân',
    signalIds: new Set(['psych-isolation', 'psych-active-call', 'psych-marketplace-no-cod', 'psych-marketplace-off-platform']),
  },
  {
    id: 'urgency',
    step: 3,
    label: 'Hối thúc',
    shortDesc: 'Tạo áp lực thời gian gấp để nạn nhân không kịp kiểm chứng',
    signalIds: new Set(['psych-urgency', 'psych-emergency-payment', 'psych-marketplace-scarcity']),
  },
  {
    id: 'takeover',
    step: 4,
    label: 'Chiếm quyền',
    shortDesc: 'Đòi mã OTP/mật khẩu, cài file APK hoặc chia sẻ màn hình',
    signalIds: new Set(['psych-takeover']),
  },
];

/**
 * Ánh xạ các tín hiệu tâm lý (`psych-*`) sang chuỗi 4 pha thao túng lừa đảo (Scam Kill-Chain):
 * 1. Mồi nhử -> 2. Cô lập -> 3. Hối thúc -> 4. Chiếm quyền.
 */
export function buildScamKillChain(
  verdict: Pick<RiskVerdict, 'riskLevel' | 'signals'> | null | undefined,
): ScamKillChainSummary {
  const psychSignals =
    verdict && verdict.riskLevel !== 'SAFE'
      ? verdict.signals.filter((s) => s.id.startsWith('psych-'))
      : [];

  let activeCount = 0;
  let highestActiveStep: 0 | 1 | 2 | 3 | 4 = 0;

  const phases: KillChainPhase[] = PHASE_DEFINITIONS.map((def) => {
    const matchedSignals = psychSignals.filter((sig) => def.signalIds.has(sig.id));
    const active = matchedSignals.length > 0;
    if (active) {
      activeCount += 1;
      highestActiveStep = def.step;
    }
    return {
      id: def.id,
      step: def.step,
      label: def.label,
      shortDesc: def.shortDesc,
      active,
      matchedSignals,
    };
  });

  return {
    phases,
    activeCount,
    highestActiveStep,
  };
}
