import { z } from 'zod';
import { COMMENT_MAX, COMMUNITY_BODY_MAX, COMMUNITY_IMAGE_MAX_CHARS, COMMUNITY_IMAGES_MAX, COMMUNITY_IMAGES_TOTAL_CHARS, COMMUNITY_TITLE_MAX, FEED_SEEN_MAX, MAX_BASE64_CHARS, MAX_BATCH_CSV_ROWS, MAX_SHIELD_IMAGES, MAX_SHIELD_IMAGE_BATCH_CHARS } from './constants';

const RiskLevelEnum = z.enum(['SAFE', 'CAUTION', 'HIGH', 'CRITICAL']);
const ScamTypologyEnum = z.enum([
  'AUTHORITY_IMPERSONATION',
  'INVESTMENT_TASK_SCAM',
  'FAKE_RECEIPT',
  'PHISHING_QR_URL',
  'URGENCY_IMPERSONATION',
  'MONEY_MULE_RING',
  'CHARITY_SCAM',
  'LEGITIMATE',
]);
const ScanChannelEnum = z.enum([
  'UNIVERSAL',
  'TRANSFER',
  'QR_SCAN',
  'CHAT_CHECK',
  'RECEIPT_CHECK',
  'CHARITY_CHECK',
]);
const PolicyEffectEnum = z.enum(['WARN', 'COOLING_OFF', 'REQUIRE_GUARDIAN', 'BLOCK']);
const PolicyStatusEnum = z.enum(['DRAFT_BY_AI', 'ACTIVE', 'REVOKED', 'EXPIRED']);

const UNSAFE_REGEX_CHARS = /[()[\]{}+^$\\|]/;

const SafePatternString = z
  .string()
  .trim()
  .min(1)
  .max(160)
  .refine((val) => !UNSAFE_REGEX_CHARS.test(val), {
    message: 'Pattern must use plain substring or * glob only (no regex metacharacters).',
  })
  .refine((val) => val.replace(/\*/g, '').trim().length >= 2, {
    message: 'Pattern must contain at least 2 non-wildcard characters to prevent catch-all rules.',
  });

const ImageDataUriSchema = z
  .string()
  .max(MAX_BASE64_CHARS, `imageBase64 exceeds max ${MAX_BASE64_CHARS} characters`)
  .refine(
    (val) => /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(val),
    { message: 'imageBase64 must be a valid jpeg/png/webp base64 data URI' },
  );

export const ClientImageMetaSchema = z.object({
  originalBytes: z.number().int().nonnegative(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  mimeType: z.string().min(1).max(64),
  softwareTag: z.string().max(160).optional(),
  wasReencoded: z.boolean(),
  imageSha256: z.string().regex(/^[a-f0-9]{64}$/i).optional(),
});

const AnalyzeRequestFields = z
  .object({
    channel: ScanChannelEnum.default('UNIVERSAL'),
    text: z.string().max(8000).optional(),
    url: z.string().max(2048).optional(),
    qrPayload: z.string().max(2048).optional(),
    amountVnd: z.number().nonnegative().max(100_000_000_000).optional(),
    recipientName: z.string().max(160).optional(),
    recipientAccount: z.string().max(64).optional(),
    bankCode: z.string().max(32).optional(),
    isOnSuspiciousCall: z.boolean().optional(),
    clientSessionId: z.string().max(128).optional(),
    imageBase64: ImageDataUriSchema.optional(),
    clientImageMeta: ClientImageMetaSchema.optional(),
    presetId: z.string().max(64).optional(),
  });

export const AnalyzeRequestSchema = AnalyzeRequestFields.refine(
    (req) =>
      Boolean(
        req.text?.trim() ||
          req.url?.trim() ||
          req.qrPayload?.trim() ||
          req.imageBase64 ||
          req.recipientAccount?.trim(),
      ),
    { message: 'At least one of text, url, qrPayload, recipientAccount, or imageBase64 is required.' },
  );

export const ConsumerAnalyzeRequestSchema = AnalyzeRequestFields.extend({
  images: z.array(z.object({
    imageBase64: ImageDataUriSchema,
    clientImageMeta: ClientImageMetaSchema.optional(),
    qrPayload: z.string().max(2048).optional(),
  })).min(2).max(MAX_SHIELD_IMAGES).optional(),
}).superRefine((req, ctx) => {
  if (!req.images) {
    if (!AnalyzeRequestSchema.safeParse(req).success) ctx.addIssue({ code: 'custom', message: 'Thiếu nội dung cần kiểm tra.' });
    return;
  }
  if (req.imageBase64 || req.clientImageMeta
    || req.images.reduce((total, image) => total + image.imageBase64.length, 0) > MAX_SHIELD_IMAGE_BATCH_CHARS) {
    ctx.addIssue({ code: 'custom', path: ['images'], message: 'Danh sách ảnh không hợp lệ hoặc quá lớn.' });
  }
});

export const PolicyRuleConditionsSchema = z
  .object({
    typologies: z.array(ScamTypologyEnum.exclude(['LEGITIMATE'])).min(1).optional(),
    minAmountVnd: z.number().nonnegative().optional(),
    domainPatterns: z.array(SafePatternString).min(1).optional(),
    accountHashes: z.array(z.string().regex(/^[a-f0-9]{64}$/i)).min(1).optional(),
    bankSuffixPatterns: z.array(SafePatternString).min(1).optional(),
    keywords: z.array(SafePatternString).min(1).optional(),
    imageHashes: z.array(z.string().regex(/^[a-f0-9]{64}$/i)).min(1).optional(),
    requireOnCall: z.boolean().optional(),
  })
  .refine(
    (c) =>
      Boolean(
        c.typologies?.length ||
          c.domainPatterns?.length ||
          c.accountHashes?.length ||
          c.bankSuffixPatterns?.length ||
          c.keywords?.length ||
          c.imageHashes?.length,
      ),
    {
      message:
        'Policy conditions must include at least one identifying matcher (typologies, domainPatterns, accountHashes, bankSuffixPatterns, keywords, or imageHashes).',
    },
  );

export const PolicyRuleASTSchema = z.object({
  id: z.string().min(1).max(128),
  code: z.string().min(2).max(64),
  name: z.string().min(2).max(160),
  description: z.string().min(2).max(500),
  effect: PolicyEffectEnum,
  conditions: PolicyRuleConditionsSchema,
  status: PolicyStatusEnum,
  isProtected: z.boolean().optional(),
  expiresAt: z.string().datetime({ offset: true }).nullable().optional(),
  createdByAgent: z.boolean(),
  approvedByHuman: z.string().max(120).optional(),
  estimatedImpact: z
    .object({
      caughtScams: z.number().int().nonnegative(),
      falsePositives: z.number().int().nonnegative(),
    })
    .optional(),
  createdAt: z.string().datetime({ offset: true }),
});

export const GuardianCreateSchema = z.object({
  alertId: z.string().min(1).max(128),
  senderAlias: z.string().trim().min(1).max(80),
  guardianName: z.string().trim().min(1).max(80),
  amountVnd: z.number().nonnegative().max(100_000_000_000),
  riskSummary: z.string().trim().min(3).max(500),
});

export const GuardianRespondSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED_STOP_TRANSFER']),
});

export const ReportEscalateSchema = z.object({
  verdictId: z.string().trim().min(1).max(128),
});

export const CommunityDeviceIdSchema = z.string().regex(/^[A-Za-z0-9-]{16,64}$/);
const CommunityQuickReplyEnum = z.enum(['SAME_CALL', 'SAME_MESSAGE', 'ALMOST_LOST', 'LOST_MONEY', 'THANKS']);
const CommunityTextSchema = (max: number) => z.string().trim().min(1).max(max)
  .refine((value) => !value.includes('\0') && value.replace(/\p{Cf}/gu, '').trim().length > 0);

export const CommunityFeedSchema = z.object({
  deviceId: CommunityDeviceIdSchema,
  group: z.enum(['STUDENT', 'WORKER', 'SENIOR', 'ONLINE_SELLER']).optional(),
  interests: z.array(ScamTypologyEnum).optional(),
  seen: z.preprocess(
    (value) => Array.isArray(value) ? value.slice(0, FEED_SEEN_MAX) : value,
    z.array(z.string().max(128)),
  ).optional(),
});

export const CommunityPostSchema = z.object({
  deviceId: CommunityDeviceIdSchema,
  title: CommunityTextSchema(COMMUNITY_TITLE_MAX),
  body: CommunityTextSchema(COMMUNITY_BODY_MAX),
  typology: ScamTypologyEnum,
  account: z.string().trim().max(64).optional(),
  url: z.string().trim().max(2048).optional(),
  sourceVerdictId: z.string().uuid().or(z.string().regex(/^vrd-[a-z0-9]{8}$/)).optional(),
  severity: z.enum(['DISCUSSION', 'WARNING', 'SERIOUS']).default('WARNING'),
  // JPEG đã nén ở máy (≤1280px); server kiểm lại magic bytes.
  images: z.array(z.string().max(COMMUNITY_IMAGE_MAX_CHARS)
    .regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/)).max(COMMUNITY_IMAGES_MAX)
    .refine((a) => a.reduce((n, u) => n + u.length, 0) <= COMMUNITY_IMAGES_TOTAL_CHARS, 'Ảnh quá nặng').optional(),
});

export const CommunityFlagSchema = z.object({
  deviceId: CommunityDeviceIdSchema,
  reason: z.enum(['FALSE_INFO', 'PERSONAL_DATA', 'ABUSE', 'SPAM', 'OTHER']),
});

export const CommunityReportSchema = z.object({
  deviceId: CommunityDeviceIdSchema,
  kind: z.union([z.literal('AGREE'), CommunityQuickReplyEnum]),
});

export const CommunityCommentSchema = z.object({
  deviceId: CommunityDeviceIdSchema,
  body: CommunityTextSchema(COMMENT_MAX).optional(),
  quickReply: CommunityQuickReplyEnum.optional(),
  /** Trả lời bình luận này; chỉ đi với body. */
  parentId: z.string().min(1).max(128).optional(),
}).refine(({ body, quickReply, parentId }) => Boolean(body) !== Boolean(quickReply) && !(parentId && quickReply));

export const CommunityReactionSchema = z.object({
  deviceId: CommunityDeviceIdSchema,
  emoji: z.enum(['LIKE', 'LOVE', 'WOW', 'SAD', 'ANGRY', 'PRAY']),
});

export const BatchAlertRowSchema = z.object({
  text: z.string().max(4000).optional(),
  url: z.string().max(2048).optional(),
  amountVnd: z.number().nonnegative().optional(),
  recipientAccount: z.string().max(64).optional(),
  bankCode: z.string().max(32).optional(),
  deviceId: z.string().max(128).optional(),
  accountAgeDays: z.number().int().nonnegative().optional(),
  isOnSuspiciousCall: z.boolean().optional(),
});

export const BatchAlertsSchema = z.object({
  rows: z.array(BatchAlertRowSchema).min(1).max(MAX_BATCH_CSV_ROWS),
});

export const OpsInvestigateSchema = z.object({
  alertId: z.string().trim().min(1).max(128),
});

export const PolicyDecisionSchema = z.object({
  policyId: z.string().trim().min(1).max(128),
  action: z.enum(['APPROVE', 'REVOKE']),
  analystName: z.string().trim().min(1).max(80),
  overrideEffect: PolicyEffectEnum.optional(),
  overrideMinAmountVnd: z.number().nonnegative().optional(),
});

export { RiskLevelEnum, ScamTypologyEnum, ScanChannelEnum, PolicyEffectEnum, PolicyStatusEnum };
