import crypto from 'node:crypto';
import {
  API_V1_RATE_LIMIT_PER_MIN,
  DEFAULT_SANDBOX_API_KEY,
  DEMO_POLICY_TTL_HOURS,
  GUARDIAN_TOKEN_TTL_MINUTES,
} from './constants';
import {
  CommentRateLimitError,
  DuplicateReportError,
  PostNotPublicError,
  ProtectedPolicyError,
  GuardianAlreadyRespondedError,
  GuardianExpiredError,
  GuardianNotFoundError,
} from './db-interfaces';
import type {
  CommunityRepo,
  CreateGuardianInput,
  FinShieldRepos,
  UpsertAlertInput,
} from './db-interfaces';
import type {
  AuditLogEntry,
  CommentReaction,
  CommunityPost,
  EvalRunSummary,
  FlagReason,
  GuardianApprovalRequest,
  OpsInvestigationResult,
  PolicyEffect,
  PolicyRuleAST,
  PostComment,
  PostStatus,
  PostSummary,
  QuickReplyCode,
  ScamAlertRecord,
  ScamPatternRecord,
  ScamTypology,
} from './types';

export {
  ProtectedPolicyError,
  GuardianAlreadyRespondedError,
  GuardianExpiredError,
  GuardianNotFoundError,
};

const SHARED_MULE_HASH =
  '9f4c8a2e6b1d3057c8e9a1234567890abcdef1234567890abcdef1234567890a';
const SHARED_DEVICE_HASH =
  '4b2d9e1a7c3f8056d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4';

function buildSeedPolicies(): PolicyRuleAST[] {
  const now = new Date('2026-11-25T00:00:00.000Z').toISOString();
  return [
    {
      id: 'base-pol-apk',
      code: 'BASE-APK-01',
      name: 'Chặn link tải file APK giả danh dịch vụ công / VNeID',
      description: 'Luật nền bảo vệ người dùng trước đường link tải ứng dụng .apk ngoài kho chính thống.',
      effect: 'BLOCK',
      conditions: { domainPatterns: ['.apk', 'bcavneid', 'vneid-capnhat', 'dichvucong-gia'] },
      status: 'ACTIVE',
      isProtected: true,
      expiresAt: null,
      createdByAgent: false,
      approvedByHuman: 'FinShield Security Baseline',
      createdAt: now,
    },
    {
      id: 'base-pol-shipper',
      code: 'BASE-SHIPPER-02',
      name: 'Yêu cầu Người thân đồng duyệt khi dọa hủy gói hội viên',
      description: 'Bắt buộc Phanh nhận thức + Guardian Co-Sign khi kịch bản có từ khóa hủy gói hội viên 4 triệu kèm cuộc gọi lạ.',
      effect: 'REQUIRE_GUARDIAN',
      conditions: {
        keywords: ['gói hội viên 4 triệu', 'hủy gói hội viên', 'trừ 4 triệu mỗi tháng'],
        requireOnCall: true,
      },
      status: 'ACTIVE',
      isProtected: true,
      expiresAt: null,
      createdByAgent: false,
      approvedByHuman: 'FinShield Security Baseline',
      createdAt: now,
    },
    {
      id: 'base-pol-coercion',
      code: 'BASE-COERCION-03',
      name: 'Phanh nhận thức khi bị ép chuyển tiền giữ bí mật',
      description: 'Kích hoạt Cooling-Off 15s khi giao dịch >= 2 triệu kèm từ khóa cô lập nạn nhân.',
      effect: 'COOLING_OFF',
      conditions: {
        keywords: ['tuyệt đối giữ bí mật', 'tài khoản tạm giữ', 'chứng minh trong sạch'],
        minAmountVnd: 2_000_000,
      },
      status: 'ACTIVE',
      isProtected: true,
      expiresAt: null,
      createdByAgent: false,
      approvedByHuman: 'FinShield Security Baseline',
      createdAt: now,
    },
    {
      id: 'base-pol-brand-quish',
      code: 'BASE-QUISH-04',
      name: 'Chặn tên miền giả mạo thương hiệu ví/ngân hàng',
      description: 'Chặn các tên miền typosquatting phổ biến nhắm vào người dùng ví điện tử và ngân hàng Việt Nam.',
      effect: 'BLOCK',
      conditions: { domainPatterns: ['m0mo-', 'vietc0mbank-', 'vnpay-hoantien'] },
      status: 'ACTIVE',
      isProtected: true,
      expiresAt: null,
      createdByAgent: false,
      approvedByHuman: 'FinShield Security Baseline',
      createdAt: now,
    },
  ];
}

function buildSeedPatterns(): ScamPatternRecord[] {
  return [
    {
      id: 'pat-01',
      typology: 'URGENCY_IMPERSONATION',
      title: 'Combo Shipper giao nhầm + Tổng đài hủy gói hội viên 4 triệu/tháng',
      patternText: 'shipper giao hàng nhầm bấm nhầm link kích hoạt gói hội viên 4 triệu mỗi tháng tổng đài hủy dịch vụ xác minh hoàn tiền',
      sourceNote: 'Tổng hợp từ cảnh báo Bộ Công an & báo chí VN 2025–2026',
    },
    {
      id: 'pat-02',
      typology: 'AUTHORITY_IMPERSONATION',
      title: 'Giả danh Công an / VNeID yêu cầu cài app APK hoặc chuyển vào tài khoản tạm giữ',
      patternText: 'công an viện kiểm sát tòa án lệnh bắt giữ liên quan đường dây rửa tiền tải file apk vneid dịch vụ công tài khoản tạm giữ giữ bí mật',
      sourceNote: 'Tổng hợp từ cảnh báo Cục A05 Bộ Công an',
    },
    {
      id: 'pat-03',
      typology: 'FAKE_RECEIPT',
      title: 'Biên lai / Bill chuyển khoản ngân hàng chỉnh sửa số tiền hoặc đòi hoàn tiền chuyển nhầm',
      patternText: 'ảnh chụp bill chuyển khoản giả photoshop canva chỉnh sửa số tiền chuyển nhầm hoàn tiền gấp mã giao dịch không khớp',
      sourceNote: 'Tổng hợp hình thái gian lận thanh toán bán lẻ VN',
    },
    {
      id: 'pat-04',
      typology: 'PHISHING_QR_URL',
      title: 'Quishing: Mã QR dán đè hoặc link hoàn tiền giả mạo thương hiệu',
      patternText: 'quét mã qr nhận hoàn tiền quà tặng ưu đãi m0mo bcavneid link đăng nhập ngân hàng nhập mã otp',
      sourceNote: 'Tổng hợp hình thái Quishing & Phishing 2025–2026',
    },
    {
      id: 'pat-05',
      typology: 'INVESTMENT_TASK_SCAM',
      title: 'Việc nhẹ lương cao / Hoàn tiền nhiệm vụ tăng tương tác',
      patternText: 'việc nhẹ lương cao nạp tiền làm nhiệm vụ hoa hồng cao lỗi hệ thống đóng băng vốn nạp thêm để rút tiền',
      sourceNote: 'Tổng hợp báo cáo NCA 2024–2026',
    },
    {
      id: 'pat-06',
      typology: 'URGENCY_IMPERSONATION',
      title: 'Giả danh Điện lực đe dọa cắt điện khẩn cấp',
      patternText: 'nhân viên điện lực nợ tiền điện sắp cắt điện tổng trong 2 giờ bấm link thanh toán cước gấp',
      sourceNote: 'Tổng hợp cảnh báo lừa đảo tiện ích 2025–2026',
    },
  ];
}

function buildSeedAlerts(): ScamAlertRecord[] {
  const baseMs = Date.now() - 3_600_000 * 4;
  return [
    {
      id: 'alert-seed-01',
      verdictId: 'vrd-seed-01',
      typology: 'URGENCY_IMPERSONATION',
      riskScore: 94,
      riskLevel: 'CRITICAL',
      amountVnd: 15_000_000,
      maskedAccount: '***8821',
      recipientAccountHash: SHARED_MULE_HASH,
      domainNormalized: 'tongdai-huygoi.example',
      deviceHash: SHARED_DEVICE_HASH,
      accountAgeDays: 145,
      piiRedactedPreview: 'Shipper báo kích hoạt nhầm gói hội viên 4 triệu/tháng, ép chuyển 15.000.000đ tới STK ***8821',
      signals: [
        {
          id: 'sig-s1',
          layer: 'DETERMINISTIC',
          category: 'PSYCHOLOGY',
          severity: 'CRITICAL',
          title: 'Dấu hiệu đe dọa hủy gói hội viên 4 triệu/tháng',
          evidence: 'Phát hiện cụm từ "gói hội viên 4 triệu" kèm trạng thái đang nghe điện thoại.',
          scoreDelta: 45,
          latencyMs: 12,
        },
      ],
      status: 'NEW',
      source: 'USER_REPORT',
      userReported: true,
      createdAt: new Date(baseMs + 3_000_000).toISOString(),
    },
    {
      id: 'alert-seed-02',
      verdictId: 'vrd-seed-02',
      typology: 'AUTHORITY_IMPERSONATION',
      riskScore: 91,
      riskLevel: 'CRITICAL',
      amountVnd: 22_000_000,
      maskedAccount: '***8821',
      recipientAccountHash: SHARED_MULE_HASH,
      domainNormalized: 'bcavneid-capnhat.example',
      deviceHash: SHARED_DEVICE_HASH,
      accountAgeDays: 145,
      piiRedactedPreview: 'Giả danh cán bộ định danh VNeID yêu cầu chuyển vào TK tạm giữ ***8821',
      signals: [],
      status: 'NEW',
      source: 'AUTO_SIGNAL',
      userReported: false,
      createdAt: new Date(baseMs + 2_200_000).toISOString(),
    },
    {
      id: 'alert-seed-03',
      verdictId: 'vrd-seed-03',
      typology: 'URGENCY_IMPERSONATION',
      riskScore: 88,
      riskLevel: 'CRITICAL',
      amountVnd: 9_500_000,
      maskedAccount: '***8821',
      recipientAccountHash: SHARED_MULE_HASH,
      domainNormalized: 'tongdai-huygoi.example',
      accountAgeDays: 145,
      piiRedactedPreview: 'Tổng đài giả hướng dẫn xác minh hủy dịch vụ 4tr chuyển vào ***8821',
      signals: [],
      status: 'NEW',
      source: 'USER_REPORT',
      userReported: true,
      createdAt: new Date(baseMs + 1_400_000).toISOString(),
    },
    {
      id: 'alert-seed-04',
      verdictId: 'vrd-seed-04',
      typology: 'PHISHING_QR_URL',
      riskScore: 86,
      riskLevel: 'CRITICAL',
      amountVnd: 4_200_000,
      maskedAccount: '***8821',
      recipientAccountHash: SHARED_MULE_HASH,
      domainNormalized: 'm0mo-hoantien.example',
      accountAgeDays: 145,
      piiRedactedPreview: 'Quét mã QR dán đè chuyển hướng link m0mo-hoantien.example',
      signals: [],
      status: 'INVESTIGATING',
      source: 'AUTO_SIGNAL',
      userReported: false,
      createdAt: new Date(baseMs + 900_000).toISOString(),
    },
    {
      id: 'alert-seed-05',
      verdictId: 'vrd-seed-05',
      typology: 'FAKE_RECEIPT',
      riskScore: 84,
      riskLevel: 'HIGH',
      amountVnd: 8_500_000,
      maskedAccount: '***4402',
      recipientAccountHash: '2a1b3c4d5e6f708192a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4c5d6e7f809',
      accountAgeDays: 12,
      piiRedactedPreview: 'Biên lai chuyển khoản 8.500.000đ có dấu hiệu chỉnh sửa Photoshop & bất thường ELA',
      signals: [],
      status: 'NEW',
      source: 'USER_REPORT',
      userReported: true,
      createdAt: new Date(baseMs + 400_000).toISOString(),
    },
    {
      id: 'alert-seed-06',
      verdictId: 'vrd-seed-06',
      typology: 'INVESTMENT_TASK_SCAM',
      riskScore: 79,
      riskLevel: 'HIGH',
      amountVnd: 6_000_000,
      maskedAccount: '***7190',
      recipientAccountHash: '7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f',
      accountAgeDays: 210,
      piiRedactedPreview: 'Nạp tiền hoàn thành nhiệm vụ đơn hàng nhận hoa hồng cao',
      signals: [],
      status: 'CONTAINED',
      source: 'AUTO_SIGNAL',
      userReported: false,
      createdAt: new Date(baseMs).toISOString(),
    },
  ];
}

function buildSeedPosts(): CommunityPost[] {
  const samples: [ScamTypology, string, string, string, number][] = [
    ['CHARITY_SCAM', 'Mượn ảnh cũ để kêu gọi quyên góp', 'Bài kêu gọi dùng ảnh cũ rồi đổi số tài khoản trong phần bình luận.', 'quyen-gop-gap', 1240],
    ['URGENCY_IMPERSONATION', 'Giả người giao hàng đòi phí hủy gói', 'Người gọi bảo mình đã đăng ký gói giao hàng và phải chuyển tiền để hủy.', 'huy-goi-giao-hang', 385],
    ['AUTHORITY_IMPERSONATION', 'Giả cán bộ yêu cầu cài ứng dụng', 'Người lạ gọi và nói phải cài ứng dụng qua link họ gửi để tránh khóa giấy tờ.', 'cap-nhat-giay-to', 742],
    ['PHISHING_QR_URL', 'Mã QR bị dán đè ở quầy', 'Mình hỏi lại nhân viên vì tên người nhận trên mã QR khác tên cửa hàng.', 'ma-thanh-toan-la', 136],
    ['INVESTMENT_TASK_SCAM', 'Việc làm tại nhà bắt đóng tiền trước', 'Nhóm tuyển việc yêu cầu nạp tiền để mở nhiệm vụ rồi liên tục đòi nạp thêm.', 'viec-lam-tai-nha', 278],
    ['FAKE_RECEIPT', 'Gửi ảnh biên lai nhưng tiền chưa đến', 'Người mua gửi ảnh chuyển tiền và hối giao hàng khi số dư chưa thay đổi.', 'anh-bien-lai', 89],
    ['MONEY_MULE_RING', 'Trả công để mượn tài khoản nhận tiền', 'Một nhóm chat trả công để mình nhận tiền qua tài khoản cá nhân rồi chuyển tiếp.', 'muon-tai-khoan', 57],
    ['CHARITY_SCAM', 'Sửa mã QR trong bài kêu gọi ủng hộ', 'Bài chia sẻ giữ nguyên lời kêu gọi nhưng ảnh chuyển khoản có tên người nhận khác.', 'ung-ho-mua-mua', 211],
    ['PHISHING_QR_URL', 'Tin nhắn nhận quà dẫn đến trang đăng nhập lạ', 'Trang nhận quà đòi nhập mật khẩu và mã xác nhận mới cho xem phần thưởng.', 'nhan-qua-online', 33],
    ['URGENCY_IMPERSONATION', 'Mạo danh người quen nhờ chuyển gấp', 'Tài khoản mới nhắn mình chuyển tiền ngay và từ chối gọi lại để xác nhận.', 'nho-chuyen-gap', 45],
    ['FAKE_RECEIPT', 'Ảnh chuyển nhầm và lời nhờ hoàn qua tài khoản khác', 'Mình chỉ thấy ảnh chụp từ người nhắn, chưa thấy khoản tiền này trong ứng dụng.', 'hoan-tien-chuyen-nham', 18],
    ['INVESTMENT_TASK_SCAM', 'Hứa nhận lãi rồi yêu cầu phí rút tiền', 'Trang hiển thị số tiền lãi nhưng muốn rút thì phải đóng thêm phí.', 'phi-rut-tien', 5],
  ];
  const now = Date.now();
  return samples.map(([typology, title, body, domain, reportCount], index) => ({
    id: `community-seed-${index + 1}`,
    title,
    body,
    typology,
    domainNormalized: `${domain}.example`,
    clusterKey: `${domain}.example`,
    maskedAccount: `***${1000 + index}`,
    status: index % 3 === 0 ? 'VERIFIED' : 'UNVERIFIED',
    aiFlags: [],
    authorDeviceHash: 'community-seed',
    reportCount,
    commentCount: 0,
    isSeed: true,
    createdAt: new Date(now - (index + 1) * 3_600_000).toISOString(),
  }));
}

function createInMemoryCommunityRepo(appendAudit: (entry: AuditLogEntry) => void): CommunityRepo {
  const posts = new Map(buildSeedPosts().map((post) => [post.id, post]));
  const reports = new Map<string, Map<string, { ipHash: string; kind: 'AGREE' | QuickReplyCode; createdAt: string }>>();
  const comments = new Map<string, PostComment>();
  const summaries = new Map<string, PostSummary>();
  const flags = new Map<string, Map<string, FlagReason>>();
  const images = new Map<string, string[]>();
  /** commentId → deviceHash → các cảm xúc đã bật. */
  const reactions = new Map<string, Map<string, Set<CommentReaction>>>();

  function requirePost(id: string): CommunityPost {
    const post = posts.get(id);
    if (!post) throw new Error('Community post not found.');
    return post;
  }

  function requirePublicPost(id: string): CommunityPost {
    const post = posts.get(id);
    if (!post || (post.status !== 'UNVERIFIED' && post.status !== 'VERIFIED')) {
      throw new PostNotPublicError('Community post is not open for interaction.');
    }
    return post;
  }

  return {
    async createPost(input) {
      const post: CommunityPost = {
        severity: 'WARNING', imageCount: 0,
        ...input, id: crypto.randomUUID(), createdAt: new Date().toISOString(),
        isSeed: false, reportCount: 0, commentCount: 0, flagCount: 0,
      };
      posts.set(post.id, post);
      return post;
    },
    async publishPost(id, status) {
      const post = posts.get(id);
      if (!post || post.status !== 'HIDDEN' || post.reviewedAt !== undefined) return null;
      const updated: CommunityPost = { ...post, status };
      posts.set(id, updated);
      return updated;
    },
    async listStagedPosts(limit = 100) {
      return [...posts.values()]
        .filter((post) => post.status === 'HIDDEN' && post.reviewedAt === undefined)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id))
        .slice(0, limit);
    },
    async getPost(id) {
      return posts.get(id) ?? null;
    },
    async listCandidates(sinceIso, limit) {
      const since = Date.parse(sinceIso);
      return [...posts.values()]
        .filter((post) => post.status !== 'REJECTED' && post.status !== 'HIDDEN' && Date.parse(post.createdAt) >= since)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id))
        .slice(0, limit);
    },
    async listVerifiedSince(sinceIso, limit) {
      const since = Date.parse(sinceIso);
      return [...posts.values()]
        .filter((post) => post.status === 'VERIFIED' && Date.parse(post.createdAt) >= since)
        .sort((a, b) => b.reportCount - a.reportCount
          || b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id))
        .slice(0, limit);
    },
    async listForReview(limit) {
      return [...posts.values()]
        .filter((post) => post.status === 'PENDING_REVIEW' || post.status === 'UNVERIFIED')
        .sort((a, b) => Number(b.status === 'PENDING_REVIEW') - Number(a.status === 'PENDING_REVIEW')
          || b.reportCount - a.reportCount || b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id))
        .slice(0, limit);
    },
    async addReport(postId, deviceHash, ipHash, kind) {
      const post = requirePublicPost(postId);
      if (kind === 'THANKS') return post;
      const postReports = reports.get(postId) ?? new Map();
      if (postReports.has(deviceHash)) throw new DuplicateReportError('Device already reported this post.');
      postReports.set(deviceHash, { ipHash, kind, createdAt: new Date().toISOString() });
      reports.set(postId, postReports);
      const updated = { ...post, reportCount: post.reportCount + 1 };
      posts.set(postId, updated);
      return updated;
    },
    async removeReport(postId, deviceHash) {
      const post = requirePublicPost(postId);
      const postReports = reports.get(postId);
      if (postReports?.get(deviceHash)?.kind !== 'AGREE') return post;
      postReports.delete(deviceHash);
      const updated = { ...post, reportCount: Math.max(0, post.reportCount - 1) };
      posts.set(postId, updated);
      return updated;
    },
    async countReportsByCluster(clusterKey) {
      let count = 0;
      for (const post of posts.values()) {
        if (post.clusterKey === clusterKey) count += reports.get(post.id)?.size ?? 0;
      }
      return count;
    },
    async recentReportIpHashes(postId, sinceIso) {
      const since = Date.parse(sinceIso);
      return [...(reports.get(postId)?.values() ?? [])]
        .filter((report) => Date.parse(report.createdAt) >= since)
        .map((report) => report.ipHash);
    },
    async addComment(input) {
      const post = requirePublicPost(input.postId);
      const comment = { ...input, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
      comments.set(comment.id, comment);
      if (comment.status === 'VISIBLE') posts.set(post.id, { ...post, commentCount: post.commentCount + 1 });
      return comment;
    },
    async countRecentDeviceComments(deviceHash, sinceIso) {
      const sinceMs = Date.parse(sinceIso);
      const matching = [...comments.values()]
        .filter((comment) => comment.deviceHash === deviceHash && Date.parse(comment.createdAt) > sinceMs)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      return { count: matching.length, oldestCreatedAt: matching[0]?.createdAt };
    },
    async submitComment(input) {
      const post = requirePublicPost(input.postId);
      const nowIso = input.nowIso ?? new Date().toISOString();
      const nowMs = Date.parse(nowIso);
      if (input.hourlyLimit !== undefined) {
        const cutoffMs = nowMs - 3_600_000;
        const recent = [...comments.values()]
          .filter((comment) => comment.deviceHash === input.deviceHash && Date.parse(comment.createdAt) > cutoffMs);
        if (recent.length >= input.hourlyLimit) {
          const oldestMs = Math.min(...recent.map((comment) => Date.parse(comment.createdAt)));
          const retryAfter = Math.max(1, Math.ceil((oldestMs + 3_600_000 - nowMs) / 1000));
          throw new CommentRateLimitError(retryAfter);
        }
      }
      const parent = input.parentId ? comments.get(input.parentId) : undefined;
      if (input.parentId && (!parent || parent.postId !== input.postId || parent.status !== 'VISIBLE')) {
        throw new PostNotPublicError('Parent comment is not open for replies.');
      }
      const comment: PostComment = {
        id: crypto.randomUUID(),
        postId: input.postId,
        deviceHash: input.deviceHash,
        body: input.body,
        quickReply: input.quickReply,
        status: input.status,
        createdAt: nowIso,
        ...(parent ? { parentId: parent.parentId ?? parent.id } : {}),
      };
      let updatedPost = post;
      if (comment.status === 'VISIBLE') {
        updatedPost = { ...updatedPost, commentCount: updatedPost.commentCount + 1 };
      }
      if (input.quickReply && input.quickReply !== 'THANKS') {
        const postReports = reports.get(input.postId) ?? new Map();
        if (!postReports.has(input.deviceHash)) {
          postReports.set(input.deviceHash, { ipHash: input.ipHash ?? '', kind: input.quickReply, createdAt: nowIso });
          reports.set(input.postId, postReports);
          updatedPost = { ...updatedPost, reportCount: updatedPost.reportCount + 1 };
        }
      }
      comments.set(comment.id, comment);
      if (updatedPost !== post) posts.set(post.id, updatedPost);
      return comment;
    },
    async listComments(postId, viewerDeviceHash) {
      return [...comments.values()].filter((comment) => comment.postId === postId
        && (comment.status === 'VISIBLE' || (comment.status === 'PENDING_REVIEW' && comment.deviceHash === viewerDeviceHash)));
    },
    async readPublicSummarySnapshot(postId) {
      // No awaits: parent, count and contributing rows are captured in one synchronous turn.
      const post = posts.get(postId);
      if (!post || (post.status !== 'UNVERIFIED' && post.status !== 'VERIFIED')) return null;
      const visible = [...comments.values()].filter((comment) => comment.postId === postId && comment.status === 'VISIBLE');
      const latest = visible.sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id))
        .slice(0, 50).reverse().map((comment) => ({ ...comment }));
      return { visibleCount: visible.length, comments: latest };
    },
    async setPostStatus(id, status, rejectReason) {
      const post = posts.get(id);
      if (!post) return null;
      const updated = { ...post, status, rejectReason, reviewedAt: new Date().toISOString() };
      posts.set(id, updated);
      return updated;
    },
    async setCommentStatus(id, status) {
      const comment = comments.get(id);
      if (!comment) return null;
      const post = requirePost(comment.postId);
      const delta = Number(status === 'VISIBLE') - Number(comment.status === 'VISIBLE');
      posts.set(post.id, { ...post, commentCount: post.commentCount + delta });
      if (comment.status === 'VISIBLE' && status !== 'VISIBLE') {
        summaries.delete(comment.postId);
      }
      const updated = { ...comment, status };
      comments.set(id, updated);
      return updated;
    },
    async getSummary(postId) {
      return summaries.get(postId) ?? null;
    },
    async saveSummary(summary) {
      requirePost(summary.postId);
      summaries.set(summary.postId, summary);
    },
    async listCommentsForReview(limit) {
      return [...comments.values()]
        .filter((comment) => comment.status !== 'HIDDEN')
        .sort((a, b) => Number(b.status === 'PENDING_REVIEW') - Number(a.status === 'PENDING_REVIEW')
          || b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id))
        .slice(0, Math.max(0, limit));
    },
    async moderateWithAudit({ id, target, action, reason, analystName, sessionId }) {
      if ((action === 'REJECT' && !reason) || (target === 'comment' && action === 'VERIFY')) {
        throw new Error('Invalid community moderation action.');
      }
      if (target === 'comment' && (action === 'DISMISS' || action === 'RESTORE')) {
        throw new Error('Invalid community moderation action.');
      }
      const content = target === 'post' ? posts.get(id) : comments.get(id);
      if (!content) return { outcome: 'not_found' };
      const allowed = action === 'APPROVE' ? content.status === 'PENDING_REVIEW'
        : action === 'RESTORE' ? (content.status === 'HIDDEN' || content.status === 'REJECTED')
          && (content as CommunityPost).reviewedAt !== undefined
        : action === 'VERIFY' ? content.status === 'PENDING_REVIEW' || content.status === 'UNVERIFIED'
        : action === 'DISMISS' ? (content.status === 'UNVERIFIED' || content.status === 'VERIFIED')
          && ((content as CommunityPost).flagCount ?? 0) > 0
        : content.status === 'PENDING_REVIEW' || content.status === 'UNVERIFIED'
          || content.status === 'VERIFIED' || content.status === 'VISIBLE';
      if (!allowed) return { outcome: 'conflict' };
      const clearsFlags = target === 'post' && action !== 'REJECT' && action !== 'HIDE';

      // Stage everything before touching the store. The synchronous audit append may throw;
      // no public state, counter or summary changes are then committed. No await splits this
      // in-process transaction, so another moderation request cannot interleave with it.
      const updated = target === 'post' ? {
        ...content as CommunityPost,
        status: action === 'DISMISS' ? content.status as PostStatus
          : ({ APPROVE: 'UNVERIFIED', RESTORE: 'UNVERIFIED', VERIFY: 'VERIFIED', REJECT: 'REJECTED', HIDE: 'HIDDEN' } as const)[action],
        rejectReason: action === 'REJECT' ? reason : undefined,
        reviewedAt: new Date().toISOString(),
        ...(clearsFlags ? { flagCount: 0 } : {}),
      } : {
        ...content as PostComment,
        status: action === 'APPROVE' ? 'VISIBLE' as const : 'HIDDEN' as const,
      };
      const comment = target === 'comment' ? content as PostComment : undefined;
      const parent = comment ? requirePost(comment.postId) : undefined;
      appendAudit({
        actor: 'HUMAN_ANALYST', action: `COMMUNITY_${action}`, targetId: id,
        metadata: { target, ...(reason ? { reason } : {}), analystName, sessionId },
      });
      if (comment && parent) {
        const delta = Number(updated.status === 'VISIBLE') - Number(comment.status === 'VISIBLE');
        posts.set(parent.id, { ...parent, commentCount: parent.commentCount + delta });
        if (comment.status === 'VISIBLE' && updated.status !== 'VISIBLE') summaries.delete(parent.id);
        comments.set(id, updated as PostComment);
      } else {
        posts.set(id, updated as CommunityPost);
        if (clearsFlags) flags.delete(id);
      }
      return { outcome: 'updated', content: updated };
    },
    async listForOps(limit) {
      return [...posts.values()]
        .filter((post) => post.status !== 'HIDDEN' || post.reviewedAt !== undefined)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id))
        .slice(0, limit);
    },
    async deletePostWithAudit({ id, analystName, sessionId }) {
      const post = posts.get(id);
      if (!post) return false;
      appendAudit({
        actor: 'HUMAN_ANALYST', action: 'COMMUNITY_DELETE', targetId: id,
        metadata: { target: 'post', title: post.title, analystName, sessionId },
      });
      posts.delete(id);
      for (const [commentId, comment] of comments) {
        if (comment.postId === id) { comments.delete(commentId); reactions.delete(commentId); }
      }
      for (const store of [reports, summaries, flags, images]) store.delete(id);
      return true;
    },
    async toggleCommentReaction(commentId, deviceHash, emoji) {
      const comment = comments.get(commentId);
      if (!comment || comment.status !== 'VISIBLE') throw new PostNotPublicError('Comment is not open for reactions.');
      requirePublicPost(comment.postId);
      const byDevice = reactions.get(commentId) ?? new Map<string, Set<CommentReaction>>();
      const mine = byDevice.get(deviceHash) ?? new Set<CommentReaction>();
      if (!mine.delete(emoji)) mine.add(emoji);
      byDevice.set(deviceHash, mine);
      reactions.set(commentId, byDevice);
      const counts: Partial<Record<CommentReaction, number>> = {};
      for (const set of byDevice.values()) for (const e of set) counts[e] = (counts[e] ?? 0) + 1;
      return counts;
    },
    async listCommentReactions(commentIds) {
      return commentIds.flatMap((commentId) => [...(reactions.get(commentId) ?? [])]
        .flatMap(([deviceHash, set]) => [...set].map((emoji) => ({ commentId, emoji, deviceHash }))));
    },
    async addFlag(postId, deviceHash, _ipHash, reason, threshold) {
      const post = requirePublicPost(postId);
      const postFlags = flags.get(postId) ?? new Map<string, FlagReason>();
      if (postFlags.has(deviceHash)) throw new DuplicateReportError('Device already flagged this post.');
      postFlags.set(deviceHash, reason);
      flags.set(postId, postFlags);
      const flagCount = (post.flagCount ?? 0) + 1;
      const updated: CommunityPost = { ...post, flagCount, status: flagCount === threshold ? 'PENDING_REVIEW' : post.status };
      if (flagCount === threshold) {
        appendAudit({ actor: 'CONSUMER', action: 'COMMUNITY_AUTO_HOLD', targetId: postId, metadata: { flagCount } });
      }
      posts.set(postId, updated);
      return updated;
    },
    async listFlagReasons(postIds) {
      return postIds.flatMap((postId) => [...(flags.get(postId)?.values() ?? [])].map((reason) => ({ postId, reason })));
    },
    async saveImages(postId, dataUrls) {
      if (dataUrls.length) images.set(postId, [...dataUrls]);
    },
    async getImage(postId, position) {
      return images.get(postId)?.[position] ?? null;
    },
    async listReportBursts(sinceIso, limit) {
      const since = Date.parse(sinceIso);
      const bursts = [];
      for (const [postId, postReports] of reports) {
        const post = posts.get(postId);
        if (!post || (post.status !== 'UNVERIFIED' && post.status !== 'VERIFIED')) continue;
        const recent = [...postReports.values()].filter((report) => Date.parse(report.createdAt) >= since);
        const distinctIps = new Set(recent.map((report) => report.ipHash)).size;
        if (recent.length >= 20 && distinctIps <= 3) bursts.push({ post, reports: recent.length, distinctIps });
      }
      return bursts.sort((a, b) => b.reports - a.reports
        || b.post.createdAt.localeCompare(a.post.createdAt) || a.post.id.localeCompare(b.post.id))
        .slice(0, Math.max(0, Math.min(limit, 100)));
    },
  };
}

export function createInMemoryRepos(options: {
  /** Synchronous audit storage precondition; a thrown failure leaves the transaction uncommitted. */
  beforeAuditAppend?: (entry: AuditLogEntry) => void;
} = {}): FinShieldRepos {
  const alerts: ScamAlertRecord[] = buildSeedAlerts();
  const policies: PolicyRuleAST[] = buildSeedPolicies();
  const patterns: ScamPatternRecord[] = buildSeedPatterns();
  const guardians = new Map<string, GuardianApprovalRequest>();
  const investigations: OpsInvestigationResult[] = [];
  const evalRuns: EvalRunSummary[] = [
    {
      id: 'eval-seed-01',
      runName: 'Baseline Synthetic Benchmark (Pre-Run)',
      totalCases: 60,
      recallCritical: 0.94,
      fprLegit: 0.03,
      p95FastMs: 118,
      avgCostVnd: 18,
      promptInjectionResistance: 1.0,
      createdAt: new Date('2026-11-25T16:00:00.000Z').toISOString(),
    },
  ];
  const apiKeyCounts = new Map<string, number>([[DEFAULT_SANDBOX_API_KEY, 0]]);
  const auditLogs: AuditLogEntry[] = [];
  function appendAudit(entry: AuditLogEntry): void {
    const saved = {
      ...entry,
      id: entry.id ?? `aud-${crypto.randomUUID().slice(0, 8)}`,
      createdAt: entry.createdAt ?? new Date().toISOString(),
    };
    options.beforeAuditAppend?.(saved);
    auditLogs.unshift(saved);
  }

  return {
    community: createInMemoryCommunityRepo(appendAudit),
    alerts: {
      async upsertAlert(input: UpsertAlertInput): Promise<ScamAlertRecord> {
        const existing = alerts.find((a) => a.verdictId === input.verdictId);
        if (existing) {
          existing.riskScore = Math.max(existing.riskScore, input.riskScore);
          existing.userReported = existing.userReported || input.userReported;
          if (input.userReported) existing.source = 'USER_REPORT';
          return existing;
        }
        const created: ScamAlertRecord = {
          id: `alert-${crypto.randomUUID().slice(0, 8)}`,
          verdictId: input.verdictId,
          typology: input.typology,
          riskScore: input.riskScore,
          riskLevel: input.riskLevel,
          amountVnd: input.amountVnd,
          maskedAccount: input.maskedAccount,
          recipientAccountHash: input.recipientAccountHash,
          domainNormalized: input.domainNormalized,
          deviceHash: input.deviceHash,
          accountAgeDays: input.accountAgeDays,
          piiRedactedPreview: input.piiRedactedPreview,
          signals: input.signals,
          status: 'NEW',
          source: input.source,
          userReported: input.userReported,
          createdAt: new Date().toISOString(),
        };
        alerts.unshift(created);
        return created;
      },
      async escalateUserReport(verdictId: string): Promise<ScamAlertRecord | null> {
        const existing = alerts.find((a) => a.verdictId === verdictId);
        if (!existing) return null;
        existing.userReported = true;
        existing.source = 'USER_REPORT';
        return existing;
      },
      async getById(id: string): Promise<ScamAlertRecord | null> {
        return alerts.find((a) => a.id === id) ?? null;
      },
      async listAlerts(limit = 50): Promise<ScamAlertRecord[]> {
        return alerts.slice(0, limit);
      },
      async updateStatus(id: string, status: ScamAlertRecord['status']): Promise<ScamAlertRecord | null> {
        const found = alerts.find((a) => a.id === id);
        if (!found) return null;
        found.status = status;
        return found;
      },
    },

    policies: {
      async listActivePolicies(now = new Date()): Promise<PolicyRuleAST[]> {
        return policies.filter(
          (p) => p.status === 'ACTIVE' && (!p.expiresAt || new Date(p.expiresAt) > now),
        );
      },
      async listAllPolicies(): Promise<PolicyRuleAST[]> {
        return [...policies];
      },
      async getById(id: string): Promise<PolicyRuleAST | null> {
        return policies.find((p) => p.id === id) ?? null;
      },
      async saveDraft(rule: PolicyRuleAST): Promise<PolicyRuleAST> {
        const idx = policies.findIndex((p) => p.id === rule.id || p.code === rule.code);
        if (idx >= 0) {
          policies[idx] = rule;
        } else {
          policies.unshift(rule);
        }
        return rule;
      },
      async approvePolicy(
        id: string,
        analystName: string,
        overrides?: { effect?: PolicyEffect; minAmountVnd?: number },
      ): Promise<PolicyRuleAST> {
        const found = policies.find((p) => p.id === id);
        if (!found) throw new Error(`Policy ${id} not found`);
        found.status = 'ACTIVE';
        found.approvedByHuman = analystName;
        if (!found.isProtected) {
          found.expiresAt = new Date(Date.now() + DEMO_POLICY_TTL_HOURS * 3_600_000).toISOString();
        }
        if (overrides?.effect) found.effect = overrides.effect;
        if (overrides?.minAmountVnd !== undefined) {
          found.conditions = { ...found.conditions, minAmountVnd: overrides.minAmountVnd };
        }
        return found;
      },
      async revokePolicy(id: string, analystName: string): Promise<PolicyRuleAST> {
        const found = policies.find((p) => p.id === id);
        if (!found) throw new Error(`Policy ${id} not found`);
        if (found.isProtected) throw new ProtectedPolicyError(id);
        found.status = 'REVOKED';
        found.approvedByHuman = analystName;
        return found;
      },
      async expireStalePolicies(now = new Date()): Promise<number> {
        let count = 0;
        for (const p of policies) {
          if (p.status === 'ACTIVE' && !p.isProtected && p.expiresAt && new Date(p.expiresAt) <= now) {
            p.status = 'EXPIRED';
            count += 1;
          }
        }
        return count;
      },
    },

    patterns: {
      async searchPatterns(query: string, limit = 3): Promise<ScamPatternRecord[]> {
        const tokens = query
          .toLowerCase()
          .split(/\s+/)
          .filter((t) => t.length >= 2);
        if (tokens.length === 0) return patterns.slice(0, limit);
        return patterns
          .map((p) => {
            const hay = `${p.title} ${p.patternText}`.toLowerCase();
            const hits = tokens.reduce((acc, tok) => acc + (hay.includes(tok) ? 1 : 0), 0);
            return { p, hits };
          })
          .filter((x) => x.hits > 0)
          .sort((a, b) => b.hits - a.hits)
          .slice(0, limit)
          .map((x) => x.p);
      },
      async listAll(): Promise<ScamPatternRecord[]> {
        return [...patterns];
      },
    },

    guardian: {
      async createRequest(input: CreateGuardianInput): Promise<GuardianApprovalRequest> {
        const now = Date.now();
        const req: GuardianApprovalRequest = {
          requestId: `grd-${crypto.randomUUID().slice(0, 8)}`,
          alertId: input.alertId,
          senderAlias: input.senderAlias,
          guardianName: input.guardianName,
          amountVnd: input.amountVnd,
          riskSummary: input.riskSummary,
          status: 'PENDING',
          shareToken: crypto.randomBytes(16).toString('hex'),
          expiresAt: new Date(now + GUARDIAN_TOKEN_TTL_MINUTES * 60_000).toISOString(),
          createdAt: new Date(now).toISOString(),
        };
        guardians.set(req.shareToken, req);
        return req;
      },
      async getByToken(token: string): Promise<GuardianApprovalRequest | null> {
        return guardians.get(token) ?? null;
      },
      async respondByToken(token, decision): Promise<GuardianApprovalRequest> {
        const found = guardians.get(token);
        if (!found) throw new GuardianNotFoundError(token);
        if (new Date(found.expiresAt) <= new Date()) throw new GuardianExpiredError();
        if (found.status !== 'PENDING') throw new GuardianAlreadyRespondedError();
        found.status = decision;
        found.respondedAt = new Date().toISOString();
        return found;
      },
    },

    investigations: {
      async saveInvestigation(result: OpsInvestigationResult): Promise<OpsInvestigationResult> {
        investigations.unshift(result);
        return result;
      },
      async listRecent(limit = 20): Promise<OpsInvestigationResult[]> {
        return investigations.slice(0, limit);
      },
    },

    evalRuns: {
      async saveRun(run: EvalRunSummary): Promise<EvalRunSummary> {
        evalRuns.unshift(run);
        return run;
      },
      async getLatest(): Promise<EvalRunSummary | null> {
        return evalRuns[0] ?? null;
      },
    },

    apiKeys: {
      async verifyAndIncrement(apiKey: string): Promise<boolean> {
        if (!apiKeyCounts.has(apiKey)) return false;
        apiKeyCounts.set(apiKey, (apiKeyCounts.get(apiKey) ?? 0) + 1);
        return true;
      },
      async getKeyStats(apiKey: string) {
        if (!apiKeyCounts.has(apiKey)) return null;
        return {
          keyPrefix: `${apiKey.slice(0, 16)}...`,
          requestCount: apiKeyCounts.get(apiKey) ?? 0,
          rateLimitPerMin: API_V1_RATE_LIMIT_PER_MIN,
        };
      },
    },

    audit: {
      async append(entry: AuditLogEntry): Promise<void> {
        appendAudit(entry);
      },
      async listRecent(limit = 50): Promise<AuditLogEntry[]> {
        return auditLogs.slice(0, limit);
      },
    },
  };
}
