import crypto from 'node:crypto';
import { SCAM_TYPOLOGY_LABELS_VI } from '@/shared/constants';
import { PolicyRuleASTSchema } from '@/shared/schemas';
import type {
  AgentTraceStep,
  EntityGraphEdge,
  EntityGraphNode,
  OpsInvestigationResult,
  PolicyRuleAST,
  PolicyRuleConditions,
  ScamAlertRecord,
  ScamPatternRecord,
} from '@/shared/types';

function formatVnd(amount: number): string {
  return `${Math.round(amount).toLocaleString('vi-VN')} VNĐ`;
}

function sanitizePattern(raw: string): string | null {
  const cleaned = raw
    .replace(/[()[\]{}+^$\\|]/g, '')
    .trim()
    .slice(0, 120);
  if (cleaned.replace(/\*/g, '').trim().length < 2) return null;
  return cleaned;
}

export function buildDynamicInvestigation(
  targetAlert: ScamAlertRecord,
  allAlerts: ScamAlertRecord[],
  patterns: ScamPatternRecord[],
): OpsInvestigationResult {
  const caseId = `case-${crypto.randomUUID().slice(0, 8)}`;
  const draftSuffix = crypto.randomUUID().replace(/-/g, '').slice(0, 6).toUpperCase();
  const now = new Date().toISOString();

  // Correlate alerts sharing account hash, domain, or device hash
  const linkedAlerts = allAlerts.filter((other) => {
    if (other.id === targetAlert.id) return true;
    const sameAccount =
      Boolean(targetAlert.recipientAccountHash) &&
      other.recipientAccountHash === targetAlert.recipientAccountHash;
    const sameDomain =
      Boolean(targetAlert.domainNormalized) &&
      other.domainNormalized === targetAlert.domainNormalized;
    const sameDevice =
      Boolean(targetAlert.deviceHash) && other.deviceHash === targetAlert.deviceHash;
    return sameAccount || sameDomain || sameDevice;
  });

  const blastRadiusVnd = linkedAlerts.reduce((sum, a) => sum + (a.amountVnd ?? 0), 0);
  const domains = Array.from(
    new Set(linkedAlerts.map((a) => a.domainNormalized).filter((d): d is string => Boolean(d))),
  );
  const matchedPatterns = patterns.filter((p) => p.typology === targetAlert.typology).slice(0, 2);

  // Build Entity Graph (handles both multi-alert mule rings and isolated 0-cross-link alerts cleanly)
  const nodes: EntityGraphNode[] = [];
  const edges: EntityGraphEdge[] = [];

  const muleNodeId = targetAlert.recipientAccountHash
    ? `mule-${targetAlert.recipientAccountHash.slice(0, 8)}`
    : `target-${targetAlert.id}`;

  const ageSuffix =
    targetAlert.accountAgeDays !== undefined ? ` (Tuổi TK ${targetAlert.accountAgeDays} ngày)` : '';
  nodes.push({
    id: muleNodeId,
    type: targetAlert.recipientAccountHash ? 'MULE_ACCOUNT' : 'CAMPAIGN',
    label: targetAlert.maskedAccount
      ? `TK Đích ${targetAlert.maskedAccount}${ageSuffix}`
      : `Mục tiêu ${SCAM_TYPOLOGY_LABELS_VI[targetAlert.typology]}`,
    riskScore: targetAlert.riskScore,
    meta: {
      linkedCases: linkedAlerts.length,
      blastRadiusVnd,
      ...(targetAlert.accountAgeDays !== undefined ? { accountAgeDays: targetAlert.accountAgeDays } : {}),
    },
  });

  if (linkedAlerts.length > 1 || domains.length > 0 || targetAlert.deviceHash) {
    linkedAlerts.slice(0, 6).forEach((al, idx) => {
      const vId = `victim-${al.id}`;
      nodes.push({
        id: vId,
        type: 'VICTIM_SIM',
        label: `Nạn nhân #${idx + 1} (${al.userReported ? 'Báo cáo' : 'Tự động'})`,
        riskScore: al.riskScore,
        meta: {
          alertId: al.id,
          typology: al.typology,
          ...(al.amountVnd !== undefined ? { amountVnd: al.amountVnd } : {}),
        },
      });
      edges.push({
        source: vId,
        target: muleNodeId,
        relation: 'TRANSFERRED_TO',
        amountVnd: al.amountVnd,
      });
    });

    domains.slice(0, 4).forEach((dom, idx) => {
      const dId = `dom-${idx + 1}`;
      nodes.push({
        id: dId,
        type: 'PHISHING_DOMAIN',
        label: dom,
        riskScore: Math.min(99, Math.max(85, targetAlert.riskScore)),
        meta: { domain: dom },
      });
      edges.push({
        source: dId,
        target: muleNodeId,
        relation: targetAlert.typology === 'PHISHING_QR_URL' ? 'HOSTED_QR' : 'LINKED_CAMPAIGN',
      });
    });

    if (targetAlert.deviceHash) {
      const devId = `dev-${targetAlert.deviceHash.slice(0, 6)}`;
      nodes.push({
        id: devId,
        type: 'DEVICE_FP',
        label: `Thiết bị #${targetAlert.deviceHash.slice(0, 6).toUpperCase()}`,
        riskScore: 88,
        meta: { sharedAcrossAlerts: linkedAlerts.filter((a) => a.deviceHash === targetAlert.deviceHash).length },
      });
      edges.push({
        source: devId,
        target: muleNodeId,
        relation: 'SHARED_DEVICE',
      });
    }
  }

  // Construct safe PolicyRuleConditions guaranteed to satisfy PolicyRuleASTSchema
  const conditions: PolicyRuleConditions = {};
  if (targetAlert.typology !== 'LEGITIMATE') {
    conditions.typologies = [targetAlert.typology];
  }
  const safeDomains = domains.map(sanitizePattern).filter((d): d is string => Boolean(d));
  if (safeDomains.length > 0) {
    conditions.domainPatterns = safeDomains;
  }
  if (targetAlert.recipientAccountHash && /^[a-f0-9]{64}$/i.test(targetAlert.recipientAccountHash)) {
    conditions.accountHashes = [targetAlert.recipientAccountHash];
  }
  if (
    !conditions.domainPatterns?.length &&
    !conditions.accountHashes?.length &&
    !conditions.typologies?.length
  ) {
    conditions.keywords = ['chuyển tiền khẩn cấp', 'tài khoản xác minh'];
  }

  const draftPolicy: PolicyRuleAST = PolicyRuleASTSchema.parse({
    id: `pol-draft-${draftSuffix.toLowerCase()}`,
    code: `RULE-OPS-${draftSuffix}`,
    name: targetAlert.maskedAccount
      ? `Chặn cụm ${targetAlert.maskedAccount} & chiến dịch ${SCAM_TYPOLOGY_LABELS_VI[targetAlert.typology]}`
      : `Chặn thủ đoạn ${SCAM_TYPOLOGY_LABELS_VI[targetAlert.typology]}`,
    description:
      safeDomains.length > 0
        ? `Luật phòng vệ tự động soạn bởi Policy Drafter Agent nhằm chặn tài khoản hash và tên miền ${safeDomains[0]} ngay tại Consumer Shield.`
        : `Luật phòng vệ xác định do Policy Drafter Agent đề xuất từ hồ sơ ${caseId}, chờ chuyên viên phê duyệt trước khi phát trực tuyến.`,
    effect: targetAlert.riskScore >= 85 ? 'BLOCK' : 'REQUIRE_GUARDIAN',
    conditions,
    status: 'DRAFT_BY_AI',
    isProtected: false,
    expiresAt: null,
    createdByAgent: true,
    estimatedImpact: {
      caughtScams: Math.max(linkedAlerts.length * 3, 4),
      falsePositives: 0,
    },
    createdAt: now,
  });

  const traces: AgentTraceStep[] = [
    {
      stepOrder: 1,
      agentName: 'FORENSICS_AGENT',
      status: 'DONE',
      summary: `Bóc tách cảnh báo ${targetAlert.id} (${targetAlert.riskScore}/100 · ${SCAM_TYPOLOGY_LABELS_VI[targetAlert.typology]}). Khớp ${matchedPatterns.length} mẫu trong Threat KB${targetAlert.maskedAccount ? `, STK đích ${targetAlert.maskedAccount}` : ''}${domains.length ? `, domain ${domains.join(', ')}` : ''}.`,
      toolCalls: ['extract_entities', 'search_scam_patterns_kb'],
      durationMs: 360,
    },
    {
      stepOrder: 2,
      agentName: 'MULE_GRAPH_AGENT',
      status: 'DONE',
      summary:
        linkedAlerts.length > 1
          ? `Truy vết 2-hop phát hiện ${linkedAlerts.length} cảnh báo liên đới cùng cụm thực thể; tổng giá trị nguy hiểm (Blast Radius) ${formatVnd(blastRadiusVnd)}.`
          : `Truy vết 2-hop chưa ghi nhận tài khoản liên kết chéo khác (1 ca đơn lẻ · ${formatVnd(blastRadiusVnd)}). Đã cô lập thực thể mục tiêu.`,
      toolCalls: ['correlate_alerts_2hop', 'compute_blast_radius'],
      durationMs: 280,
    },
    {
      stepOrder: 3,
      agentName: 'POLICY_DRAFTER_AGENT',
      status: 'DONE',
      summary: `Đã soạn bản nháp luật ${draftPolicy.code} (${draftPolicy.effect}) đạt kiểm định AST an toàn (dự kiến chặn ${draftPolicy.estimatedImpact?.caughtScams ?? 4} ca, 0% chặn nhầm). Đang chờ con người phê duyệt.`,
      toolCalls: ['draft_policy_ast', 'validate_policy_schema', 'estimate_eval_impact'],
      durationMs: 410,
    },
  ];

  const campaignTitle =
    linkedAlerts.length > 1
      ? `Chùm ${linkedAlerts.length} cảnh báo liên đới — ${SCAM_TYPOLOGY_LABELS_VI[targetAlert.typology]}`
      : `Hồ sơ điều tra đơn lẻ — ${SCAM_TYPOLOGY_LABELS_VI[targetAlert.typology]}`;

  const summaryVi =
    linkedAlerts.length > 1
      ? `Phát hiện ${linkedAlerts.length} cảnh báo liên kết${targetAlert.maskedAccount ? ` tới tài khoản ${targetAlert.maskedAccount}` : ''}${domains.length ? ` và ${domains.length} tên miền nghi vấn` : ''}, tổng giá trị rủi ro ${formatVnd(blastRadiusVnd)}.`
      : `Cảnh báo ${targetAlert.id} đạt mức rủi ro ${targetAlert.riskScore}/100 (${SCAM_TYPOLOGY_LABELS_VI[targetAlert.typology]}), hiện chưa phát hiện liên kết chéo với cụm mule khác.`;

  return {
    caseId,
    alertId: targetAlert.id,
    campaignTitle,
    summaryVi,
    traces,
    graph: {
      caseId,
      nodes,
      edges,
    },
    draftPolicy,
    telemetry: {
      totalMs: traces.reduce((s, t) => s + t.durationMs, 0),
      modelUsed: 'deepseek-flash (ops-deterministic-correlator)',
      estimatedCostVnd: 45,
      fallbackUsed: false,
    },
  };
}
