import { normalizeDomain } from '@/lib/db/batch-scorer';
import { redactPii } from '@/lib/detectors/pii-redactor';

export type ModerationResult = {
  title: string;
  body: string;
  status: 'UNVERIFIED' | 'PENDING_REVIEW';
  aiFlags: string[];
  maskedAccount?: string;
  clusterKey?: string;
  domainNormalized?: string;
};

type ModerationDeps = {
  hmacSecret: string;
  classify?: (text: string) => Promise<{ flags: string[] }>;
};

const flagsForReview = new Set(['REAL_NAME', 'FULL_PHONE', 'INSULT', 'ACCUSATION_NO_EVIDENCE', 'OFF_TOPIC']);
const groupedNumber = /\+?\d(?:(?:[\s.()–—·-]*|,)\d){7,}/g;
const groupedNumberInHost = /\d(?:[.-]*\d){7,}/;
const nameInProse = /(?<!\p{L})(?:Nguyễn|Trần|Lê|Phạm|Hoàng|Huỳnh|Phan|Vũ|Võ|Đặng|Bùi|Đỗ|Hồ|Ngô|Dương|Lý|Đinh|Trịnh|Đoàn|Mai|Trương|Đào|Cao|Lưu)[ \t]+(?:\p{Lu}\p{L}+[ \t]+){0,2}\p{Lu}\p{L}+(?!\p{L})/gu;
const introducedName = /(?<!\p{L})(?:tên là|họ tên là|chủ tài khoản là|người nhận là)[ \t]+[^.,;!?\n]+/giu;
const streetAddress = /(?<![\p{L}\d])(?:(?:số[ \t]+)?\d+[a-z]?(?:[/-]\d+[a-z]?)*[ \t]+|(?:ở|tại)[ \t]+)(?:đường|phố|ngõ|hẻm|ngách|kiệt|quốc lộ|tỉnh lộ)[ \t]+[^.;!?\n]+/giu;
const unlabelledAddress = /((?<!\p{L})(?:[Ởở]|[Tt]ại|[Ss]ố)[ \t]+)\d+[a-zA-Z]?(?:[/-]\d+[a-zA-Z]?)*[ \t]+\p{Lu}[^.;!?\n]*/gu;
const privateText = '[Đã ẩn thông tin cá nhân]';

function publicDomain(url?: string): string | undefined {
  const domain = normalizeDomain(url);
  return domain && !groupedNumberInHost.test(domain) ? domain : undefined;
}

function maskText(text: string, hmacSecret: string, account?: string): string {
  let sanitized = text
    .replace(/\p{Cf}/gu, '')
    .normalize('NFC')
    .replace(/[０-９]/g, (digit) => digit.normalize('NFKC'))
    .replace(/(?:https?:\/\/|www\.)[^\s<>"']+|(?<![\w.@])(?:[a-z\d-]+\.)+[a-z][a-z\d-]*[/?#][^\s<>"']*/gi,
      (url) => publicDomain(url) ?? '***')
    .replace(/[a-z\d._%+-]+@[a-z\d.-]+\.[a-z]{2,}/gi, '***')
    .replace(/(?:họ\s*tên|tên\s*kh|chủ\s*(?:tk|tài khoản)|địa\s*chỉ|cmnd|cccd)\s*[:–—-]\s*[^,;\n]+/gi, '***')
    .replace(streetAddress, '***')
    .replace(unlabelledAddress, '$1***')
    .replace(introducedName, '***')
    .replace(nameInProse, '***')
    .replace(groupedNumber, (value) => {
      const digits = value.replace(/\D/g, '');
      if (/^(?:0|84)[35789]\d{8}$/.test(digits)) return '[Ẩn số]';
      return redactPii({ recipientAccount: digits }, hmacSecret).maskedAccount ?? '***';
    });
  if (account && account.length < 8) {
    const shortAccount = account.split('').join('[\\s.()–—·,-]*');
    sanitized = sanitized.replace(new RegExp(`(?<![\\d*])${shortAccount}(?!\\d)`, 'g'), '***');
  }
  return sanitized.trim();
}

async function classifyText(text: string, classify: ModerationDeps['classify']): Promise<string[]> {
  if (!classify) return ['AI_UNAVAILABLE'];
  try {
    const { flags } = await classify(text);
    if (!Array.isArray(flags) || flags.some((flag) => !flagsForReview.has(flag))) return ['AI_UNAVAILABLE'];
    return flags;
  } catch {
    return ['AI_UNAVAILABLE'];
  }
}

export async function moderatePost(
  input: { title: string; body: string; account?: string; url?: string },
  deps: ModerationDeps,
): Promise<ModerationResult> {
  const normalizedAccount = input.account?.normalize('NFKC').replace(/[\s.()–—·,\p{Cf}-]+/gu, '');
  const account = normalizedAccount && /^\d+$/.test(normalizedAccount) ? normalizedAccount : undefined;
  const { maskedAccount, recipientAccountHash } = redactPii({ recipientAccount: account }, deps.hmacSecret);
  const domainNormalized = publicDomain(input.url);
  const title = maskText(input.title, deps.hmacSecret, account);
  const body = maskText(input.body, deps.hmacSecret, account);
  const moderationText = [
    title,
    body,
    domainNormalized ? `Tên miền: ${domainNormalized}` : null,
    maskedAccount ? `Tài khoản đã che: ${maskedAccount}` : null,
  ].filter(Boolean).join('\n');
  const aiFlags = await classifyText(moderationText, deps.classify);
  const unlocatedPii = aiFlags.includes('REAL_NAME') || aiFlags.includes('FULL_PHONE');
  // The classifier returns flags without locations, so any submitted field could contain the flagged text.
  const safeDomain = unlocatedPii ? undefined : domainNormalized;
  return {
    title: unlocatedPii && title ? privateText : title,
    body: unlocatedPii && body ? privateText : body,
    status: aiFlags.length ? 'PENDING_REVIEW' : 'UNVERIFIED',
    aiFlags,
    maskedAccount,
    clusterKey: recipientAccountHash ?? safeDomain,
    domainNormalized: safeDomain,
  };
}

export async function moderateComment(
  body: string,
  deps: ModerationDeps,
): Promise<Omit<ModerationResult, 'status'> & { status: 'VISIBLE' | 'PENDING_REVIEW' }> {
  const result = await moderatePost({ title: '', body }, deps);
  return { ...result, status: result.status === 'UNVERIFIED' ? 'VISIBLE' : 'PENDING_REVIEW' };
}
