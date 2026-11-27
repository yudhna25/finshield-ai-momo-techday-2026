import crypto from 'node:crypto';
import { SCAM_TYPOLOGY_LABELS_VI } from '@/shared/constants';
import type { UpsertAlertInput } from '@/shared/db-interfaces';
import type { ForensicsSignal, PolicyRuleAST, RiskLevel, ScamTypology } from '@/shared/types';
import type { ParsedCsvRow } from './csv-parser';
import {
  evaluateActivePolicies,
  extractDomainsAndUrls,
} from './policy-ast-evaluator';
import { isSupabaseConfigured } from './supabase-server';

const DEFAULT_HASH_SALT = 'finshield-momo-2026-demo-salt';
const MAX_REDACTED_PREVIEW_CHARS = 140;
// Shared across route bundles (see T-027 in ./index.ts) so all routes hash entities identically.
const globalForHmac = globalThis as unknown as { __finshieldEphemeralHmacSecret?: string };

function isConfiguredHashSecret(secret?: string): secret is string {
  return Boolean(secret && secret.length >= 16 && !secret.toLowerCase().startsWith('change-me'));
}

export function resolveRuntimeHmacSecret(): string {
  const hmacSecret = process.env.FINSHIELD_HMAC_SECRET?.trim();
  if (isConfiguredHashSecret(hmacSecret)) return hmacSecret;
  const piiSalt = process.env.PII_HASH_SALT?.trim();
  if (isConfiguredHashSecret(piiSalt)) return piiSalt;
  if (!isSupabaseConfigured() && process.env.NODE_ENV !== 'production') {
    return DEFAULT_HASH_SALT;
  }
  globalForHmac.__finshieldEphemeralHmacSecret ??= crypto.randomBytes(32).toString('hex');
  return globalForHmac.__finshieldEphemeralHmacSecret;
}

export function hashSensitiveEntity(value?: string): string | undefined {
  const cleaned = value?.trim();
  if (!cleaned) return undefined;
  const hmacSecret = process.env.FINSHIELD_HMAC_SECRET?.trim();
  const piiSalt = process.env.PII_HASH_SALT?.trim();
  const salt = isConfiguredHashSecret(hmacSecret)
    ? hmacSecret
    : isConfiguredHashSecret(piiSalt)
      ? piiSalt
      : isSupabaseConfigured() || process.env.NODE_ENV === 'production'
        ? null
        : DEFAULT_HASH_SALT;
  if (!salt) return undefined;
  return crypto.createHmac('sha256', salt).update(cleaned.toLowerCase()).digest('hex');
}

export function hashAccountEntity(account?: string, bankCode?: string): string | undefined {
  const cleanedAcc = account?.replace(/[\s.-]+/g, '');
  if (!cleanedAcc) return undefined;
  const cleanedBank = bankCode?.trim();
  const payload = cleanedBank ? `${cleanedBank}:${cleanedAcc}` : cleanedAcc;
  return hashSensitiveEntity(payload);
}

export function maskBankAccount(account?: string): string | undefined {
  const cleaned = account?.replace(/[\s.-]+/g, '');
  if (!cleaned) return undefined;
  return /^\d{5,}$/.test(cleaned) ? `••••${cleaned.slice(-4)}` : '***';
}

export function ensureMaskedAccount(account?: string): string | undefined {
  const cleaned = account?.trim();
  if (!cleaned) return undefined;
  // The old *** prefix cannot establish whether its suffix was the complete account.
  if (/^••••\d{4}$/.test(cleaned)) return cleaned;
  return maskBankAccount(cleaned);
}

export function normalizeDomain(rawUrl?: string): string | undefined {
  const trimmed = rawUrl?.trim();
  if (!trimmed) return undefined;
  try {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(withProto);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '').replace(/\.$/, '');
    const hostname = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
    return host.length <= 253 && hostname.test(host) ? host : undefined;
  } catch {
    return undefined;
  }
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function redactPiiText(raw?: string, extraSensitiveValues?: Array<string | undefined>): string {
  if (!raw) return '';
  let out = raw;

  // 1. Strip sensitive URL query strings & hash fragments (preserve host + path only)
  out = out.replace(/(https?:\/\/[^\s"'<>?#]+)[?#][^\s"'<>]*/gi, '$1');

  // 2. Mask explicit sensitive values (e.g., recipientAccount, deviceId) even if spaced/dashed
  if (extraSensitiveValues) {
    for (const val of extraSensitiveValues) {
      const compact = val?.replace(/[\s.-]+/g, '').trim();
      if (!compact) continue;
      const flexible = compact.split('').map(escapeRegExp).join('[\\s.-]*');
      const pattern = compact.length < 6
        ? `(?<![\\p{L}\\p{N}])${flexible}(?![\\p{L}\\p{N}])`
        : flexible;
      out = out.replace(new RegExp(pattern, 'giu'), '***REDACTED***');
    }
  }

  // 3. Mask email addresses and labeled personal identity fields (Họ tên / Chủ TK / Địa chỉ / CCCD)
  out = out.replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-z]{2,}/gi, '***EMAIL***');
  out = out.replace(
    /(?:họ\s*tên|chủ\s*tk|tên\s*kh|địa\s*chỉ|cmnd|cccd)\s*[:\-]\s*[^,;\n]{2,60}/gi,
    '[PII-ĐÃ-CHE]',
  );

  // 4. Mask Vietnamese phone numbers (contiguous or grouped: +84 90 123 4567, 0912-345-678, 0912.345.678)
  out = out.replace(
    /(?:(?:\(\+?84\)|\+?84)[\s.-]*|(?<!\d)0)(?:[35789]\d{1,2})(?:[\s.-]*\d{3,4}){2}\b/g,
    '[SĐT-ĐÃ-CHE]',
  );

  // 5. Mask long contiguous bank accounts / CCCD / cards (8-20 digits)
  out = out.replace(/(?<!\d)\d{8,20}(?!\d)/g, '***REDACTED***');

  // 6. Mask grouped digit sequences (CCCD/STK/cards like 079 203 001 234 or 1903 8821 0001 2345)
  //    while preserving genuine Vietnamese currency amounts (e.g., 15.000.000đ, 8,500,000 VNĐ)
  out = out.replace(
    /(?<!\d)\d{2,4}(?:[\s.-]\d{2,4}){2,5}(?!\d)(?![\s]*(?:đ|₫|vnđ|vnd|d\b))/gi,
    (match) => {
      const digits = match.replace(/\D/g, '');
      if (digits.length < 9) return match;
      return '***REDACTED***';
    },
  );

  out = out.replace(/\s+/g, ' ').trim();
  if (out.length > MAX_REDACTED_PREVIEW_CHARS) {
    return `${out.slice(0, MAX_REDACTED_PREVIEW_CHARS - 1).trimEnd()}…`;
  }
  return out;
}

interface CueRule {
  id: string;
  typology: ScamTypology;
  title: string;
  delta: number;
  patterns: RegExp[];
}

const DETERMINISTIC_CUES: CueRule[] = [
  {
    id: 'cue-authority-vneid',
    typology: 'AUTHORITY_IMPERSONATION',
    title: 'Dấu hiệu giả danh Công an / VNeID / Cơ quan chức năng',
    delta: 46,
    patterns: [
      /công an|cong an|viện kiểm sát|tòa án|lệnh bắt|rửa tiền|tài khoản tạm giữ|chứng minh trong sạch/i,
      /vneid|định danh mức 2|dịch vụ công.*apk|bcavneid/i,
    ],
  },
  {
    id: 'cue-shipper-4m',
    typology: 'URGENCY_IMPERSONATION',
    title: 'Kịch bản Shipper / Tổng đài dọa hủy gói hội viên 4 triệu',
    delta: 48,
    patterns: [
      /gói hội viên|hủy gói|trừ 4 triệu|shipper.*nhầm|tổng đài hủy|tài khoản xác minh/i,
      /cắt điện|nợ tiền điện|tuyệt đối giữ bí mật|không nói với ai/i,
    ],
  },
  {
    id: 'cue-fake-receipt',
    typology: 'FAKE_RECEIPT',
    title: 'Nghi vấn biên lai chuyển khoản chỉnh sửa / hoàn tiền nhầm',
    delta: 42,
    patterns: [
      /bill giả|biên lai giả|chuyển nhầm.*hoàn|hoàn tiền gấp.*stk khác|photoshop|canva/i,
    ],
  },
  {
    id: 'cue-investment-task',
    typology: 'INVESTMENT_TASK_SCAM',
    title: 'Dấu hiệu việc nhẹ lương cao / nạp tiền làm nhiệm vụ',
    delta: 44,
    patterns: [
      /việc nhẹ lương cao|nhiệm vụ.*hoa hồng|đóng băng vốn|nạp thêm.*rút tiền|kéo lệnh/i,
    ],
  },
  {
    id: 'cue-phishing-url',
    typology: 'PHISHING_QR_URL',
    title: 'Đường dẫn chứa tệp .apk hoặc tên miền giả thương hiệu',
    delta: 45,
    patterns: [
      /\.apk\b|m0mo-|vietc0mbank|vnpay-hoantien|vneid-gia|bcavneid|tongdai-huygoi|\.(xyz|top|click|tk|ml)\b/i,
    ],
  },
];

const CALL_TITLE = 'Đang giữ máy cuộc gọi lạ trong khi giao dịch';
const DORMANT_TITLE = 'Tài khoản nhận ngủ đông nhận khoản lớn';
const POLICY_TITLE = 'Khớp luật đang hiệu lực';
const CUE_EVIDENCE = 'Phát hiện từ tầng lọc xác định Layer 1 ($0, không gọi LLM).';
const CALL_EVIDENCE = 'Cờ nghi vấn đang nghe cuộc gọi thao túng tâm lý.';
const DORMANT_EVIDENCE = 'Hồ sơ tài khoản khớp mô hình tài khoản mule gom tiền.';
const POLICY_EVIDENCE = 'Giao dịch thỏa điều kiện của luật phòng vệ đang hiệu lực.';
const SAFE_SIGNAL_TITLES = new Set([
  ...DETERMINISTIC_CUES.map((cue) => cue.title), CALL_TITLE, DORMANT_TITLE, POLICY_TITLE,
]);
const SAFE_SIGNAL_EVIDENCE = new Set([CUE_EVIDENCE, CALL_EVIDENCE, DORMANT_EVIDENCE, POLICY_EVIDENCE]);
const SIGNAL_TITLES: Record<ForensicsSignal['category'], string> = {
  VIETQR: 'Kiểm tra dữ liệu VietQR',
  URL_APK: 'Kiểm tra tên miền hoặc liên kết',
  IMAGE_FORENSICS: 'Phân tích hình ảnh',
  PSYCHOLOGY: 'Dấu hiệu thao túng tâm lý',
  MULE_GRAPH: 'Tương quan tài khoản',
  POLICY_MATCH: POLICY_TITLE,
};

const VALID_SIGNAL_LAYERS = new Set<ForensicsSignal['layer']>([
  'DETERMINISTIC',
  'THREAT_KB',
  'VISION_AI',
  'POLICY_ENGINE',
]);
const VALID_SIGNAL_CATEGORIES = new Set<ForensicsSignal['category']>([
  'VIETQR',
  'URL_APK',
  'IMAGE_FORENSICS',
  'PSYCHOLOGY',
  'MULE_GRAPH',
  'POLICY_MATCH',
]);
const VALID_SIGNAL_SEVERITIES = new Set<ForensicsSignal['severity']>([
  'SAFE',
  'CAUTION',
  'HIGH',
  'CRITICAL',
]);

export function safeAlertSummary(typology: ScamTypology): string {
  return SCAM_TYPOLOGY_LABELS_VI[typology];
}

export function redactAlertSignal(signal: unknown, index: number): ForensicsSignal | null {
  if (!signal || typeof signal !== 'object' || Array.isArray(signal)) return null;
  const raw = signal as Record<string, unknown>;
  const layer = raw.layer as ForensicsSignal['layer'];
  const category = raw.category as ForensicsSignal['category'];
  const severity = raw.severity as ForensicsSignal['severity'];

  if (
    !VALID_SIGNAL_LAYERS.has(layer) ||
    !VALID_SIGNAL_CATEGORIES.has(category) ||
    !VALID_SIGNAL_SEVERITIES.has(severity) ||
    typeof raw.scoreDelta !== 'number' ||
    !Number.isFinite(raw.scoreDelta)
  ) {
    return null;
  }

  const latencyMs =
    typeof raw.latencyMs === 'number' && Number.isFinite(raw.latencyMs) && raw.latencyMs >= 0
      ? raw.latencyMs
      : undefined;

  return {
    id: `alert-signal-${index + 1}`,
    category,
    layer,
    severity,
    scoreDelta: raw.scoreDelta,
    ...(latencyMs !== undefined ? { latencyMs } : {}),
    title:
      typeof raw.title === 'string' && SAFE_SIGNAL_TITLES.has(raw.title)
        ? raw.title
        : SIGNAL_TITLES[category],
    evidence:
      typeof raw.evidence === 'string' && SAFE_SIGNAL_EVIDENCE.has(raw.evidence)
        ? raw.evidence
        : '',
  };
}

export function sanitizeAlertSignals(signals: unknown): ForensicsSignal[] {
  if (!Array.isArray(signals)) return [];
  const cleanSignals: ForensicsSignal[] = [];
  for (const entry of signals) {
    const clean = redactAlertSignal(entry, cleanSignals.length);
    if (clean) cleanSignals.push(clean);
  }
  return cleanSignals;
}

function scoreToRiskLevel(score: number): RiskLevel {
  if (score >= 80) return 'CRITICAL';
  if (score >= 55) return 'HIGH';
  if (score >= 30) return 'CAUTION';
  return 'SAFE';
}

export function scoreBatchRowDeterministic(
  row: ParsedCsvRow,
  activePolicies: PolicyRuleAST[],
): UpsertAlertInput {
  const startedAt = Date.now();
  const combined = `${row.text ?? ''} ${row.url ?? ''}`.trim();
  const domainsAndUrls = extractDomainsAndUrls(row.url, row.text);
  const domain = normalizeDomain(row.url) ?? normalizeDomain(domainsAndUrls[0]);
  const normalizedDomain = domain && redactPiiText(domain, [row.recipientAccount, row.deviceId]) === domain
    ? domain
    : undefined;
  const recipientAccountHash = hashAccountEntity(row.recipientAccount, row.bankCode);
  const deviceHash = hashSensitiveEntity(row.deviceId);
  const maskedAccount = maskBankAccount(row.recipientAccount);

  let riskScore = 4;
  let typology: ScamTypology = 'LEGITIMATE';
  const signals: ForensicsSignal[] = [];

  for (const cue of DETERMINISTIC_CUES) {
    const matched = cue.patterns.some((rx) => rx.test(combined));
    if (matched) {
      riskScore += cue.delta;
      if (typology === 'LEGITIMATE') typology = cue.typology;
      signals.push({
        id: `${cue.id}-${crypto.randomUUID().slice(0, 4)}`,
        layer: 'DETERMINISTIC',
        category: cue.typology === 'PHISHING_QR_URL' ? 'URL_APK' : 'PSYCHOLOGY',
        severity: cue.delta >= 45 ? 'CRITICAL' : 'HIGH',
        title: cue.title,
        evidence: CUE_EVIDENCE,
        scoreDelta: cue.delta,
        latencyMs: Math.max(1, Date.now() - startedAt),
      });
    }
  }

  if (row.isOnSuspiciousCall && riskScore >= 30) {
    riskScore += 18;
    signals.push({
      id: `sig-call-${crypto.randomUUID().slice(0, 4)}`,
      layer: 'DETERMINISTIC',
      category: 'PSYCHOLOGY',
      severity: 'HIGH',
      title: CALL_TITLE,
      evidence: CALL_EVIDENCE,
      scoreDelta: 18,
      latencyMs: 1,
    });
  }

  if (
    row.accountAgeDays !== undefined &&
    row.accountAgeDays >= 90 &&
    (row.amountVnd ?? 0) >= 10_000_000 &&
    riskScore >= 40
  ) {
    riskScore += 12;
    signals.push({
      id: `sig-dormant-${crypto.randomUUID().slice(0, 4)}`,
      layer: 'DETERMINISTIC',
      category: 'MULE_GRAPH',
      severity: 'HIGH',
      title: DORMANT_TITLE,
      evidence: DORMANT_EVIDENCE,
      scoreDelta: 12,
      latencyMs: 1,
    });
  }

  // Evaluate active PolicyRuleAST rules using spec-exact AND-across-fields / OR-within-arrays semantics
  const matchedPolicies = evaluateActivePolicies(activePolicies, {
    textCombined: combined,
    domainsAndUrls,
    typology,
    amountVnd: row.amountVnd,
    recipientAccount: row.recipientAccount,
    recipientAccountHash,
    bankCode: row.bankCode,
    isOnSuspiciousCall: row.isOnSuspiciousCall,
  });

  for (const policy of matchedPolicies) {
    const delta =
      policy.effect === 'BLOCK'
        ? 35
        : policy.effect === 'REQUIRE_GUARDIAN'
          ? 25
          : policy.effect === 'COOLING_OFF'
            ? 22
            : 18;
    const minScoreFloor =
      policy.effect === 'BLOCK'
        ? 90
        : policy.effect === 'REQUIRE_GUARDIAN'
          ? 85
          : policy.effect === 'COOLING_OFF'
            ? 65
            : 45;
    riskScore = Math.max(riskScore + delta, minScoreFloor);
    if (typology === 'LEGITIMATE') typology = 'MONEY_MULE_RING';
    signals.push({
      id: `pol-${crypto.randomUUID().slice(0, 8)}`,
      layer: 'POLICY_ENGINE',
      category: 'POLICY_MATCH',
      severity:
        policy.effect === 'BLOCK' || policy.effect === 'REQUIRE_GUARDIAN'
          ? 'CRITICAL'
          : policy.effect === 'COOLING_OFF'
            ? 'HIGH'
            : 'CAUTION',
      title: POLICY_TITLE,
      evidence: POLICY_EVIDENCE,
      scoreDelta: delta,
      latencyMs: 1,
    });
  }

  riskScore = Math.min(100, riskScore);
  const riskLevel = scoreToRiskLevel(riskScore);

  return {
    verdictId: `batch-${crypto.randomUUID().slice(0, 10)}`,
    typology,
    riskScore,
    riskLevel,
    amountVnd: row.amountVnd,
    maskedAccount,
    recipientAccountHash,
    domainNormalized: normalizedDomain,
    deviceHash,
    accountAgeDays: row.accountAgeDays,
    piiRedactedPreview: safeAlertSummary(typology),
    signals,
    source: 'BATCH_IMPORT',
    userReported: false,
  };
}
