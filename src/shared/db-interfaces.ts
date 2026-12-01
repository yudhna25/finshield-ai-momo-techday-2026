import type {
  AlertSource,
  AuditLogEntry,
  CommentReaction,
  CommunityPost,
  EvalRunSummary,
  FlagReason,
  ForensicsSignal,
  GuardianApprovalRequest,
  GuardianDecisionStatus,
  OpsInvestigationResult,
  PolicyEffect,
  PolicyRuleAST,
  PostComment,
  PostStatus,
  PostSummary,
  QuickReplyCode,
  RejectReason,
  RiskLevel,
  ScamAlertRecord,
  ScamPatternRecord,
  ScamTypology,
} from './types';

/**
 * Lỗi miền dùng chung giữa các route. Next.js đóng gói mỗi route thành bundle riêng nên lớp lỗi bị nhân bản,
 * còn repo được cache trên `globalThis` (tạo bởi route chạy đầu tiên) ném lỗi bằng bản lớp của bundle khác —
 * `instanceof` theo danh tính lớp sẽ sai (409 thành 500). Vì vậy nhận diện theo `name`.
 */
function matchesErrorName(value: unknown, name: string): boolean {
  return value instanceof Error && value.name === name;
}

export class ProtectedPolicyError extends Error {
  static [Symbol.hasInstance](value: unknown): boolean {
    return matchesErrorName(value, 'ProtectedPolicyError');
  }

  constructor(id: string) {
    super(`Policy ${id} is protected and cannot be revoked.`);
    this.name = 'ProtectedPolicyError';
  }
}

export class GuardianAlreadyRespondedError extends Error {
  static [Symbol.hasInstance](value: unknown): boolean {
    return matchesErrorName(value, 'GuardianAlreadyRespondedError');
  }

  constructor() {
    super('Guardian request has already been answered.');
    this.name = 'GuardianAlreadyRespondedError';
  }
}

export class GuardianExpiredError extends Error {
  static [Symbol.hasInstance](value: unknown): boolean {
    return matchesErrorName(value, 'GuardianExpiredError');
  }

  constructor() {
    super('Guardian request has expired.');
    this.name = 'GuardianExpiredError';
  }
}

export class GuardianNotFoundError extends Error {
  static [Symbol.hasInstance](value: unknown): boolean {
    return matchesErrorName(value, 'GuardianNotFoundError');
  }

  constructor(token?: string) {
    super(token ? `Guardian token ${token.slice(0, 8)}... not found.` : 'Guardian token not found.');
    this.name = 'GuardianNotFoundError';
  }
}

export interface UpsertAlertInput {
  verdictId: string;
  typology: ScamTypology;
  riskScore: number;
  riskLevel: RiskLevel;
  amountVnd?: number;
  maskedAccount?: string;
  recipientAccountHash?: string;
  domainNormalized?: string;
  deviceHash?: string;
  accountAgeDays?: number;
  piiRedactedPreview?: string;
  signals: ForensicsSignal[];
  source: AlertSource;
  userReported: boolean;
}

export interface AlertsRepo {
  upsertAlert(input: UpsertAlertInput): Promise<ScamAlertRecord>;
  escalateUserReport(verdictId: string): Promise<ScamAlertRecord | null>;
  getById(id: string): Promise<ScamAlertRecord | null>;
  listAlerts(limit?: number): Promise<ScamAlertRecord[]>;
  updateStatus(id: string, status: ScamAlertRecord['status']): Promise<ScamAlertRecord | null>;
}

export interface PoliciesRepo {
  listActivePolicies(now?: Date): Promise<PolicyRuleAST[]>;
  listAllPolicies(): Promise<PolicyRuleAST[]>;
  getById(id: string): Promise<PolicyRuleAST | null>;
  saveDraft(rule: PolicyRuleAST): Promise<PolicyRuleAST>;
  approvePolicy(
    id: string,
    analystName: string,
    overrides?: { effect?: PolicyEffect; minAmountVnd?: number },
  ): Promise<PolicyRuleAST>;
  revokePolicy(id: string, analystName: string): Promise<PolicyRuleAST>;
  expireStalePolicies(now?: Date): Promise<number>;
}

export interface PatternsRepo {
  searchPatterns(query: string, limit?: number): Promise<ScamPatternRecord[]>;
  listAll(): Promise<ScamPatternRecord[]>;
}

export interface CreateGuardianInput {
  alertId: string;
  senderAlias: string;
  guardianName: string;
  amountVnd: number;
  riskSummary: string;
}

export interface GuardianRepo {
  createRequest(input: CreateGuardianInput): Promise<GuardianApprovalRequest>;
  getByToken(token: string): Promise<GuardianApprovalRequest | null>;
  respondByToken(
    token: string,
    decision: Exclude<GuardianDecisionStatus, 'PENDING'>,
  ): Promise<GuardianApprovalRequest>;
}

export interface InvestigationsRepo {
  saveInvestigation(result: OpsInvestigationResult): Promise<OpsInvestigationResult>;
  listRecent(limit?: number): Promise<OpsInvestigationResult[]>;
}

export interface EvalRunsRepo {
  saveRun(run: EvalRunSummary): Promise<EvalRunSummary>;
  getLatest(): Promise<EvalRunSummary | null>;
}

export interface ApiKeysRepo {
  verifyAndIncrement(apiKey: string): Promise<boolean>;
  getKeyStats(apiKey: string): Promise<{ keyPrefix: string; requestCount: number; rateLimitPerMin: number } | null>;
}

export interface AuditLogRepo {
  append(entry: AuditLogEntry): Promise<void>;
  listRecent(limit?: number): Promise<AuditLogEntry[]>;
}

export class DuplicateReportError extends Error {
  static [Symbol.hasInstance](value: unknown): boolean {
    return matchesErrorName(value, 'DuplicateReportError');
  }

  constructor(message = 'Device already reported this post.') {
    super(message);
    this.name = 'DuplicateReportError';
  }
}

export class PostNotPublicError extends Error {
  static [Symbol.hasInstance](value: unknown): boolean {
    return matchesErrorName(value, 'PostNotPublicError');
  }

  constructor(message = 'Community post is not open for interaction.') {
    super(message);
    this.name = 'PostNotPublicError';
  }
}

export class CommentRateLimitError extends Error {
  static [Symbol.hasInstance](value: unknown): boolean {
    return matchesErrorName(value, 'CommentRateLimitError');
  }

  readonly retryAfterSeconds: number;

  constructor(retryAfterSeconds: number) {
    super('Comment hourly rate limit exceeded.');
    this.name = 'CommentRateLimitError';
    this.retryAfterSeconds = Math.max(1, Math.ceil(retryAfterSeconds));
  }
}

export interface SubmitCommentInput extends Omit<PostComment, 'id' | 'createdAt'> {
  ipHash?: string;
  nowIso?: string;
  hourlyLimit?: number;
}

export interface CommunityModerationInput {
  id: string;
  target: 'post' | 'comment';
  /** RESTORE = "Hiện lại" bài đã ẩn/từ chối; DISMISS = "Bỏ qua báo cáo". */
  action: 'APPROVE' | 'VERIFY' | 'REJECT' | 'HIDE' | 'DISMISS' | 'RESTORE';
  reason?: RejectReason;
  analystName?: string;
  sessionId?: string;
}

export type CommunityModerationResult =
  | { outcome: 'updated'; content: CommunityPost | PostComment }
  | { outcome: 'not_found' }
  | { outcome: 'conflict' };

export interface CommunityReportBurst {
  post: CommunityPost;
  reports: number;
  distinctIps: number;
}

export interface PublicSummarySnapshot {
  visibleCount: number;
  /** Latest at most 50 VISIBLE rows, ordered by createdAt/id ascending; parent is public in the same snapshot. */
  comments: PostComment[];
}

export interface CommunityRepo {
  createPost(input: Omit<CommunityPost, 'id' | 'reportCount' | 'commentCount' | 'createdAt' | 'isSeed'>): Promise<CommunityPost>;
  publishPost(id: string, status: 'UNVERIFIED' | 'PENDING_REVIEW'): Promise<CommunityPost | null>;
  listStagedPosts(limit?: number): Promise<CommunityPost[]>;
  getPost(id: string): Promise<CommunityPost | null>;
  listCandidates(sinceIso: string, limit: number): Promise<CommunityPost[]>;
  /** VERIFIED since the inclusive cutoff, ordered by reports descending, then newest first. */
  listVerifiedSince(sinceIso: string, limit: number): Promise<CommunityPost[]>;
  listForReview(limit: number): Promise<CommunityPost[]>;
  addReport(postId: string, deviceHash: string, ipHash: string, kind: 'AGREE' | QuickReplyCode): Promise<CommunityPost>;
  /** Huỷ lượt AGREE của máy này (idempotent: không có thì trả bài như cũ). */
  removeReport(postId: string, deviceHash: string): Promise<CommunityPost>;
  countReportsByCluster(clusterKey: string): Promise<number>;
  recentReportIpHashes(postId: string, sinceIso: string): Promise<string[]>;
  addComment(input: Omit<PostComment, 'id' | 'createdAt'>): Promise<PostComment>;
  submitComment(input: SubmitCommentInput): Promise<PostComment>;
  countRecentDeviceComments(deviceHash: string, sinceIso: string): Promise<{ count: number; oldestCreatedAt?: string }>;
  listComments(postId: string, viewerDeviceHash?: string): Promise<PostComment[]>;
  readPublicSummarySnapshot(postId: string): Promise<PublicSummarySnapshot | null>;
  setPostStatus(id: string, status: PostStatus, rejectReason?: RejectReason): Promise<CommunityPost | null>;
  setCommentStatus(id: string, status: PostComment['status']): Promise<PostComment | null>;
  getSummary(postId: string): Promise<PostSummary | null>;
  saveSummary(summary: PostSummary): Promise<void>;
  // Chỉ gọi sau requireOpsSession(request).
  listCommentsForReview(limit: number): Promise<PostComment[]>;
  // Ops-only: source-status check, state/counter/summary changes and audit form one transaction.
  moderateWithAudit(input: CommunityModerationInput): Promise<CommunityModerationResult>;
  // Ops-only: aggregate every recent report on public posts BEFORE applying the result limit.
  listReportBursts(sinceIso: string, limit: number): Promise<CommunityReportBurst[]>;
  // Ops-only: newest posts of every status except staged drafts (HIDDEN, never reviewed).
  listForOps(limit: number): Promise<CommunityPost[]>;
  // Ops-only: xóa hẳn bài (và mọi thứ đi kèm) cùng nhật ký kiểm toán. false = không có bài.
  deletePostWithAudit(input: { id: string; analystName?: string; sessionId?: string }): Promise<boolean>;
  /** Bật/tắt cảm xúc của máy trên bình luận đang hiện; trả số lượt mới. Không mở → PostNotPublicError. */
  toggleCommentReaction(commentId: string, deviceHash: string, emoji: CommentReaction): Promise<Partial<Record<CommentReaction, number>>>;
  listCommentReactions(commentIds: string[]): Promise<{ commentId: string; emoji: CommentReaction; deviceHash: string }[]>;
  /** Báo cáo vi phạm; lượt thứ `threshold` đưa bài về PENDING_REVIEW. Trùng máy → DuplicateReportError. */
  addFlag(postId: string, deviceHash: string, ipHash: string, reason: FlagReason, threshold: number): Promise<CommunityPost>;
  // Ops-only.
  listFlagReasons(postIds: string[]): Promise<{ postId: string; reason: FlagReason }[]>;
  saveImages(postId: string, dataUrls: string[]): Promise<void>;
  getImage(postId: string, position: number): Promise<string | null>;
}

export interface FinShieldRepos {
  alerts: AlertsRepo;
  policies: PoliciesRepo;
  patterns: PatternsRepo;
  guardian: GuardianRepo;
  investigations: InvestigationsRepo;
  evalRuns: EvalRunsRepo;
  apiKeys: ApiKeysRepo;
  audit: AuditLogRepo;
  community: CommunityRepo;
}
