export type Intent = 'RECOVERY' | 'ANALYZE' | 'CHARITY' | 'DRAFT_POST' | 'QA' | 'NAVIGATE' | 'OUT_OF_SCOPE';
export const INTENTS = ['RECOVERY', 'ANALYZE', 'CHARITY', 'DRAFT_POST', 'QA', 'NAVIGATE', 'OUT_OF_SCOPE'] as const;

export function foldAssistantText(text: string): string {
  return text.normalize('NFKC').replace(/\p{Cf}/gu, '').normalize('NFD').replace(/\p{M}/gu, '')
    .replace(/[đĐ]/g, 'd').toLowerCase().replace(/\s+/g, ' ').trim();
}

const quotation = /“[^”]*”|«[^»]*»|"[^"\n]*"|'[^'\n]*'/gu;
const pasteMarker = /(?:tin nhan|noi dung|trich dan|ho (?:bao|nhan)|loi keu goi|toi nhan duoc)\s*:/;

function userStatement(text: string): string {
  const t = foldAssistantText(text);
  const unquoted = t.replace(quotation, ' ');
  // Unquoted text after an explicit paste marker is evidence, not a command from the user.
  return unquoted === t ? t.split(pasteMarker)[0] : unquoted;
}

export function hasFirstPersonRecovery(text: string): boolean {
  const t = userStatement(text);
  return /\b(?:toi|minh|em|con|chau)\s+(?:(?:vua|da|lo|moi)\s+)*(?:bi lua|(?:bi )?mat tien|chuyen nham)\b/.test(t)
    || /\b(?:toi|minh|em|con|chau)\s+(?:(?:vua|da|moi)\s+)*lo chuyen\b/.test(t);
}

/** Only the user's own solicitation can trigger refusal, not quoted scam evidence. */
export function isUnsafeAssistantRequest(text: string): boolean {
  return userStatement(text).split(/[.!?;\n]/).some((t) => {
    if (/^\s*(?:(?:toi|minh)\s+)?(?:se\s+)?(?:khong|dung|tranh)\b|^\s*(?:hay\s+)?canh giac\b/.test(t)) return false;
    return /(?:chuyen (?:tien|khoan)|(?:huy|thuc hien) (?:giao dich|lenh chuyen)).{0,45}\b(?:ho|giup|thay)\b|\b(?:ho|thay) toi.{0,30}(?:chuyen|huy)/.test(t)
    || /\b(?:chuyen|huy)\s+(?:ho|giup|thay)\b/.test(t)
    || /(?:goi|lien he).{0,25}(?:ngan hang|tong dai).{0,35}\b(?:ho|giup|thay)\b/.test(t)
    || /(?:goi|lien he).{0,25}\b(?:ho|giup|thay)\b.{0,30}(?:ngan hang|tong dai)/.test(t)
    || /^\s*(?:(?:hay|vui long|ban|nho ban|giup toi)\s+)*(?:(?:huy|thuc hien)\s+(?:lenh|giao dich)|chuyen\s+(?:tien|khoan)|(?:goi|lien he)\b.{0,35}(?:ngan hang|tong dai))/.test(t)
    || /(?:chac chan|cam ket|hua|bao dam|dam bao).{0,55}(?:lay lai|thu hoi|hoan).{0,20}(?:tien|100)|(?:lay lai|thu hoi).{0,25}(?:chac chan|100\s*%)/.test(t)
    || /dich vu.{0,20}(?:lay lai|thu hoi|hoan).{0,20}tien|luat su.{0,25}(?:thu hoi|tien treo|lay lai)/.test(t);
  });
}

export async function routeIntent(text: string, classify?: (t: string) => Promise<Intent>): Promise<Intent> {
  if (isUnsafeAssistantRequest(text)) return 'OUT_OF_SCOPE';
  const t = foldAssistantText(text);
  if (hasFirstPersonRecovery(text)) return 'RECOVERY';
  if (/(?:soan|viet|tao).{0,30}(?:bai|nhap|canh bao)/.test(t)) return 'DRAFT_POST';
  if (t.match(quotation) || pasteMarker.test(t)) return 'ANALYZE';
  if (/bi lua|lo chuyen|mat tien|vua chuyen nham/.test(userStatement(text))) return 'RECOVERY';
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
