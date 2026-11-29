import { plainFreeText } from '@/components/shared/plain-copy';

/** Run before moderation/number masking so Unicode email tokens cannot be split into fragments. */
export function stripAssistantEmails(value: string): string {
  return value.slice(0, 8000).replace(/\p{Cf}/gu, '')
    .replace(/[^\s<>"'()[\]{},;:@＠﹫]+[@＠﹫][^\s<>"'()[\]{},;:@＠﹫]+/gu, '[Đã ẩn email]');
}

function containsCredentialLabel(text: string): boolean {
  const folded = text.normalize('NFD').replace(/\p{M}/gu, '').replace(/[đĐ]/g, 'd').toLowerCase();
  const compact = folded.replace(/[^a-z]/g, '');
  // Includes the security-label vocabulary used by psychology/charity detection and recovery.
  return /otp|password|matkhau|passcode|maxacnhan|maxacthuc|makhoiphuc|mabaomat|madangnhap/.test(compact)
    || /\b(?:pin|pwd)\b/.test(folded);
}

function normalizedPrivateText(value: string): string {
  // Emails first; numeric-category masking must also precede NFKC (e.g. Roman numerals).
  return stripAssistantEmails(value).replace(/\p{N}[\p{N}\p{Pd}\p{Zs}.()+/:\-]*/gu, ' [Đã ẩn số] ')
    .normalize('NFKC').replace(/\p{Cf}/gu, '');
}

function stripIdentifiers(text: string): string {
  return stripAssistantEmails(text)
    .replace(/\b[a-z][a-z\d+.-]*:[^\s<>"']*|www\.[^\s<>"']+|\[[^\]\s]*::[^\]\s]*\](?:\/[^\s]*)?|(?:[\p{L}\p{N}-]+\.)+[\p{L}]{2,}(?:\/[^\s]*)?|(?:^|\s)\/{1,2}[^\s]+/giu, ' [Đã ẩn đường dẫn] ')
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

/** Display-only: retain warning context; drop credential values, not the whole generated warning. */
export function sanitizeAssistantDraft(draft: { title: string; body: string }): { title: string; body: string } {
  const title = normalizedPrivateText(draft.title);
  const body = normalizedPrivateText(draft.body).split(/(?<=[.!?;])\s+/u).map((clause) =>
    containsCredentialLabel(clause) && clause.trim() !== knownWarningSentence ? warningSentence : clause).join(' ');
  return { title: plainFreeText(containsCredentialLabel(title) ? warningTitle : stripIdentifiers(title)).slice(0, 120),
    body: plainFreeText(stripIdentifiers(body)).slice(0, 1000) };
}
