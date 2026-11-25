import crypto from 'node:crypto';
import type { UpsertAlertInput } from '@/shared/db-interfaces';
import type { ForensicsSignal, PolicyRuleAST, RiskLevel, ScamTypology } from '@/shared/types';
import type { ParsedCsvRow } from './csv-parser';

const DEFAULT_HASH_SALT = 'finshield-momo-2026-demo-salt';

export function hashSensitiveEntity(value?: string): string | undefined {
  const cleaned = value?.trim();
  if (!cleaned) return undefined;
  const salt =
    process.env.FINSHIELD_HMAC_SECRET?.trim() ||
    process.env.PII_HASH_SALT?.trim() ||
    DEFAULT_HASH_SALT;
  return crypto.createHmac('sha256', salt).update(cleaned.toLowerCase()).digest('hex');
}

export function hashAccountEntity(account?: string, bankCode?: string): string | undefined {
  const cleanedAcc = account?.replace(/\s+/g, '');
  if (!cleanedAcc) return undefined;
  const cleanedBank = bankCode?.trim();
  const payload = cleanedBank ? `${cleanedBank}:${cleanedAcc}` : cleanedAcc;
  return hashSensitiveEntity(payload);
}

export function maskBankAccount(account?: string): string | undefined {
  const cleaned = account?.replace(/\s+/g, '');
  if (!cleaned) return undefined;
  if (cleaned.length <= 4) return `***${cleaned}`;
  return `***${cleaned.slice(-4)}`;
}

export function normalizeDomain(rawUrl?: string): string | undefined {
  const trimmed = rawUrl?.trim();
  if (!trimmed) return undefined;
  try {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(withProto);
    return parsed.hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return trimmed
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .split('/')[0]
      ?.slice(0, 120);
  }
}

export function redactPiiText(raw?: string): string {
  if (!raw) return '';
  return raw
    // Mask VN phone numbers & 9-12 digit IDs/accounts
    .replace(/\b(?:\+?84|0)?\d{9,12}\b/g, '***REDACTED***')
    // Mask emails
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-z]{2,}/gi, '***EMAIL***')
    .slice(0, 320);
}

function globMatch(target: string, pattern: string): boolean {
  const normTarget = target.toLowerCase();
  const normPattern = pattern.toLowerCase().trim();
  if (!normPattern) return false;
  if (!normPattern.includes('*')) {
    return normTarget.includes(normPattern);
  }
  const escaped = normPattern
    .split('*')
    .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('.*');
  return new RegExp(escaped, 'i').test(normTarget);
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
  const normalizedDomain = normalizeDomain(row.url);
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
        evidence: 'Phát hiện từ tầng lọc xác định Layer 1 ($0, không gọi LLM).',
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
      title: 'Đang giữ máy cuộc gọi lạ trong khi giao dịch',
      evidence: 'Cờ nghi vấn đang nghe cuộc gọi thao túng tâm lý.',
      scoreDelta: 18,
      latencyMs: 1,
    });
  }

  if (row.accountAgeDays !== undefined && row.accountAgeDays >= 90 && (row.amountVnd ?? 0) >= 10_000_000 && riskScore >= 40) {
    riskScore += 12;
    signals.push({
      id: `sig-dormant-${crypto.randomUUID().slice(0, 4)}`,
      layer: 'DETERMINISTIC',
      category: 'MULE_GRAPH',
      severity: 'HIGH',
      title: `Tài khoản nhận ngủ đông (${row.accountAgeDays} ngày) nhận khoản lớn`,
      evidence: 'Hồ sơ tài khoản khớp mô hình tài khoản mule gom tiền.',
      scoreDelta: 12,
      latencyMs: 1,
    });
  }

  // Evaluate active PolicyRuleAST rules deterministically ($0)
  for (const policy of activePolicies) {
    if (policy.status !== 'ACTIVE') continue;
    const c = policy.conditions;
    if (c.minAmountVnd !== undefined && (row.amountVnd ?? 0) < c.minAmountVnd) continue;
    if (c.requireOnCall && !row.isOnSuspiciousCall) continue;

    let hit = false;
    if (c.keywords?.some((kw) => globMatch(combined, kw))) hit = true;
    if (c.domainPatterns?.some((dp) => normalizedDomain && globMatch(`${normalizedDomain} ${row.url ?? ''}`, dp))) {
      hit = true;
    }
    if (c.accountHashes?.some((ah) => recipientAccountHash && ah.toLowerCase() === recipientAccountHash.toLowerCase())) {
      hit = true;
    }
    if (c.typologies?.length && typology !== 'LEGITIMATE' && c.typologies.includes(typology)) {
      hit = true;
    }

    if (hit) {
      const delta = policy.effect === 'BLOCK' ? 35 : 22;
      riskScore += delta;
      if (typology === 'LEGITIMATE') typology = 'MONEY_MULE_RING';
      signals.push({
        id: `pol-${policy.code}-${crypto.randomUUID().slice(0, 4)}`,
        layer: 'POLICY_ENGINE',
        category: 'POLICY_MATCH',
        severity: policy.effect === 'BLOCK' ? 'CRITICAL' : 'HIGH',
        title: `Khớp luật đang hiệu lực [${policy.code}]: ${policy.name}`,
        evidence: `Hiệu lực ${policy.effect} — áp dụng xác định tại Layer 1.`,
        scoreDelta: delta,
        latencyMs: 1,
      });
    }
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
    piiRedactedPreview:
      redactPiiText(row.text) ||
      (normalizedDomain ? `Giao dịch nghi vấn liên quan domain ${normalizedDomain}` : `Giao dịch tới STK ${maskedAccount ?? '***'}`),
    signals,
    source: 'BATCH_IMPORT',
    userReported: false,
  };
}
