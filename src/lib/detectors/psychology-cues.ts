import type { ForensicsSignal, RiskLevel, ScamTypology } from '@/shared/types';

interface CuePhaseRule {
  id: string;
  phase: string;
  title: string;
  severity: RiskLevel;
  scoreDelta: number;
  keywords: string[];
}

const PSYCHOLOGY_PHASES: CuePhaseRule[] = [
  {
    id: 'psych-coercion',
    phase: 'COERCION',
    title: 'Ngôn ngữ đe dọa / tạo hoảng loạn',
    severity: 'HIGH',
    scoreDelta: 25,
    keywords: [
      'rửa tiền',
      'lệnh bắt',
      'khởi tố',
      'tạm giam',
      'cắt điện',
      'phong tỏa tài khoản',
      'phạt nguội',
      'truy nã',
      'viện kiểm sát',
    ],
  },
  {
    id: 'psych-urgency',
    phase: 'URGENCY',
    title: 'Thúc ép chuyển tiền khẩn cấp',
    severity: 'CAUTION',
    scoreDelta: 20,
    keywords: [
      'chuyển ngay',
      'trong 15 phút',
      'trong 5 phút',
      'gấp lắm',
      'không kịp hủy',
      'khẩn cấp',
      'ngay lập tức',
      'đóng băng ngay',
      'hết hạn hôm nay',
    ],
  },
  {
    id: 'psych-isolation',
    phase: 'ISOLATION',
    title: 'Dấu hiệu cô lập nạn nhân',
    severity: 'HIGH',
    scoreDelta: 25,
    keywords: [
      'tuyệt đối giữ bí mật',
      'giữ bí mật',
      'không nói cho người nhà',
      'không nói với ai',
      'vào phòng riêng',
      'không được tắt máy',
    ],
  },
  {
    id: 'psych-takeover',
    phase: 'TAKEOVER',
    title: 'Dấu hiệu chiếm quyền thiết bị / OTP',
    severity: 'CRITICAL',
    scoreDelta: 35,
    keywords: [
      'tải file apk',
      'tải apk',
      'cài vneid',
      'vneid apk',
      'vneid bản mới',
      'chia sẻ màn hình',
      'sinh trắc học hộ',
    ],
  },
];

const AUTHORITY_HINTS = ['công an', 'lệnh bắt', 'khởi tố', 'vneid', 'phạt nguội', 'tòa án', 'viện kiểm sát', 'rửa tiền'];
const INVESTMENT_HINTS = ['việc nhẹ', 'lương cao', 'hoa hồng', 'nạp nhiệm vụ', 'đầu tư', 'lợi nhuận'];
const URGENCY_HINTS = ['shipper', 'giao hàng', 'hội viên', 'bưu cục'];

const credentialAction = /(?:cung cấp|đọc|gửi|nhắn|chia sẻ|đưa|đòi|yêu cầu|xin|nhập)(?:\s+(?:lại|qua|cho|tôi|em|anh|chị|mình|bên)){0,5}\s+(?:(?:mã\s+)?otp|mật khẩu|mã pin|mã đăng nhập|mã xác thực)(?![\p{L}\p{N}])/u;
const subscriptionThreat = /(?:nhầm(?: đăng ký)?|đã đăng ký|tự động gia hạn).{0,22}(?:gói|hội viên|thuê bao)|(?:tự|sẽ) trừ tiền.{0,32}(?:hủy|huỷ|mỗi (?:tháng|tuần))|(?:dọa|đe dọa).{0,30}(?:hủy|huỷ) gói/u;
const transactionCues = [
  { id: 'psych-withdrawal-fee', typology: 'INVESTMENT_TASK_SCAM', severity: 'HIGH', scoreDelta: 30,
    pattern: /(?:nộp|đóng|thanh toán).{0,24}(?:thuế|phí).{0,65}rút|(?:rút (?:lãi|tiền|vốn)|giải ngân).{0,58}(?:nộp|đóng|chuyển).{0,18}(?:thuế|phí)|(?:nạp|ứng) tiền.{0,35}(?:nhiệm vụ|hoa hồng|mua đơn)/u,
    title: 'Yêu cầu ứng tiền hoặc nộp phí để rút tiền' },
  { id: 'psych-account-rental', typology: 'MONEY_MULE_RING', severity: 'HIGH', scoreDelta: 30,
    pattern: /(?:thuê|cho mượn).{0,24}tài khoản (?:ngân hàng|nhận tiền|thanh toán)|(?:cho|để) (?:tôi|em|anh|chị|bên tôi) mượn tài khoản|tài khoản thuê/u,
    title: 'Yêu cầu thuê hoặc mượn tài khoản nhận tiền' },
  { id: 'psych-refund', typology: 'PHISHING_QR_URL', severity: 'HIGH', scoreDelta: 25,
    pattern: /(?:quét mã|bấm (?:vào )?(?:link|liên kết)|đăng nhập|chuyển (?:tiền|phí)).{0,45}(?:hoàn tiền|hoàn phí|hoàn cọc|bồi hoàn)|(?:hoàn tiền|hoàn phí|hoàn cọc).{0,45}(?:quét mã|nhập mã|đăng nhập|nộp phí)/u,
    title: 'Yêu cầu quét mã, đăng nhập hoặc chuyển phí để hoàn tiền' },
  { id: 'psych-emergency-payment', typology: 'URGENCY_IMPERSONATION', severity: 'HIGH', scoreDelta: 25,
    pattern: /(?:cấp cứu|tai nạn).{0,52}(?:chuyển|gửi|đóng|nộp).{0,28}(?:viện phí|tiền|phí)|(?:chuyển|gửi).{0,20}(?:viện phí|phí cấp cứu).{0,20}(?:ngay|gấp)/u,
    title: 'Yêu cầu chuyển tiền viện phí trong tình huống cấp cứu' },
  { id: 'psych-deposit', typology: 'URGENCY_IMPERSONATION', severity: 'CAUTION', scoreDelta: 15,
    pattern: /(?:chuyển|gửi|nộp|đóng).{0,22}(?:tiền cọc|đặt cọc)|đặt cọc trước.{0,24}(?:nhận|giữ|giao|mở)/u,
    title: 'Yêu cầu chuyển tiền đặt cọc trước' },
] as const;

const marketplaceTypology = 'URGENCY_IMPERSONATION' satisfies ScamTypology;
const marketplaceContext = /rao bán|đăng bán|thanh lý|giá thị trường|người bán|món hàng|mặt hàng|chốt đơn|giữ hàng/u;
const upfrontPayment = /(?:chuyển(?: khoản| tiền)?|gửi|nộp|đóng)[^.!?;\n]{0,22}(?:tiền cọc|đặt cọc)|(?:gửi|nộp|đóng) cọc|(?:chuyển khoản|chuyển tiền|thanh toán|trả tiền|(?:đặt )?cọc)(?: [\d.,]+ ?(?:k|đ|đồng|nghìn|triệu)?)? trước|(?:phải|cần|yêu cầu) đặt cọc/gu;
const marketplaceCues = [
  { id: 'psych-marketplace-price', title: 'Giá rao thấp bất thường', scoreDelta: 15,
    pattern: /rẻ bất thường|(?:nửa|1\/2) giá thị trường|(?:rẻ hơn|thấp hơn) giá thị trường (?:đến |tới )?[5-9]\d ?%|giá rẻ khó tin/u },
  { id: 'psych-marketplace-no-cod', title: 'Từ chối thu hộ hoặc kiểm hàng', scoreDelta: 15,
    pattern: /không (?:nhận |hỗ trợ |cho |cho phép |có )?(?:cod(?![\p{L}\p{N}])|thu hộ|thanh toán khi nhận hàng|kiểm (?:tra )?hàng|đồng kiểm)/u },
  { id: 'psych-marketplace-scarcity', title: 'Thúc chốt đơn vì sắp hết hàng', scoreDelta: 15,
    pattern: /(?:chỉ )?còn (?:1|một) (?:sản phẩm|chiếc|cái|suất)|chốt (?:đơn )?ngay kẻo hết/u },
  { id: 'psych-marketplace-off-platform', title: 'Chuyển trao đổi sang kênh riêng', scoreDelta: 10,
    pattern: /(?:nhắn|trao đổi|liên hệ|chat|kết bạn)[^.!?;\n]{0,24}(?:zalo|telegram)(?![\p{L}\p{N}])/u },
] as const;

export function analyzeMarketplaceCues(text: string): ForensicsSignal[] {
  const normalized = text.normalize('NFC').toLowerCase().replace(/[^\S\n]+/gu, ' ');
  if (!marketplaceContext.test(normalized)) return [];

  const upfrontMatch = [...normalized.matchAll(upfrontPayment)].find(({ index }) => {
    const prefix = normalized.slice(Math.max(0, index - 40), index);
    return !/(?:không|đừng|chớ)(?: (?:cần|yêu cầu|phải|được|nên|nhận|bao giờ))* $/u.test(prefix);
  });
  const asksForUpfrontPayment = upfrontMatch !== undefined;
  const hits = marketplaceCues
    .map(cue => ({ ...cue, phrase: normalized.match(cue.pattern)?.[0] }))
    .filter(cue => cue.phrase !== undefined);
  // Giá thấp, hàng sắp hết hoặc chat riêng cũng xuất hiện trong giao dịch hợp lệ.
  if (!(asksForUpfrontPayment || hits.some(cue => cue.id === 'psych-marketplace-no-cod'))) return [];
  if (hits.length + Number(asksForUpfrontPayment) < 2) return [];

  const cues = upfrontMatch
    ? [...hits, { id: 'psych-marketplace-upfront', title: 'Yêu cầu đặt cọc hoặc thanh toán trước', scoreDelta: 20, phrase: upfrontMatch[0] }]
    : hits;
  return cues.map(({ id, title, scoreDelta, phrase }) => ({
    id, title, scoreDelta, evidence: `Phát hiện cụm từ: ${phrase}`, layer: 'DETERMINISTIC', category: 'PSYCHOLOGY', severity: 'CAUTION',
  }));
}

function inferTypology(normalizedText: string, cueScore: number): ScamTypology {
  if (AUTHORITY_HINTS.some((kw) => normalizedText.includes(kw))) {
    return 'AUTHORITY_IMPERSONATION';
  }
  if (INVESTMENT_HINTS.some((kw) => normalizedText.includes(kw))) {
    return 'INVESTMENT_TASK_SCAM';
  }
  if (URGENCY_HINTS.some((kw) => normalizedText.includes(kw)) || cueScore >= 30) {
    return 'URGENCY_IMPERSONATION';
  }
  return 'LEGITIMATE';
}

/**
 * Scores 4-phase Vietnamese psychological manipulation cues and active suspicious call state.
 */
export function analyzePsychologyCues(
  text?: string,
  isOnSuspiciousCall?: boolean,
): { cueScore: number; preliminaryTypology: ScamTypology; signals: ForensicsSignal[] } {
  const normalized = (text ?? '').normalize('NFC').toLowerCase();
  // Ignore explicit safety advice without suppressing a separate request later in the message.
  const cueText = normalized.replace(
    new RegExp('(?<![\\p{L}\\p{N}])(?:không(?:\\s+(?:bao giờ|nên|được))?|đừng|chớ)\\s+' + credentialAction.source, 'gu'),
    (phrase, offset: number) => {
      const prefix = normalized.slice(Math.max(0, offset - 40), offset);
      return /(?:nếu|nếu như|trường hợp)(?:\s+(?:bạn|anh|chị|em))?\s+$/u.test(prefix) ? phrase : ' ';
    },
  );
  const signals: ForensicsSignal[] = [];
  let totalScore = 0;
  // A claimed authority plus a coercive request is stronger evidence than either alone.
  const authorityClaim = /công an|cán bộ|thanh tra|viện kiểm sát|tòa án|bắt giữ|vneid/iu.test(cueText);
  const asksForCredentials = credentialAction.test(cueText);
  const coerciveRequest = asksForCredentials || /(?:chuyển|nộp).{0,35}tài khoản tạm giữ|(?:dọa|đe dọa).{0,45}(?:đóng phí|nộp tiền)|(?:yêu cầu|bắt).{0,20}giữ bí mật|(?:giao|cấp) quyền điều khiển|(?:cài|cập nhật).{0,70}(?:ngoài cửa hàng|\bapk\b)/u.test(cueText);
  if (authorityClaim && coerciveRequest) {
    signals.push({ id: 'psych-authority-request', layer: 'DETERMINISTIC', category: 'PSYCHOLOGY',
      severity: 'CRITICAL', title: 'Mạo danh cơ quan kèm yêu cầu nguy hiểm',
      evidence: 'Nội dung kết hợp danh nghĩa cơ quan với yêu cầu chuyển tiền, giữ bí mật hoặc trao quyền truy cập.',
      scoreDelta: 35 });
    totalScore += 35;
  }

  if (normalized) {
    for (const rule of PSYCHOLOGY_PHASES) {
      const hits = rule.keywords.filter((kw) => cueText.includes(kw));
      if (rule.phase === 'COERCION' && subscriptionThreat.test(cueText)) hits.push('dọa thu phí thuê bao');
      if (rule.phase === 'TAKEOVER' && asksForCredentials) hits.push('yêu cầu thông tin đăng nhập');
      if (hits.length === 0) continue;
      totalScore += rule.scoreDelta;
      signals.push({
        id: rule.id,
        layer: 'DETERMINISTIC',
        category: 'PSYCHOLOGY',
        severity: rule.severity,
        title: rule.title,
        evidence: `Phát hiện cụm từ (${rule.phase}): ${hits.slice(0, 3).join(', ')}`,
        scoreDelta: rule.scoreDelta,
      });
    }
  }

  const marketplace = analyzeMarketplaceCues(normalized);
  signals.push(...marketplace);
  totalScore += marketplace.reduce((sum, signal) => sum + signal.scoreDelta, 0);
  const marketplaceUpfront = marketplace.some(signal => signal.id === 'psych-marketplace-upfront');
  const transactionMatches = transactionCues.filter(rule =>
    !(marketplaceUpfront && rule.id === 'psych-deposit') && rule.pattern.test(cueText),
  );
  for (const { id, title, severity, scoreDelta } of transactionMatches) {
    totalScore += scoreDelta;
    signals.push({ id, title, severity, scoreDelta, layer: 'DETERMINISTIC', category: 'PSYCHOLOGY', evidence: title });
  }

  if (isOnSuspiciousCall) {
    totalScore += 30;
    signals.push({
      id: 'psych-active-call',
      layer: 'DETERMINISTIC',
      category: 'PSYCHOLOGY',
      severity: 'HIGH',
      title: 'Đang trong cuộc gọi nghi vấn khi thao tác',
      evidence: 'Trạng thái isOnSuspiciousCall=true làm tăng mạnh rủi ro thao túng.',
      scoreDelta: 30,
    });
  }

  const cueScore = Math.min(100, totalScore);
  const preliminaryTypology = authorityClaim && coerciveRequest ? 'AUTHORITY_IMPERSONATION'
    : transactionMatches[0]?.typology ?? (marketplace.length ? marketplaceTypology : inferTypology(normalized, cueScore));

  return { cueScore, preliminaryTypology, signals };
}
