import { normalizeDomain } from '@/lib/db/batch-scorer';
import { normalizeAccountOnlyKey, redactPii } from '@/lib/detectors/pii-redactor';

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
// Without the i flag: \p{Lu} and \p{Ll} stay case-sensitive (the i flag would case-fold them).
const lowercaseSurname = String.raw`(?:nguyễn|trần|lê|phạm|hoàng|huỳnh|phan|vũ|võ|đặng|bùi|đỗ|hồ|ngô|dương|lý|đinh|trịnh|đoàn|mai|trương|đào|cao|lưu)`;
const nameWordStop = String.raw`(?:đã|đang|sẽ|vừa|bị|và|ở|tại|thì|mà|là|có|được|không|chưa|rồi|nữa|đâu|đó|này|ấy|kia|vậy|nhé|ạ|ơi|nói|bảo|kêu|đòi|gọi|cho|nhận|chuyển|gửi|hẹn|gặp|muốn|cần|phải|nên|vẫn|cũng|chỉ|mới|lại|đi|đến|về|ra|vào|lên|xuống|người|tiền)`;
const nameSpanLower = String.raw`${lowercaseSurname}(?:[ \t]+(?!${nameWordStop}(?!\p{L}))\p{Ll}+){1,3}`;
// Lowercase names are masked only after an explicit naming cue; a bare pronoun is left for the AI layer.
const introducedName = new RegExp(
  String.raw`(?<!\p{L})((?:[Hh]ọ[ \t]+tên|[Tt]ên(?:[ \t]+(?:tôi|mình|em|nó|thật))?[ \t]+là|[Tt]ự[ \t]+xưng[ \t]+là|[Xx]ưng[ \t]+là|[Cc]hủ tài khoản là|[Nn]gười nhận là|[Tt]in nhắn của)[ \t]+)` +
  nameSpanLower,
  'gu',
);
// A capitalized name-like span right after a pronoun is masked; lowercase prose stays intact.
const cuedName = new RegExp(
  String.raw`(?<!\p{L})((?:[Aa]nh|[Cc]hị|[Ôô]ng|[Bb]à|[Ee]m|[Cc]ô|[Cc]hú)[ \t]+)\p{Lu}\p{Ll}*(?:[ \t]+\p{Lu}\p{Ll}*){0,2}`,
  'gu',
);
const houseNumber = String.raw`(?:số[ \t]+)?\d+[a-z]?(?:[/-]\d+[a-z]?)*`;
const streetLabel = String.raw`[Nn]gõ|[Nn]gách|[Hh]ẻm|[Kk]iệt|[Pp]hố|[Qq]uốc lộ|[Tt]ỉnh lộ|[Đđ]ường(?![ \t]+(?:dẫn|link|dây|truyền)(?!\p{L}))`;
// A street introduced by a number or location cue can include unmarked comma-separated parts.
const streetAddress = new RegExp(
  String.raw`(?<![\p{L}\d])(?:${houseNumber}|[ởỞ]|[Tt]ại)[ \t]+(?:${streetLabel})[ \t]+[^.;!?\r\n]+`,
  'gu',
);
const addressCode = String.raw`(?:\d+[a-zA-Z]?(?:[/-]\d+[a-zA-Z]?)*|[A-Z]-?\d*(?:[/-][A-Z\d]+)*)`;
const addressLabel = [
  String.raw`[Cc]hung cư|[Cc]ăn hộ|[Ss]ố nhà|[Pp]hường|[Qq]uận|[Hh]uyện`,
  streetLabel,
  String.raw`[Ll]ô(?![ \t]+hàng(?!\p{L}))|[Cc]ăn|[Tt]òa|[Tt]oà|[Bb]lock|[Tt]ầng|[Xx]ã|[Ss]ố`,
  String.raw`[Pp]hòng(?![ \t]+(?:chống|tránh|ngừa)(?!\p{L}))`,
].join('|');
// Only a dedicated label plus a number/code or a capitalized name is masked, never common words
// like "mạng xã hội", "tòa án", "đề phòng", "văn phòng" or "block số". A code must stand alone
// (no letter/digit right after) so the first letter of a proper name never matches it.
const properName = String.raw`\p{Lu}[\p{L}\d]*(?:[ \t]+(?:\p{Lu}[\p{L}\d]*|\d[\p{L}\d]*)){0,2}`;
const residentialAddress = new RegExp(
  String.raw`(?<![\p{L}\d])(?:${addressLabel})[ \t]+(?:${addressCode}(?![\p{L}\d])|${properName})`,
  'gu',
);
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
    .replace(residentialAddress, '***')
    .replace(unlabelledAddress, '$1***')
    .replace(introducedName, '***')
    .replace(nameInProse, '***')
    .replace(cuedName, '$1***')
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
  const account = normalizeAccountOnlyKey(input.account);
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
  // Replace the prose when a flag has no location. The evidence domain passed its own check above.
  return {
    title: unlocatedPii && title ? privateText : title,
    body: unlocatedPii && body ? privateText : body,
    status: aiFlags.length ? 'PENDING_REVIEW' : 'UNVERIFIED',
    aiFlags,
    maskedAccount,
    clusterKey: recipientAccountHash ?? domainNormalized,
    domainNormalized,
  };
}

export async function moderateComment(
  body: string,
  deps: ModerationDeps,
): Promise<Omit<ModerationResult, 'status'> & { status: 'VISIBLE' | 'PENDING_REVIEW' }> {
  const result = await moderatePost({ title: '', body }, deps);
  return { ...result, status: result.status === 'UNVERIFIED' ? 'VISIBLE' : 'PENDING_REVIEW' };
}
