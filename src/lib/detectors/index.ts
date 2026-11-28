import { decodeQrFromImageBase64, parseVietQrPayload } from './vietqr';
import { analyzeUrls } from './url-analyzer';
import { analyzeImageForensics } from './image-forensics';
import { analyzePsychologyCues } from './psychology-cues';
import { runCharityCheck, type CharityCheckResult } from './charity';
import { normalizeAccountOnlyKey, redactDecodedQr, redactPii } from './pii-redactor';
import { evaluatePolicies } from '@/lib/policy/evaluator';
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
  qrAccountHashWithoutBank?: string;
  deviceHash?: string;
  matchedPolicyIds: string[];
  policyOverride?: 'BLOCK' | 'REQUIRE_GUARDIAN';
  imageUnreadable: boolean;
  charity?: CharityCheckResult;
}

function toRiskLevel(score: number): RiskLevel {
  if (score >= 80) return 'CRITICAL';
  if (score >= 55) return 'HIGH';
  if (score >= 25) return 'CAUTION';
  return 'SAFE';
}

const severityFloor: Record<RiskLevel, number> = { SAFE: 0, CAUTION: 25, HIGH: 55, CRITICAL: 80 };

/**
 * Runs the Layer 1 deterministic checks without a model call.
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
  const charityText = [...new Set([req.text, req.url, qrResult?.decoded?.purpose, qrResult?.extractedUrl].filter(Boolean))].join('\n');
  const charity = runCharityCheck({ text: charityText, bankBin: req.bankCode ?? qrResult?.decoded?.bankBin,
    accountNumber: req.recipientAccount ?? qrResult?.decoded?.accountNumber,
    recipientName: req.recipientName ?? qrResult?.decoded?.merchantName }, new Date(), undefined,
  { force: req.channel === 'CHARITY_CHECK' });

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
    ...charity.signals,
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

  if (charity.typology) preliminaryTypology = charity.typology;

  const matchedPolicies = evaluatePolicies(
    {
      text: req.text,
      normalizedDomains: urlResult.normalizedDomains,
      hasApkDownload: urlResult.signals.some(signal => signal.id.startsWith('url-apk:')),
      recipientAccountHash: piiResult.recipientAccountHash,
      bankSuffix: req.bankCode ?? qrResult?.decoded?.bankBin,
      amountVnd: req.amountVnd ?? qrResult?.decoded?.amountVnd,
      isOnSuspiciousCall: req.isOnSuspiciousCall,
      imageSha256: req.clientImageMeta?.imageSha256,
      typology: preliminaryTypology,
    },
    activePolicies,
  );

  const policyOverride = (['BLOCK', 'REQUIRE_GUARDIAN'] as const).find(
    effect => matchedPolicies.some(rule => rule.effect === effect),
  );
  if (policyOverride) {
    signals.push({
      id: 'policy-override', layer: 'POLICY_ENGINE', category: 'POLICY_MATCH', severity: 'CRITICAL',
      title: policyOverride === 'BLOCK' ? 'Luật yêu cầu chặn giao dịch' : 'Luật yêu cầu người thân xác nhận',
      evidence: matchedPolicies.filter(rule => rule.effect === policyOverride).map(rule => rule.code).join(', '),
      scoreDelta: 0,
    });
  }
  const rawScore = signals.reduce((sum, s) => sum + s.scoreDelta, 0);
  const floor = signals.reduce((max, s) => Math.max(max, severityFloor[s.severity]), policyOverride ? 85 : 0);
  const riskScore = Math.min(100, Math.max(rawScore, floor));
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
    qrAccountHashWithoutBank: (() => {
      if (req.recipientAccount !== undefined) return undefined;
      const qrAccount = normalizeAccountOnlyKey(qrResult?.decoded?.accountNumber);
      return qrAccount ? redactPii({ recipientAccount: qrAccount }, hmacSecret).recipientAccountHash : undefined;
    })(),
    deviceHash: piiResult.deviceHash,
    matchedPolicyIds: matchedPolicies.map(rule => rule.id),
    policyOverride,
    imageUnreadable: imageForensics.signals.some(signal => signal.id === 'img-unreadable'),
    ...(charity.applies ? { charity } : {}),
  };
}
