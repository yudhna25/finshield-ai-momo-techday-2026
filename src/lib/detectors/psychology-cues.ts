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
      'hội viên 4 triệu',
      '4 triệu/tháng',
      'cắt điện',
      'phong tỏa tài khoản',
      'phạt nguội',
      'truy nã',
      'viện kiểm sát',
      'bấm nhầm gói',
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
      'đọc mã otp',
      'cung cấp otp',
      'cung cấp mã otp',
      'sinh trắc học hộ',
    ],
  },
];

const AUTHORITY_HINTS = ['công an', 'lệnh bắt', 'khởi tố', 'vneid', 'phạt nguội', 'tòa án', 'viện kiểm sát', 'rửa tiền'];
const INVESTMENT_HINTS = ['việc nhẹ', 'lương cao', 'hoa hồng', 'nạp nhiệm vụ', 'đầu tư', 'lợi nhuận'];
const URGENCY_HINTS = ['shipper', 'hội viên', 'bấm nhầm', '4 triệu'];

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
  // Remove only the prohibited OTP action. Other requests in the same message still count.
  const cueText = normalized.replace(
    /(?<![\p{L}\p{N}])(?:không(?:\s+(?:bao giờ|nên|được))?|đừng|chớ)\s+(?:cung cấp|đọc)\s+(?:mã\s+)?otp\b/gu,
    (phrase, offset: number) => {
      const prefix = normalized.slice(Math.max(0, offset - 40), offset);
      return /(?:nếu|nếu như|trường hợp)(?:\s+(?:bạn|anh|chị|em))?\s+$/u.test(prefix) ? phrase : ' ';
    },
  );
  const signals: ForensicsSignal[] = [];
  let totalScore = 0;
  // A claimed authority plus a coercive request is stronger evidence than either alone.
  const authorityClaim = /công an|cán bộ|thanh tra|viện kiểm sát|tòa án|bắt giữ|vneid/iu.test(cueText);
  const coerciveRequest = /(?:đòi|yêu cầu|xin)\s+(?:mã\s+)?otp|(?:chuyển|nộp).{0,35}tài khoản tạm giữ|(?:dọa|đe dọa).{0,45}(?:đóng phí|nộp tiền)|(?:yêu cầu|bắt).{0,20}giữ bí mật|(?:giao|cấp) quyền điều khiển|(?:cài|cập nhật).{0,45}(?:ngoài cửa hàng|\bapk\b)/iu.test(cueText);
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
  const preliminaryTypology = authorityClaim && coerciveRequest ? 'AUTHORITY_IMPERSONATION' : inferTypology(normalized, cueScore);

  return { cueScore, preliminaryTypology, signals };
}
