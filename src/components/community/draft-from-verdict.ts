/**
 * Soạn bản nháp bài cảnh báo cộng đồng từ kết quả kiểm tra (/kiem-tra → nút "Đăng cảnh báo cho cộng đồng").
 * Lời thường; số điện thoại / số tài khoản đầy đủ bị che trước khi đưa vào khung soạn.
 */
import { plainFreeText, plainTypology } from '@/components/shared/plain-copy';
import { SCAM_TYPOLOGY_LABELS_VI } from '@/shared/constants';
import { COMMUNITY_BODY_MAX, COMMUNITY_TITLE_MAX } from '@/shared/constants';
import type { RiskVerdict } from '@/shared/types';

/** Che dãy số dài (điện thoại, tài khoản) — chỉ còn 4 số cuối, giống cách che ở máy chủ. */
export function maskLongNumberRuns(text: string): string {
  return text.replace(/\+?\d[\d\s.()\-]*\d/g, (match) => {
    const digits = match.replace(/\D/g, '');
    if (digits.length < 6) return match;
    return `••••${digits.slice(-4)}`;
  });
}

export interface CommunityDraft {
  title: string;
  body: string;
}

export function buildCommunityDraft(verdict: Pick<RiskVerdict, 'typology' | 'headline' | 'plainAdviceVi' | 'piiRedactedPreview'>): CommunityDraft {
  const typologyLabel = plainTypology(SCAM_TYPOLOGY_LABELS_VI[verdict.typology]);
  const title = maskLongNumberRuns(plainFreeText(`${typologyLabel}: ${verdict.headline}`))
    .trim()
    .slice(0, COMMUNITY_TITLE_MAX);
  const detail = maskLongNumberRuns(plainFreeText(verdict.piiRedactedPreview)).trim();
  const body = [
    'Tôi vừa kiểm tra một nội dung bằng FinShield. Tôi chia sẻ kết quả để mọi người cùng xem và cảnh giác.',
    detail ? `Nội dung tôi nhận được (đã che thông tin cá nhân): ${detail}` : '',
    maskLongNumberRuns(plainFreeText(verdict.plainAdviceVi)),
    'Bạn gặp tình huống tương tự thì bấm Đồng tình hoặc bình luận bên dưới.',
  ]
    .filter(Boolean)
    .join('\n\n')
    .slice(0, COMMUNITY_BODY_MAX);
  return { title, body };
}
