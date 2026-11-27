import type { RiskLevel } from '@/shared/types';

export type ShieldPulsePhase = 'idle' | 'scanning' | 'safe' | 'caution' | 'high' | 'critical';

export interface ShieldPulseSpec {
  phase: ShieldPulsePhase;
  labelVi: string;
  sublabelVi: string;
  /** CSS pulse duration in seconds (slower = calm, faster = urgent). */
  durationSec: number;
  /** Number of concentric radar pulse rings (1 calm, 2 heightened, 3 critical). */
  ringCount: 1 | 2 | 3;
  /** Semantic CSS custom property for stroke/fill accent. */
  accentVar: string;
  softVar: string;
  borderVar: string;
  inkVar: string;
  /** SVG ECG/heartbeat path scaled inside 0..120 x 0..24 viewBox. */
  wavePath: string;
}

const CALM_WAVE = 'M 2 12 L 26 12 L 34 8 L 41 16 L 48 6 L 55 15 L 62 12 L 118 12';
const SCAN_WAVE = 'M 2 12 L 18 12 L 26 5 L 34 19 L 42 5 L 50 19 L 58 12 L 76 12 L 84 6 L 92 18 L 100 12 L 118 12';
const URGENT_WAVE = 'M 2 12 L 12 12 L 18 3 L 24 21 L 30 3 L 36 21 L 42 12 L 54 12 L 60 2 L 66 22 L 72 2 L 78 22 L 84 12 L 96 12 L 102 4 L 108 20 L 114 12 L 118 12';

/**
 * B4 — Shield Pulse (ADR-008 Tier B):
 * Maps live consumer shield status + verdict risk level to meaningful pulse cadence:
 * - Calm/safe: slow 3.4s emerald pulse
 * - Scanning: active 1.6s brand pulse
 * - Caution / Active call preview: alert 1.45s amber pulse
 * - High: urgent 0.95s danger pulse
 * - Critical: rapid 0.68s danger alarm pulse
 */
export function resolveShieldPulse(input: {
  isRunning: boolean;
  riskLevel?: RiskLevel | null;
  isOnSuspiciousCall?: boolean;
}): ShieldPulseSpec {
  if (input.isRunning) {
    return {
      phase: 'scanning',
      labelVi: 'Đang soi 4 tầng bảo vệ',
      sublabelVi: 'Quét L1 · Kho thủ đoạn · Vision AI · Luật Ops',
      durationSec: 1.6,
      ringCount: 2,
      accentVar: 'var(--fs-brand)',
      softVar: 'var(--fs-brand-soft)',
      borderVar: 'var(--fs-brand-border)',
      inkVar: 'var(--fs-brand-ink)',
      wavePath: SCAN_WAVE,
    };
  }

  switch (input.riskLevel) {
    case 'CRITICAL':
      return {
        phase: 'critical',
        labelVi: 'Nhịp báo động đỏ · Rất nguy hiểm',
        sublabelVi: 'Dừng chuyển tiền, cúp máy và kiểm chứng ngay',
        durationSec: 0.68,
        ringCount: 3,
        accentVar: 'var(--fs-danger)',
        softVar: 'var(--fs-danger-soft)',
        borderVar: 'var(--fs-danger-border)',
        inkVar: 'var(--fs-danger-ink)',
        wavePath: URGENT_WAVE,
      };
    case 'HIGH':
      return {
        phase: 'high',
        labelVi: 'Nhịp cảnh báo gấp · Rủi ro cao',
        sublabelVi: 'Nhiều dấu hiệu thao túng, nên hỏi ý kiến người thân',
        durationSec: 0.95,
        ringCount: 2,
        accentVar: 'var(--fs-danger)',
        softVar: 'var(--fs-danger-soft)',
        borderVar: 'var(--fs-danger-border)',
        inkVar: 'var(--fs-danger-ink)',
        wavePath: URGENT_WAVE,
      };
    case 'CAUTION':
      return {
        phase: 'caution',
        labelVi: 'Nhịp cảnh giác · Cần thận trọng',
        sublabelVi: 'Đối chiếu kỹ tên người nhận trước khi xác nhận',
        durationSec: 1.45,
        ringCount: 2,
        accentVar: 'var(--fs-warn)',
        softVar: 'var(--fs-warn-soft)',
        borderVar: 'var(--fs-warn-border)',
        inkVar: 'var(--fs-warn-ink)',
        wavePath: SCAN_WAVE,
      };
    case 'SAFE':
      return {
        phase: 'safe',
        labelVi: 'Nhịp lá chắn ổn định · An toàn',
        sublabelVi: 'Chưa phát hiện dấu hiệu lừa đảo hay luật chặn',
        durationSec: 3.4,
        ringCount: 1,
        accentVar: 'var(--fs-safe)',
        softVar: 'var(--fs-safe-soft)',
        borderVar: 'var(--fs-safe-border)',
        inkVar: 'var(--fs-safe-ink)',
        wavePath: CALM_WAVE,
      };
    default:
      if (input.isOnSuspiciousCall) {
        return {
          phase: 'caution',
          labelVi: 'Cảnh giác cuộc gọi lạ đang diễn ra',
          sublabelVi: 'Tín hiệu rủi ro cao — dán tin nhắn hoặc ảnh để soi ngay',
          durationSec: 1.25,
          ringCount: 2,
          accentVar: 'var(--fs-danger)',
          softVar: 'var(--fs-danger-soft)',
          borderVar: 'var(--fs-danger-border)',
          inkVar: 'var(--fs-danger-ink)',
          wavePath: SCAN_WAVE,
        };
      }
      return {
        phase: 'idle',
        labelVi: 'Nhịp lá chắn điềm tĩnh · Sẵn sàng',
        sublabelVi: 'Kiểm trước bằng bằng chứng trước khi chuyển tiền',
        durationSec: 3.4,
        ringCount: 1,
        accentVar: 'var(--fs-safe)',
        softVar: 'var(--fs-safe-soft)',
        borderVar: 'var(--fs-safe-border)',
        inkVar: 'var(--fs-safe-ink)',
        wavePath: CALM_WAVE,
      };
  }
}
