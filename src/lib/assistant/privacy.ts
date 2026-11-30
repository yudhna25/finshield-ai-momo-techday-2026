import { plainFreeText } from '@/components/shared/plain-copy';

/** Run before moderation/number masking so Unicode email tokens cannot be split into fragments. */
export function stripAssistantEmails(value: string): string {
  return value.slice(0, 8000).replace(/\p{Cf}/gu, '')
    .replace(/[^\s<>"'()[\]{},;:@＠﹫]+[@＠﹫][^\s<>"'()[\]{},;:@＠﹫]+/gu, '[Đã ẩn email]');
}

/** Whole tokens must disappear before moderation or numeric masking can split their private suffixes. */
export function stripAssistantPrivateTokens(value: string): string {
  // Normalize only for recognition, then discard the whole original token. This
  // keeps compatibility schemes intact until removal, without turning numeric
  // identifiers such as Roman numerals into ordinary letters before number masking.
  return stripAssistantEmails(value).replace(/\S+/gu, token => {
    const canonical = token.normalize('NFKC');
    const privateToken = /(?<![\p{L}\p{N}])[a-z][a-z\d+.-]*:\S|www\.|\[[^\]\s]*::[^\]\s]*\]|(?:[\p{L}\p{N}-]+\.)+[\p{L}]{2,}|(?:\d{1,3}\.){3}\d{1,3}(?:[/:#?]|$)|^(?:[('"«]*)(?:\/{1,2})/iu;
    return privateToken.test(canonical)
      ? `${canonical.match(/^(?:tk|stk|kh):/i)?.[0] ?? ''} [Đã ẩn đường dẫn] `
      : token;
  });
}

function containsCredentialLabel(text: string): boolean {
  const folded = text.normalize('NFKC').replace(/\p{Cf}/gu, '').normalize('NFD').replace(/\p{M}/gu, '').replace(/[đĐ]/g, 'd').toLowerCase();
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
  // A URI-looking credential (password:first second) must be recognized while
  // its label and all value words are still present, before any lossy filtering.
  const source = value.slice(0, 8000);
  const projected = containsCredentialLabel(source) ? '[Đã ẩn nội dung có thông tin bảo mật]'
    : stripIdentifiers(normalizedPrivateText(source));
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
  // Both names and URI tokens can consume a credential cue. Resolve credential
  // spans from raw input first; only then mask other fields and normalize them.
  const title = containsCredentialLabel(draft.title) ? warningTitle : normalizedPrivateText(maskDraftNameLabels(draft.title));
  const body = normalizedPrivateText(maskDraftNameLabels(redactDraftCredentials(draft.body.slice(0, 8000))));
  return { title: plainFreeText(containsCredentialLabel(title) ? warningTitle : stripIdentifiers(title)).slice(0, 120),
    body: plainFreeText(stripIdentifiers(body)).slice(0, 1000) };
}
