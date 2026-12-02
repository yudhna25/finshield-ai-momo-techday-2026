export type RiskLevel = 'SAFE' | 'CAUTION' | 'HIGH' | 'CRITICAL';

export type ScamTypology =
  | 'AUTHORITY_IMPERSONATION'
  | 'INVESTMENT_TASK_SCAM'
  | 'FAKE_RECEIPT'
  | 'PHISHING_QR_URL'
  | 'URGENCY_IMPERSONATION'
  | 'MONEY_MULE_RING'
  | 'CHARITY_SCAM'
  | 'LEGITIMATE';

export type UserGroup = 'STUDENT' | 'WORKER' | 'SENIOR' | 'ONLINE_SELLER';
export type PostStatus = 'PENDING_REVIEW' | 'UNVERIFIED' | 'VERIFIED' | 'REJECTED' | 'HIDDEN';
export type QuickReplyCode = 'SAME_CALL' | 'SAME_MESSAGE' | 'ALMOST_LOST' | 'LOST_MONEY' | 'THANKS';
export type RejectReason = 'NO_EVIDENCE' | 'PERSONAL_DATA' | 'NOT_SCAM' | 'DUPLICATE';
/** Mức độ người đăng tự chọn; DISCUSSION = "Thảo luận" (không nghiêm trọng). */
export type PostSeverity = 'DISCUSSION' | 'WARNING' | 'SERIOUS';
/** Lý do người dùng báo cáo vi phạm (khác với "đồng tình" trong reportCount). */
export type FlagReason = 'FALSE_INFO' | 'PERSONAL_DATA' | 'ABUSE' | 'SPAM' | 'OTHER';
/** Cảm xúc thả cho bình luận; mỗi máy bật/tắt từng cái. */
export type CommentReaction = 'LIKE' | 'LOVE' | 'WOW' | 'SAD' | 'ANGRY' | 'PRAY';

export interface CommunityPost {
  id: string;
  title: string;
  body: string;
  typology: ScamTypology;
  clusterKey?: string;
  maskedAccount?: string;
  domainNormalized?: string;
  status: PostStatus;
  rejectReason?: RejectReason;
  aiFlags: string[];
  authorDeviceHash: string;
  sourceVerdictId?: string;
  reportCount: number;
  commentCount: number;
  isSeed: boolean;
  createdAt: string;
  reviewedAt?: string;
  /** Thiếu = WARNING (bài cũ trước migration 006). */
  severity?: PostSeverity;
  /** Số máy đã báo cáo vi phạm (khác reportCount = đồng tình). */
  flagCount?: number;
  imageCount?: number;
}

export interface PostComment {
  id: string;
  postId: string;
  deviceHash: string;
  body?: string;
  quickReply?: QuickReplyCode;
  status: 'VISIBLE' | 'PENDING_REVIEW' | 'HIDDEN';
  createdAt: string;
  /** Bình luận gốc mà bình luận này trả lời (một cấp). */
  parentId?: string;
}

export interface PostSummary {
  postId: string;
  summary: string;
  commentCountAt: number;
  createdAt: string;
}

export type ScanChannel =
  | 'UNIVERSAL'
  | 'TRANSFER'
  | 'QR_SCAN'
  | 'CHAT_CHECK'
  | 'RECEIPT_CHECK'
  | 'CHARITY_CHECK';

export type RecommendedAction =
  | 'PROCEED'
  | 'COOLING_OFF_15S'
  | 'REQUIRE_GUARDIAN_COSIGN'
  | 'BLOCK_RECOMMENDED';

export type PolicyEffect = 'WARN' | 'COOLING_OFF' | 'REQUIRE_GUARDIAN' | 'BLOCK';

export type PolicyStatus = 'DRAFT_BY_AI' | 'ACTIVE' | 'REVOKED' | 'EXPIRED';

export type AlertSource =
  | 'AUTO_SIGNAL'
  | 'USER_REPORT'
  | 'BATCH_IMPORT'
  | 'SIMULATED_DRILL';

export type ForensicsLayer =
  | 'DETERMINISTIC'
  | 'THREAT_KB'
  | 'VISION_AI'
  | 'POLICY_ENGINE';

export type ForensicsCategory =
  | 'VIETQR'
  | 'URL_APK'
  | 'IMAGE_FORENSICS'
  | 'PSYCHOLOGY'
  | 'MULE_GRAPH'
  | 'POLICY_MATCH';

export interface ClientImageMeta {
  originalBytes: number;
  width: number;
  height: number;
  mimeType: string;
  softwareTag?: string;
  wasReencoded: boolean;
  imageSha256?: string;
}

export interface DecodedVietQR {
  rawPayload: string;
  crcValid: boolean;
  bankBin?: string;
  bankName?: string;
  accountNumber?: string;
  amountVnd?: number;
  merchantName?: string;
  purpose?: string;
  isUrlRedirect?: boolean;
}

export interface BoundingZone {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ForensicsSignal {
  id: string;
  layer: ForensicsLayer;
  category: ForensicsCategory;
  severity: RiskLevel;
  title: string;
  evidence: string;
  scoreDelta: number;
  latencyMs?: number;
  bboxZone?: BoundingZone;
}

export interface AnalyzeRequest {
  channel: ScanChannel;
  text?: string;
  url?: string;
  qrPayload?: string;
  amountVnd?: number;
  recipientName?: string;
  recipientAccount?: string;
  bankCode?: string;
  isOnSuspiciousCall?: boolean;
  clientSessionId?: string;
  imageBase64?: string;
  clientImageMeta?: ClientImageMeta;
  /** Ordered images from the consumer check page. */
  images?: { imageBase64: string; clientImageMeta?: ClientImageMeta; qrPayload?: string }[];
  presetId?: string;
}

export interface VerdictTelemetry {
  fastFilterMs: number;
  totalMs: number;
  modelUsed: string;
  cacheHit?: boolean;
  estimatedCostVnd: number;
  fallbackUsed: boolean;
}

export interface RiskVerdict {
  verdictId: string;
  riskScore: number;
  riskLevel: RiskLevel;
  typology: ScamTypology;
  headline: string;
  plainAdviceVi: string;
  recommendedAction: RecommendedAction;
  matchedPolicyIds: string[];
  signals: ForensicsSignal[];
  coolingOffQuestions?: [string, string];
  piiRedactedPreview: string;
  decodedQr?: DecodedVietQR;
  telemetry: VerdictTelemetry;
}

export type AnalyzeStreamEvent =
  | { type: 'stage'; stage: 'LAYER1' | 'THREAT_KB' | 'VISION_AI' | 'POLICY_CHECK'; label: string; ms: number }
  | { type: 'verdict'; verdict: RiskVerdict }
  | { type: 'error'; message: string };

export type GuardianDecisionStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED_STOP_TRANSFER';

export interface GuardianApprovalRequest {
  requestId: string;
  alertId: string;
  senderAlias: string;
  guardianName: string;
  amountVnd: number;
  riskSummary: string;
  status: GuardianDecisionStatus;
  shareToken: string;
  expiresAt: string;
  createdAt: string;
  respondedAt?: string;
}

export interface ScamAlertRecord {
  id: string;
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
  status: 'NEW' | 'INVESTIGATING' | 'CONTAINED';
  source: AlertSource;
  userReported: boolean;
  createdAt: string;
}

export interface AgentTraceStep {
  stepOrder: number;
  agentName: 'FORENSICS_AGENT' | 'MULE_GRAPH_AGENT' | 'POLICY_DRAFTER_AGENT';
  status: 'RUNNING' | 'DONE' | 'FALLBACK' | 'FAILED';
  summary: string;
  toolCalls: string[];
  durationMs: number;
}

export interface PolicyRuleConditions {
  typologies?: ScamTypology[];
  minAmountVnd?: number;
  domainPatterns?: string[];
  accountHashes?: string[];
  bankSuffixPatterns?: string[];
  keywords?: string[];
  imageHashes?: string[];
  requireOnCall?: boolean;
}

export interface PolicyRuleAST {
  id: string;
  code: string;
  name: string;
  description: string;
  effect: PolicyEffect;
  conditions: PolicyRuleConditions;
  status: PolicyStatus;
  isProtected?: boolean;
  expiresAt?: string | null;
  createdByAgent: boolean;
  approvedByHuman?: string;
  estimatedImpact?: {
    caughtScams: number;
    falsePositives: number;
  };
  createdAt: string;
}

export interface EntityGraphNode {
  id: string;
  type: 'VICTIM_SIM' | 'MULE_ACCOUNT' | 'PHISHING_DOMAIN' | 'DEVICE_FP' | 'CAMPAIGN';
  label: string;
  riskScore: number;
  meta?: Record<string, string | number | boolean>;
}

export interface EntityGraphEdge {
  source: string;
  target: string;
  relation: 'TRANSFERRED_TO' | 'SHARED_DEVICE' | 'HOSTED_QR' | 'LINKED_CAMPAIGN';
  amountVnd?: number;
}

export interface EntityGraphPayload {
  caseId: string;
  nodes: EntityGraphNode[];
  edges: EntityGraphEdge[];
}

export interface OpsInvestigationResult {
  caseId: string;
  alertId: string;
  campaignTitle: string;
  summaryVi: string;
  traces: AgentTraceStep[];
  graph: EntityGraphPayload;
  draftPolicy: PolicyRuleAST;
  telemetry: {
    totalMs: number;
    modelUsed: string;
    estimatedCostVnd: number;
    fallbackUsed: boolean;
  };
}

export type OpsStreamEvent =
  | { type: 'agent_step'; step: AgentTraceStep }
  | { type: 'result'; result: OpsInvestigationResult }
  | { type: 'error'; message: string };

export interface ScamPatternRecord {
  id: string;
  typology: ScamTypology;
  title: string;
  patternText: string;
  sourceNote: string;
}

export interface EvalRunSummary {
  id: string;
  runName: string;
  totalCases: number;
  recallCritical: number;
  fprLegit: number;
  p95FastMs: number;
  avgCostVnd: number;
  promptInjectionResistance?: number;
  createdAt: string;
}

export interface AuditLogEntry {
  id?: string;
  actor: 'CONSUMER' | 'GUARDIAN' | 'AI_AGENT' | 'HUMAN_ANALYST' | 'API_CLIENT';
  action: string;
  targetId?: string;
  metadata?: Record<string, unknown>;
  createdAt?: string;
}

export interface ApiCheckResponse {
  verdictId: string;
  riskScore: number;
  riskLevel: RiskLevel;
  typology: ScamTypology;
  recommendedAction: RecommendedAction;
  matchedPolicyIds: string[];
  signals: ForensicsSignal[];
  telemetry: VerdictTelemetry;
}

export interface DemoPreset {
  id: string;
  label: string;
  subtitle: string;
  badge: string;
  sampleImagePath?: string;
  request: AnalyzeRequest;
}
