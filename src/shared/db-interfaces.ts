import type {
  AlertSource,
  AuditLogEntry,
  CommunityPost,
  EvalRunSummary,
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

export class ProtectedPolicyError extends Error {
  constructor(id: string) {
    super(`Policy ${id} is protected and cannot be revoked.`);
    this.name = 'ProtectedPolicyError';
  }
}

export class GuardianAlreadyRespondedError extends Error {
  constructor() {
    super('Guardian request has already been answered.');
    this.name = 'GuardianAlreadyRespondedError';
  }
}

export class GuardianExpiredError extends Error {
  constructor() {
    super('Guardian request has expired.');
    this.name = 'GuardianExpiredError';
  }
}

export class GuardianNotFoundError extends Error {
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

export class DuplicateReportError extends Error {}

export class PostNotPublicError extends Error {
  constructor(message = 'Community post is not open for interaction.') {
    super(message);
    this.name = 'PostNotPublicError';
  }
}

export class CommentRateLimitError extends Error {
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
  action: 'APPROVE' | 'VERIFY' | 'REJECT' | 'HIDE';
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
