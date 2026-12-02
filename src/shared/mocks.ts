import type {
  AnalyzeRequest,
  DemoPreset,
  OpsInvestigationResult,
  RiskVerdict,
  ScamAlertRecord,
} from './types';

function shortId(length = 8): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID().replace(/-/g, '').slice(0, length);
  }
  return Math.random().toString(36).slice(2, 2 + length).padEnd(length, '0');
}

export const DEMO_PRESETS: DemoPreset[] = [
  {
    id: 'shipper-4m-vneid',
    label: 'Combo Shipper / Tổng đài hủy gói 4 triệu',
    subtitle: 'Ép chuyển tiền khẩn cấp + đang nghe điện thoại lạ',
    badge: 'Kịch bản Đinh',
    sampleImagePath: '/samples/sample-chat-shipper-4m.png',
    request: {
      channel: 'TRANSFER',
      presetId: 'shipper-4m-vneid',
      amountVnd: 15_000_000,
      recipientName: 'NGUYEN VAN DEMO',
      recipientAccount: '9704070000008821',
      bankCode: '970407',
      isOnSuspiciousCall: true,
      url: 'https://tongdai-huygoi.example/xac-minh-huy',
      text: 'Anh vừa bấm nhầm đăng ký gói hội viên 4 triệu/tháng trên app giao hàng. Gọi tổng đài gấp và chuyển 15 triệu vào tài khoản xác minh trong 15 phút để hủy kẻo hệ thống tự trừ, tuyệt đối giữ bí mật không nói với ai.',
    },
  },
  {
    id: 'quishing-qr',
    label: 'Quishing: QR dán đè & Link VNeID APK',
    subtitle: 'Quét mã QR chuyển hướng tải file .apk giả dịch vụ công',
    badge: 'Quishing & APK',
    sampleImagePath: '/samples/sample-quishing-qr.png',
    request: {
      channel: 'QR_SCAN',
      presetId: 'quishing-qr',
      qrPayload: 'https://bcavneid-capnhat.example/download/vneid-v3.apk',
      url: 'https://bcavneid-capnhat.example/download/vneid-v3.apk',
      text: 'Thông báo cập nhật định danh mức 2 và nhận hoàn tiền, vui lòng quét mã QR và cài đặt file VNeID mới nhất.',
    },
  },
  {
    id: 'fake-bill-8m5',
    label: 'Bill chuyển khoản 8,5 triệu bị chỉnh sửa',
    subtitle: 'Soi EXIF Photoshop & bất thường nén ảnh ELA',
    badge: 'Fake Receipt',
    sampleImagePath: '/samples/sample-bill-tampered.jpg',
    request: {
      channel: 'RECEIPT_CHECK',
      presetId: 'fake-bill-8m5',
      amountVnd: 8_500_000,
      recipientName: 'SHOP AN TAM DEMO',
      text: 'Mình vừa chuyển dư 8.500.000đ rồi nhé, gửi shop ảnh bill đây, shop chuyển hoàn gấp giúp mình 5 triệu vào STK khác với.',
    },
  },
  {
    id: 'clean-lunch-250k',
    label: 'Giao dịch sạch 250.000đ ăn trưa',
    subtitle: 'Chứng minh tầng lọc nhanh < 200ms, 0đ chi phí AI',
    badge: 'Chống chặn nhầm',
    request: {
      channel: 'TRANSFER',
      presetId: 'clean-lunch-250k',
      amountVnd: 250_000,
      recipientName: 'TRAN MINH HUNG',
      recipientAccount: '9704360000001234',
      bankCode: '970436',
      isOnSuspiciousCall: false,
      text: 'Chuyển tiền ăn trưa bún bò Huế với trà đá hôm nay nhé Hùng.',
    },
  },
];

export function getMockVerdict(req: AnalyzeRequest): RiskVerdict {
  const verdictId = `vrd-${shortId(8)}`;
  const combined = `${req.text ?? ''} ${req.url ?? ''} ${req.qrPayload ?? ''}`.toLowerCase();

  if (req.presetId === 'clean-lunch-250k' || (!req.imageBase64 && !req.images?.length && !req.url && !req.qrPayload && !req.isOnSuspiciousCall && combined.includes('ăn trưa'))) {
    return {
      verdictId,
      riskScore: 4,
      riskLevel: 'SAFE',
      typology: 'LEGITIMATE',
      headline: 'Giao dịch bình thường, Chưa phát hiện dấu hiệu lừa đảo',
      plainAdviceVi: 'Nội dung và ngữ cảnh giao dịch hoàn toàn tự nhiên, không khớp bất kỳ thủ đoạn lừa đảo hay luật chặn nào.',
      recommendedAction: 'PROCEED',
      matchedPolicyIds: [],
      signals: [
        {
          id: 'sig-clean-1',
          layer: 'DETERMINISTIC',
          category: 'PSYCHOLOGY',
          severity: 'SAFE',
          title: 'Không có tín hiệu ép buộc hay khẩn cấp bất thường',
          evidence: 'Đi qua tầng lọc xác định nhanh mà không cần gọi mô hình AI nặng.',
          scoreDelta: 0,
          latencyMs: 18,
        },
      ],
      piiRedactedPreview: req.text ?? 'Giao dịch sạch',
      telemetry: {
        fastFilterMs: 18,
        totalMs: 22,
        modelUsed: 'layer1-deterministic-fast-path',
        estimatedCostVnd: 0,
        fallbackUsed: false,
      },
    };
  }

  if (req.presetId === 'fake-bill-8m5' || combined.includes('bill') || combined.includes('8.500.000')) {
    return {
      verdictId,
      riskScore: 89,
      riskLevel: 'CRITICAL',
      typology: 'FAKE_RECEIPT',
      headline: 'Cảnh báo: Biên lai có dấu hiệu chỉnh sửa số tiền!',
      plainAdviceVi: 'Tuyệt đối chưa giao hàng hoặc chuyển hoàn trước khi kiểm tra biến động số dư thật trực tiếp trong ứng dụng ngân hàng/ví của bạn.',
      recommendedAction: 'COOLING_OFF_15S',
      matchedPolicyIds: [],
      signals: [
        {
          id: 'sig-bill-exif',
          layer: 'DETERMINISTIC',
          category: 'IMAGE_FORENSICS',
          severity: 'CRITICAL',
          title: 'Phát hiện dấu vết phần mềm chỉnh sửa ảnh (EXIF)',
          evidence: 'Metadata ảnh chứa chữ ký "Adobe Photoshop 2026 (Synthetic Sample)".',
          scoreDelta: 42,
          latencyMs: 36,
          bboxZone: { x: 0.18, y: 0.32, w: 0.64, h: 0.14 },
        },
        {
          id: 'sig-bill-ela',
          layer: 'VISION_AI',
          category: 'IMAGE_FORENSICS',
          severity: 'HIGH',
          title: 'Bất thường độ nén ELA tại vùng số tiền 8.500.000đ',
          evidence: 'Vùng hiển thị số tiền có mức nhiễu tái nén khác biệt rõ rệt so với nền biên lai.',
          scoreDelta: 35,
          latencyMs: 920,
          bboxZone: { x: 0.18, y: 0.32, w: 0.64, h: 0.14 },
        },
      ],
      coolingOffQuestions: [
        'Bạn đã mở trực tiếp app ngân hàng/ví của mình để thấy tiền thực sự cộng vào số dư chưa?',
        'Người gửi có đang giục bạn chuyển hoàn gấp sang một số tài khoản khác không?',
      ],
      piiRedactedPreview: 'Kiểm tra bill chuyển khoản 8.500.000đ nghi vấn chỉnh sửa.',
      telemetry: {
        fastFilterMs: 41,
        totalMs: 1120,
        modelUsed: 'deepseek-flash (mock)',
        cacheHit: true,
        estimatedCostVnd: 28,
        fallbackUsed: false,
      },
    };
  }

  return {
    verdictId,
    riskScore: 95,
    riskLevel: 'CRITICAL',
    typology: combined.includes('.apk') || combined.includes('vneid') ? 'PHISHING_QR_URL' : 'URGENCY_IMPERSONATION',
    headline: 'NGUY HIỂM CAO: Dấu hiệu lừa đảo thao túng tâm lý rõ rệt!',
    plainAdviceVi: 'Hãy cúp máy ngay lập tức, KHÔNG bấm link lạ hay chuyển tiền. Không có tổng đài hay cơ quan nhà nước nào yêu cầu chuyển tiền để hủy gói cước hay chứng minh trong sạch.',
    recommendedAction: 'REQUIRE_GUARDIAN_COSIGN',
    matchedPolicyIds: ['base-pol-shipper'],
    signals: [
      {
        id: 'sig-mock-psych',
        layer: 'DETERMINISTIC',
        category: 'PSYCHOLOGY',
        severity: 'CRITICAL',
        title: 'Thao túng tâm lý: Đe dọa mất tiền + Ép giữ bí mật',
        evidence: 'Phát hiện cụm từ dọa trừ tiền định kỳ/giả danh kèm trạng thái đang nghe điện thoại lạ.',
        scoreDelta: 50,
        latencyMs: 14,
      },
      {
        id: 'sig-mock-url',
        layer: 'DETERMINISTIC',
        category: 'URL_APK',
        severity: 'CRITICAL',
        title: 'Đường dẫn / mã QR chứa dấu hiệu giả mạo',
        evidence: `Phát hiện tên miền đáng ngờ (${req.url ?? req.qrPayload ?? 'domain giả mạo'}).`,
        scoreDelta: 35,
        latencyMs: 9,
      },
    ],
    coolingOffQuestions: [
      'Có ai đang gọi điện giục bạn chuyển tiền ngay hoặc dọa trừ phí hội viên / phạt nguội không?',
      'Bạn đã cúp máy và gọi trực tiếp cho người thân hoặc tổng đài chính thức để kiểm chứng chưa?',
    ],
    piiRedactedPreview: (req.text ?? 'Cảnh báo lừa đảo').replace(/\d{9,12}/g, '***REDACTED***'),
    telemetry: {
      fastFilterMs: 26,
      totalMs: 980,
      modelUsed: 'deepseek-flash (mock)',
      cacheHit: true,
      estimatedCostVnd: 22,
      fallbackUsed: false,
    },
  };
}

export function getMockInvestigation(alert: ScamAlertRecord): OpsInvestigationResult {
  const caseId = `case-${shortId(8)}`;
  const draftSuffix = shortId(6);
  const now = new Date().toISOString();
  return {
    caseId,
    alertId: alert.id,
    campaignTitle: 'Chiến dịch Giả danh Shipper 4tr & VNeID gom tiền qua Tài khoản Mule ngủ đông',
    summaryVi:
      'Phát hiện 4 cảnh báo cùng trỏ về 1 tài khoản thụ hưởng ***8821 đã ngủ đông 145 ngày (tổng giá trị rủi ro 50.700.000 VNĐ) kết nối tới 2 tên miền giả mạo.',
    traces: [
      {
        stepOrder: 1,
        agentName: 'FORENSICS_AGENT',
        status: 'DONE',
        summary: 'Trích xuất thành công thực thể tài khoản hash ***8821, tên miền tongdai-huygoi.example và dấu hiệu ép chuyển khoản khẩn cấp.',
        toolCalls: ['extract_entities', 'search_scam_patterns_kb'],
        durationMs: 420,
      },
      {
        stepOrder: 2,
        agentName: 'MULE_GRAPH_AGENT',
        status: 'DONE',
        summary: 'Truy vết 2-hop phát hiện 4 vụ lừa đảo liên kết cùng tài khoản mule ngủ đông 145 ngày; tổng số tiền nguy hiểm 50.700.000đ.',
        toolCalls: ['build_mule_entity_graph', 'compute_blast_radius'],
        durationMs: 310,
      },
      {
        stepOrder: 3,
        agentName: 'POLICY_DRAFTER_AGENT',
        status: 'DONE',
        summary: 'Đã soạn luật DRAFT_BY_AI chặn tức thì tài khoản hash ***8821 & domain liên quan (dự kiến chặn 14/14 ca mẫu, 0% chặn nhầm). Chờ chuyên viên duyệt.',
        toolCalls: ['draft_policy_ast', 'validate_policy_rule', 'simulate_eval_impact'],
        durationMs: 510,
      },
    ],
    graph: {
      caseId,
      nodes: [
        { id: 'mule-8821', type: 'MULE_ACCOUNT', label: 'TK Mule ***8821 (Ngủ đông 145 ngày)', riskScore: 98 },
        { id: 'dom-1', type: 'PHISHING_DOMAIN', label: 'tongdai-huygoi.example', riskScore: 95 },
        { id: 'dom-2', type: 'PHISHING_DOMAIN', label: 'bcavneid-capnhat.example', riskScore: 96 },
        { id: 'v-1', type: 'VICTIM_SIM', label: 'Nạn nhân #1 (Shipper 4tr)', riskScore: 94 },
        { id: 'v-2', type: 'VICTIM_SIM', label: 'Nạn nhân #2 (VNeID APK)', riskScore: 91 },
        { id: 'v-3', type: 'VICTIM_SIM', label: 'Nạn nhân #3 (Quishing QR)', riskScore: 86 },
      ],
      edges: [
        { source: 'v-1', target: 'mule-8821', relation: 'TRANSFERRED_TO', amountVnd: 15_000_000 },
        { source: 'v-2', target: 'mule-8821', relation: 'TRANSFERRED_TO', amountVnd: 22_000_000 },
        { source: 'v-3', target: 'mule-8821', relation: 'TRANSFERRED_TO', amountVnd: 4_200_000 },
        { source: 'dom-1', target: 'mule-8821', relation: 'LINKED_CAMPAIGN' },
        { source: 'dom-2', target: 'mule-8821', relation: 'HOSTED_QR' },
      ],
    },
    draftPolicy: {
      id: `pol-draft-${draftSuffix}`,
      code: `RULE-MULE-${draftSuffix.toUpperCase()}`,
      name: 'Chặn cụm Mule ***8821 & Tên miền giả tổng đài hủy gói',
      description: 'Tự động chặn giao dịch tới tài khoản hash liên đới chiến dịch Shipper 4 triệu / VNeID và kích hoạt bảo vệ tức thì trên Consumer Shield.',
      effect: 'BLOCK',
      conditions: {
        domainPatterns: ['tongdai-huygoi.example', 'bcavneid-capnhat.example'],
        keywords: ['gói hội viên 4 triệu', 'tài khoản xác minh'],
        ...(alert.recipientAccountHash ? { accountHashes: [alert.recipientAccountHash] } : {}),
      },
      status: 'DRAFT_BY_AI',
      isProtected: false,
      expiresAt: null,
      createdByAgent: true,
      estimatedImpact: { caughtScams: 14, falsePositives: 0 },
      createdAt: now,
    },
    telemetry: {
      totalMs: 1240,
      modelUsed: 'deepseek-flash (mock)',
      estimatedCostVnd: 68,
      fallbackUsed: false,
    },
  };
}
