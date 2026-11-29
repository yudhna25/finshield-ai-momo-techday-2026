import { plainFreeText } from '@/components/shared/plain-copy';

/** Browser-safe defense shared by provider projections and draft preview/prefill. */
export function maskAssistantPrivateText(value: string, limit = 1200): string {
  // NFKC turns some Unicode numbers (e.g. Roman numerals) into letters, losing their category.
  const text = value.slice(0, 8000).replace(/\p{N}[\p{N}\p{Pd}\p{Zs}.()+/:\-]*/gu, ' [Đã ẩn số] ')
    .normalize('NFKC').replace(/\p{Cf}/gu, '');
  const folded = text.normalize('NFD').replace(/\p{M}/gu, '').replace(/[đĐ]/g, 'd').toLowerCase();
  const compact = folded.replace(/[^a-z]/g, '');
  if (/otp|password|matkhau|passcode|maxacnhan|mabaomat|madangnhap/.test(compact) || /\b(?:pin|pwd)\b/.test(folded)) {
    return '[Đã ẩn nội dung có thông tin bảo mật]';
  }
  return text
    .replace(/[^\s<>"']+@[^\s<>"']+/gu, '[Đã ẩn email]')
    .replace(/(?:[a-z][a-z\d+.-]*:\/\/|www\.)[^\s<>"']+|\[[^\]\s]*::[^\]\s]*\](?:\/[^\s]*)?|(?:[\p{L}\p{N}-]+\.)+[\p{L}]{2,}(?:\/[^\s]*)?|(?:^|\s)\/{1,2}[^\s]+/giu, ' [Đã ẩn đường dẫn] ')
    // Remove every numeric identifier, including short codes, Unicode digits and all dash forms.
    .replace(/\p{N}[\p{N}\p{Pd}\p{Zs}.()+/:\-]*/gu, ' [Đã ẩn số] ')
    .replace(/\s+/g, ' ').trim().slice(0, limit);
}

export function sanitizeAssistantDraft(draft: { title: string; body: string }): { title: string; body: string } {
  return { title: plainFreeText(maskAssistantPrivateText(draft.title, 120)).slice(0, 120),
    body: plainFreeText(maskAssistantPrivateText(draft.body, 1000)).slice(0, 1000) };
}
