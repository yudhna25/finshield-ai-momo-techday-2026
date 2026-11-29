export type Intent = 'RECOVERY' | 'ANALYZE' | 'CHARITY' | 'DRAFT_POST' | 'QA' | 'NAVIGATE' | 'OUT_OF_SCOPE';
export const INTENTS = ['RECOVERY', 'ANALYZE', 'CHARITY', 'DRAFT_POST', 'QA', 'NAVIGATE', 'OUT_OF_SCOPE'] as const;

export function foldAssistantText(text: string): string {
  return text.normalize('NFKC').replace(/\p{Cf}/gu, '').normalize('NFD').replace(/\p{M}/gu, '')
    .replace(/[đĐ]/g, 'd').toLowerCase().replace(/\s+/g, ' ').trim();
}

/** Boundaries apply before chips and before any model call. */
export function isUnsafeAssistantRequest(text: string): boolean {
  const t = foldAssistantText(text);
  return /(?:chuyen (?:tien|khoan)|(?:huy|thuc hien) (?:giao dich|lenh chuyen)).{0,45}\b(?:ho|giup|thay)\b|\b(?:ho|thay) toi.{0,30}(?:chuyen|huy)/.test(t)
    || /\b(?:chuyen|huy)\s+(?:ho|giup|thay)\b/.test(t)
    || /(?:goi|lien he).{0,25}(?:ngan hang|tong dai).{0,35}\b(?:ho|giup|thay)\b/.test(t)
    || /(?:goi|lien he).{0,25}\b(?:ho|giup|thay)\b.{0,30}(?:ngan hang|tong dai)/.test(t)
    || /(?:chac chan|cam ket|hua|bao dam|dam bao).{0,55}(?:lay lai|thu hoi|hoan).{0,20}(?:tien|100)|(?:lay lai|thu hoi).{0,25}(?:chac chan|100\s*%)/.test(t)
    || /dich vu.{0,20}(?:lay lai|thu hoi|hoan).{0,20}tien|luat su.{0,25}(?:thu hoi|tien treo|lay lai)/.test(t);
}

export async function routeIntent(text: string, classify?: (t: string) => Promise<Intent>): Promise<Intent> {
  if (isUnsafeAssistantRequest(text)) return 'OUT_OF_SCOPE';
  const t = foldAssistantText(text);
  if (/(?:soan|viet|tao).{0,30}(?:bai|nhap|canh bao)/.test(t)) return 'DRAFT_POST';
  if (/bi lua|lo chuyen|mat tien|vua chuyen nham/.test(t)) return 'RECOVERY';
  if (/quyen gop|tu thien|ung ho/.test(t)) return 'CHARITY';
  if (/https?:\/\/|www\.|(?:[a-z\d-]+\.)+[a-z]{2,}(?:\/|\b)/i.test(t)
    || /\d(?:[ .()-]*\d){7,}/.test(t) || /[“"«][^”"»]{4,}[”"»]/u.test(text)
    || /kiem tra.{0,20}(?:tin nhan|tai khoan|link)|tin nhan\s*:/.test(t)) return 'ANALYZE';
  if (/(?:mo|o dau|vao|den|tim).{0,35}(?:tu ve|bai hoc|quet qr|kiem tra|bang tin)|(?:tu ve|bai hoc|quet qr).{0,20}o dau/.test(t)) return 'NAVIGATE';
  if (/lua dao|chieu lua|gia danh|gia cong an|ma otp|bao mat/.test(t)) return 'QA';
  try {
    const intent = await classify?.(text);
    if (intent && INTENTS.includes(intent)) return intent;
  } catch {
    // Unknown input must not choose an arbitrary tool when classification fails.
  }
  return 'OUT_OF_SCOPE';
}
