import { plainFreeText } from '@/components/shared/plain-copy';

/** Run before moderation/number masking so Unicode email tokens cannot be split into fragments. */
export function stripAssistantEmails(value: string): string {
  return value.slice(0, 8000).replace(/\p{Cf}/gu, '')
    .replace(/[^\s<>"'()[\]{},;:@＠﹫]+[@＠﹫][^\s<>"'()[\]{},;:@＠﹫]+/gu, '[Đã ẩn email]');
}

/** Whole tokens must disappear before moderation or numeric masking can split their private suffixes. */
export function stripAssistantPrivateTokens(value: string): string {
  // Retain only a PII label cue for community masking; every matched URI payload is removed.
  return stripAssistantEmails(value)
    .replace(/(?<![\p{L}\p{N}])[a-zａ-ｚ][a-zａ-ｚ\p{N}+＋.．－-]*[:：][^\s<>"']+|www\.[^\s<>"']+|\[[^\]\s]*::[^\]\s]*\](?:\/[^\s]*)?|(?:[\p{L}\p{N}-]+\.)+[\p{L}]{2,}(?:\/[^\s]*)?|(?:^|\s)\/{1,2}[^\s]+/giu,
      (token) => `${token.normalize('NFKC').match(/^(?:tk|stk|kh):/i)?.[0] ?? ''} [Đã ẩn đường dẫn] `);
}

function containsCredentialLabel(text: string): boolean {
  const folded = text.normalize('NFKC').normalize('NFD').replace(/\p{M}/gu, '').replace(/[đĐ]/g, 'd').toLowerCase();
  const compact = folded.replace(/[^a-z]/g, '');
  // Includes the security-label vocabulary used by psychology/charity detection and recovery.
  return /otp|password|matkhau|passcode|maxacnhan|maxacthuc|maxacminh|makhoiphuc|mabaomat|madangnhap/.test(compact)
    || /\b(?:pin|pwd)\b/.test(folded);
}

function normalizedPrivateText(value: string): string {
  // Whole contact tokens first; numeric-category masking must still precede NFKC (Roman numerals).
  return stripAssistantPrivateTokens(value).replace(/\p{N}[\p{N}\p{Pd}\p{Zs}.()+/:\-]*/gu, ' [Đã ẩn số] ')
    .normalize('NFKC').replace(/\p{Cf}/gu, '');
}

function stripIdentifiers(text: string): string {
  return stripAssistantPrivateTokens(text)
    .replace(/\p{N}[\p{N}\p{Pd}\p{Zs}.()+/:\-]*/gu, ' [Đã ẩn số] ')
    .replace(/\s+/g, ' ').trim();
}

/** Provider-only: credential-bearing content is omitted wholesale, including reference snippets. */
export function maskAssistantPrivateText(value: string, limit = 1200): string {
  const text = normalizedPrivateText(value);
  const projected = containsCredentialLabel(text) ? '[Đã ẩn nội dung có thông tin bảo mật]' : stripIdentifiers(text);
  return projected.slice(0, Math.max(0, Math.min(1200, limit)));
}

const warningTitle = 'Cảnh báo chiêu hỏi mã OTP hoặc mật khẩu';
const warningSentence = 'Không chia sẻ mã xác nhận hoặc mật khẩu với người lạ.';
// Exact app-owned warning copy has no credential value; no client-supplied trust flag is used.
const knownWarningSentence = 'Đối tượng tìm cách hỏi mã OTP hoặc mật khẩu đăng nhập.';

function maskDraftNameLabels(value: string): string {
  // Also runs in the browser, where community moderation (and its server imports) is unavailable.
  // Retain the original label until its entire value has been masked, including unspaced colons.
  return value.slice(0, 8000).replace(/\p{Cf}/gu, '').normalize('NFC')
    .replace(/(?:họ\s*tên|tên\s*kh|chủ\s*(?:tk|tài khoản)|địa\s*chỉ|cmnd|cccd)\s*[:：–—-]\s*[^,;\n]+/gi, '[Đã ẩn thông tin cá nhân]');
}

function redactDraftCredentials(value: string): string {
  const kept: string[] = [];
  for (const clause of value.split(/(?<=[.!?;])\s+/u)) {
    if (containsCredentialLabel(clause) && ![knownWarningSentence, warningSentence].includes(clause.trim())) {
      // A value can follow the label across punctuation/newlines. No later free text is proven safe.
      kept.push(warningSentence);
      break;
    }
    kept.push(clause);
  }
  return kept.join(' ');
}

/** Display-only: retain warning context; drop credential values, not the whole generated warning. */
export function sanitizeAssistantDraft(draft: { title: string; body: string }): { title: string; body: string } {
  const title = normalizedPrivateText(maskDraftNameLabels(draft.title));
  const body = normalizedPrivateText(redactDraftCredentials(maskDraftNameLabels(draft.body)));
  return { title: plainFreeText(containsCredentialLabel(title) ? warningTitle : stripIdentifiers(title)).slice(0, 120),
    body: plainFreeText(stripIdentifiers(body)).slice(0, 1000) };
}
