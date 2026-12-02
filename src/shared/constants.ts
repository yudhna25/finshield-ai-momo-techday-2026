import type { RiskLevel, ScamTypology } from './types';

export const MAX_CLIENT_IMAGE_BYTES = 1_572_864; // 1.5 MB
export const MAX_CLIENT_IMAGE_DIMENSION = 1600;
export const MAX_BASE64_CHARS = 2_200_000;
export const MAX_SHIELD_IMAGES = 10;
export const MAX_SHIELD_IMAGE_BATCH_CHARS = 3_600_000;
export const MAX_SHIELD_BATCH_IMAGE_BYTES = 260_000;
export const MAX_BATCH_CSV_ROWS = 100;
export const DEMO_POLICY_TTL_HOURS = 6;
export const GUARDIAN_TOKEN_TTL_MINUTES = 30;
export const RISK_AUTO_SIGNAL_THRESHOLD = 50;
export const API_V1_RATE_LIMIT_PER_MIN = 20;
export const DEEPSEEK_CALL_TIMEOUT_MS = 12_000;
export const DEFAULT_SANDBOX_API_KEY = 'fs_live_demo_momo2026_finshield';

export const COMMUNITY_TITLE_MAX = 120;
export const COMMUNITY_BODY_MAX = 1000;
export const COMMUNITY_IMAGES_MAX = 30;
/** ~290 KB JPEG mỗi ảnh sau khi base64; khớp CHECK trong migration 006. */
export const COMMUNITY_IMAGE_MAX_CHARS = 400_000;
/** Tổng ảnh một bài: thân yêu cầu trên Vercel tối đa 4,5 MB, nhiều ảnh thì máy nén nhỏ lại cho vừa. */
export const COMMUNITY_IMAGES_TOTAL_CHARS = 3_600_000;
/** Đủ số máy báo cáo vi phạm thì bài tự về "Chờ duyệt". */
export const COMMUNITY_FLAG_HOLD_THRESHOLD = 5;
export const COMMENT_MAX = 300;
export const SUMMARY_MIN_COMMENTS = 5;
export const SUMMARY_REFRESH_STEP = 5;
export const FEED_WINDOW_DAYS = 30;
export const FEED_SEEN_MAX = 200;

export const SCAM_TYPOLOGY_LABELS_VI: Record<ScamTypology, string> = {
  AUTHORITY_IMPERSONATION: 'Giả danh Công an / VNeID / Cơ quan chức năng',
  INVESTMENT_TASK_SCAM: 'Việc nhẹ lương cao / Đầu tư tài chính ảo',
  FAKE_RECEIPT: 'Bill chuyển khoản / Biên lai ví giả mạo',
  PHISHING_QR_URL: 'Quishing: Mã QR / Đường link giả thương hiệu',
  URGENCY_IMPERSONATION: 'Giả danh Shipper / Tổng đài / Người quen hối chuyển gấp',
  MONEY_MULE_RING: 'Chùm tài khoản Mule / Chiếm đoạt tài khoản',
  CHARITY_SCAM: 'Lừa đảo quyên góp / từ thiện',
  LEGITIMATE: 'Giao dịch bình thường',
};

export const RISK_LEVEL_LABELS_VI: Record<RiskLevel, string> = {
  SAFE: 'An toàn',
  CAUTION: 'Cần thận trọng',
  HIGH: 'Nguy cơ cao',
  CRITICAL: 'Rất nguy hiểm',
};
