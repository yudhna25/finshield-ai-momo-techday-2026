import { decodeQrFromImageBase64, parseVietQrPayload } from './vietqr';
import { analyzeUrls } from './url-analyzer';
import { analyzeImageForensics } from './image-forensics';
import { analyzePsychologyCues } from './psychology-cues';
import { redactDecodedQr, redactPii } from './pii-redactor';
import type {
  AnalyzeRequest,
  DecodedVietQR,
  ForensicsSignal,
  PolicyRuleAST,
  RiskLevel,
  ScamTypology,
} from '@/shared/types';

export interface DeterministicResult {
  fastFilterMs: number;
  riskScore: number;
  riskLevel: RiskLevel;
  preliminaryTypology: ScamTypology;
  signals: ForensicsSignal[];
  decodedQr?: DecodedVietQR;
  normalizedDomains: string[];
  elaScore: number;
  cueScore: number;
  piiRedactedPreview: string;
  maskedAccount?: string;
  recipientAccountHash?: string;
  deviceHash?: string;
  matchedPolicyIds: string[];
}

function toRiskLevel(score: number): RiskLevel {
  if (score >= 80) return 'CRITICAL';
  if (score >= 55) return 'HIGH';
  if (score >= 25) return 'CAUTION';
  return 'SAFE';
}

function globMatch(pattern: string, value: string): boolean {
  const escaped = pattern.toLowerCase().replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
  return new RegExp(`^${escaped}$`).test(value.toLowerCase());
}

function matchActivePolicies(
  rules: PolicyRuleAST[],
  ctx: {
    text?: string;
    normalizedDomains: string[];
    recipientAccountHash?: string;
    amountVnd?: number;
    isOnSuspiciousCall?: boolean;
    imageSha256?: string;
    typology: ScamTypology;
  },
): string[] {
  const now = new Date();
  const textLower = (ctx.text ?? '').toLowerCase();
  const matched: string[] = [];

  for (const rule of rules) {
    if (rule.status !== 'ACTIVE') continue;
    if (rule.expiresAt && new Date(rule.expiresAt) <= now) continue;

    const c = rule.conditions;
    if (c.typologies?.length && !c.typologies.includes(ctx.typology)) continue;
    if (c.minAmountVnd !== undefined && (ctx.amountVnd ?? 0) < c.minAmountVnd) continue;
    if (c.requireOnCall && !ctx.isOnSuspiciousCall) continue;
    if (c.accountHashes?.length && (!ctx.recipientAccountHash || !c.accountHashes.includes(ctx.recipientAccountHash))) {
      continue;
    }
    if (c.imageHashes?.length && (!ctx.imageSha256 || !c.imageHashes.includes(ctx.imageSha256))) continue;
    if (c.domainPatterns?.length) {
      const hit = c.domainPatterns.some((pat) => ctx.normalizedDomains.some((dom) => globMatch(pat, dom)));
      if (!hit) continue;
    }
    if (c.keywords?.length) {
      const hit = c.keywords.some((kw) => textLower.includes(kw.toLowerCase()));
      if (!hit) continue;
    }
    matched.push(rule.id);
  }

  return matched;
}

/**
 * Runs all 5 Layer 1 deterministic detectors in parallel under 200ms ($0).
 */
export async function runDeterministicFilter(
  req: AnalyzeRequest,
  activePolicies: PolicyRuleAST[],
  hmacSecret: string,
): Promise<DeterministicResult> {
  const start = performance.now();

  const [decodedQrText, imageForensics] = await Promise.all([
    !req.qrPayload && req.imageBase64 ? decodeQrFromImageBase64(req.imageBase64) : Promise.resolve(null),
    req.imageBase64
      ? analyzeImageForensics(req.imageBase64, req.clientImageMeta)
      : Promise.resolve({ elaScore: 0, signals: [] as ForensicsSignal[] }),
  ]);

  const effectiveQrPayload = req.qrPayload ?? decodedQrText ?? undefined;
  const qrResult = effectiveQrPayload ? parseVietQrPayload(effectiveQrPayload) : undefined;

  const urlResult = analyzeUrls({
    text: req.text,
    url: req.url,
    qrUrl: qrResult?.extractedUrl,
  });

  const psychResult = analyzePsychologyCues(req.text, req.isOnSuspiciousCall);

  const piiResult = redactPii(
    {
      text: req.text,
      recipientAccount: req.recipientAccount ?? qrResult?.decoded?.accountNumber,
      bankCode: req.bankCode ?? qrResult?.decoded?.bankBin,
      clientSessionId: req.clientSessionId,
    },
    hmacSecret,
  );

  const signals: ForensicsSignal[] = [
    ...(qrResult?.signals ?? []),
    ...urlResult.signals,
    ...imageForensics.signals,
    ...psychResult.signals,
  ];

  let preliminaryTypology = psychResult.preliminaryTypology;
  if (
    preliminaryTypology === 'LEGITIMATE'
    && (qrResult?.extractedUrl || urlResult.signals.some((s) => s.severity === 'HIGH' || s.severity === 'CRITICAL'))
  ) {
    preliminaryTypology = 'PHISHING_QR_URL';
  } else if (
    preliminaryTypology === 'LEGITIMATE'
    && imageForensics.signals.some((s) => s.severity === 'HIGH' || s.severity === 'CRITICAL')
  ) {
    preliminaryTypology = 'FAKE_RECEIPT';
  }

  const matchedPolicyIds = matchActivePolicies(activePolicies, {
    text: req.text,
    normalizedDomains: urlResult.normalizedDomains,
    recipientAccountHash: piiResult.recipientAccountHash,
    amountVnd: req.amountVnd ?? qrResult?.decoded?.amountVnd,
    isOnSuspiciousCall: req.isOnSuspiciousCall,
    imageSha256: req.clientImageMeta?.imageSha256,
    typology: preliminaryTypology,
  });

  const rawScore = signals.reduce((sum, s) => sum + s.scoreDelta, 0);
  const hasCriticalSignal = signals.some((s) => s.severity === 'CRITICAL');
  const hasHighSignal = signals.some((s) => s.severity === 'HIGH');
  const flooredScore = hasCriticalSignal
    ? Math.max(rawScore, 80)
    : hasHighSignal
      ? Math.max(rawScore, 55)
      : rawScore;
  const riskScore = Math.min(100, Math.max(0, flooredScore));
  const fastFilterMs = Math.round((performance.now() - start) * 100) / 100;

  return {
    fastFilterMs,
    riskScore,
    riskLevel: toRiskLevel(riskScore),
    preliminaryTypology,
    signals,
    decodedQr: qrResult?.decoded ? redactDecodedQr(qrResult.decoded) : undefined,
    normalizedDomains: urlResult.normalizedDomains,
    elaScore: imageForensics.elaScore,
    cueScore: psychResult.cueScore,
    piiRedactedPreview: piiResult.piiRedactedPreview,
    maskedAccount: piiResult.maskedAccount,
    recipientAccountHash: piiResult.recipientAccountHash,
    deviceHash: piiResult.deviceHash,
    matchedPolicyIds,
  };
}
