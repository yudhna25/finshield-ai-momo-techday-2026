import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  POLICY_FAST_BLOCK_LABEL,
  RECEIPT_CHECK_PRIMARY_ACTION_VI,
  formatAiCostVnd,
  getNonVisionSignals,
  getVisionAiSignals,
  isPolicyFastBlocked,
  isReceiptCheckVerdict,
} from '@/components/shield/verdict-display';
import { formatOpsFallbackNotice } from '@/components/ops/AgentTraceStream';
import type { AgentTraceStep, ForensicsSignal, RiskVerdict } from '@/shared/types';

const makeVerdict = (
  signals: ForensicsSignal[],
  modelUsed = 'deepseek-flash',
): Pick<RiskVerdict, 'signals' | 'telemetry'> => ({
  signals,
  telemetry: {
    fastFilterMs: 1,
    totalMs: 1200,
    modelUsed,
    estimatedCostVnd: modelUsed === 'deterministic' ? 0 : 24,
    fallbackUsed: false,
  },
});

describe('T-030 UI: AI giải thích (VISION_AI) & Policy fast-block label', () => {
  it('extracts VISION_AI signals with ai-reason prioritized first and tolerates missing VISION_AI', () => {
    const aiReason: ForensicsSignal = {
      id: 'ai-reason',
      layer: 'VISION_AI',
      category: 'PSYCHOLOGY',
      severity: 'CRITICAL',
      title: 'AI giải thích',
      evidence: 'Kịch bản ép chuyển tiền gấp trong 15 phút và yêu cầu giữ bí mật là thủ đoạn giả danh tổng đài.',
      scoreDelta: 0,
    };
    const otherVision: ForensicsSignal = {
      id: 'sig-bill-ela',
      layer: 'VISION_AI',
      category: 'IMAGE_FORENSICS',
      severity: 'HIGH',
      title: 'Bất thường nén ảnh',
      evidence: 'Vùng số tiền có độ lệch nén rõ rệt.',
      scoreDelta: 35,
    };
    const l1: ForensicsSignal = {
      id: 'img-software-tag',
      layer: 'DETERMINISTIC',
      category: 'IMAGE_FORENSICS',
      severity: 'HIGH',
      title: 'Ảnh có dấu hiệu chỉnh sửa',
      evidence: 'Photoshop',
      scoreDelta: 35,
    };

    // Works when both ai-reason and another VISION_AI signal exist
    const both = makeVerdict([l1, otherVision, aiReason]);
    expect(getVisionAiSignals(both).map((s) => s.id)).toEqual(['ai-reason', 'sig-bill-ela']);
    expect(getNonVisionSignals(both).map((s) => s.id)).toEqual(['img-software-tag']);

    // Works cleanly when no VISION_AI signal is present (deterministic / pre-merge)
    const deterministic = makeVerdict([l1], 'deterministic');
    expect(getVisionAiSignals(deterministic)).toEqual([]);
    expect(getNonVisionSignals(deterministic).map((s) => s.id)).toEqual(['img-software-tag']);
  });

  it('detects deterministic policy-override fast blocks exclusively', () => {
    const overrideSig: ForensicsSignal = {
      id: 'policy-override',
      layer: 'POLICY_ENGINE',
      category: 'POLICY_MATCH',
      severity: 'CRITICAL',
      title: 'Luật yêu cầu chặn giao dịch',
      evidence: 'BASE-SHIPPER-02',
      scoreDelta: 0,
    };

    expect(isPolicyFastBlocked(makeVerdict([overrideSig], 'deterministic'))).toBe(true);
    expect(isPolicyFastBlocked(makeVerdict([overrideSig], 'deepseek-flash'))).toBe(false);
    expect(isPolicyFastBlocked(makeVerdict([], 'deterministic'))).toBe(false);
    expect(isPolicyFastBlocked(null)).toBe(false);
    expect(POLICY_FAST_BLOCK_LABEL).toBe('Chặn ngay bằng luật phòng vệ — 0đ, không cần gọi AI');
  });

  it('wires AI giải thích block into VerdictHeroCard and policy fast-block label into AnalysisStreamCard', () => {
    const heroSrc = readFileSync(join(process.cwd(), 'src/components/shield/VerdictHeroCard.tsx'), 'utf8');
    const streamSrc = readFileSync(join(process.cwd(), 'src/components/shield/AnalysisStreamCard.tsx'), 'utf8');
    expect(heroSrc).toContain('AI giải thích');
    expect(heroSrc).toContain('getVisionAiSignals');
    expect(streamSrc).toContain('POLICY_FAST_BLOCK_LABEL');
    expect(streamSrc).toContain('isPolicyFastBlocked');
  });
});

describe('T-032: AI cost rounding, RECEIPT_CHECK UX, Cooling-Off trigger, and /ops copy', () => {
  it('rounds AI cost to whole VND (~24đ) or < 1đ to avoid decimal confusion', () => {
    expect(formatAiCostVnd(0)).toBe('0đ');
    expect(formatAiCostVnd(-5)).toBe('0đ');
    expect(formatAiCostVnd(0.42)).toBe('< 1đ');
    expect(formatAiCostVnd(0.99)).toBe('< 1đ');
    expect(formatAiCostVnd(8.9846)).toBe('~9đ');
    expect(formatAiCostVnd(23.666)).toBe('~24đ');
    expect(formatAiCostVnd(1200.4)).toBe('~1.200đ');
  });

  it('detects RECEIPT_CHECK risky verdicts and exposes the primary non-refund action', () => {
    expect(isReceiptCheckVerdict({ riskLevel: 'CRITICAL', typology: 'FAKE_RECEIPT' }, 'RECEIPT_CHECK')).toBe(true);
    expect(isReceiptCheckVerdict({ riskLevel: 'HIGH', typology: 'URGENCY_IMPERSONATION' }, 'RECEIPT_CHECK')).toBe(true);
    expect(isReceiptCheckVerdict({ riskLevel: 'SAFE', typology: 'LEGITIMATE' }, 'RECEIPT_CHECK')).toBe(false);
    expect(isReceiptCheckVerdict({ riskLevel: 'CRITICAL', typology: 'URGENCY_IMPERSONATION' }, 'TRANSFER')).toBe(false);
    expect(RECEIPT_CHECK_PRIMARY_ACTION_VI).toBe('Không hoàn tiền — mở app ngân hàng kiểm tra biến động số dư');
  });

  it('names specific fallback agents on /ops instead of claiming DeepSeek API is unconfigured', () => {
    const steps: AgentTraceStep[] = [
      { stepOrder: 1, agentName: 'FORENSICS_AGENT', status: 'DONE', summary: 'ok', toolCalls: [], durationMs: 300 },
      { stepOrder: 2, agentName: 'MULE_GRAPH_AGENT', status: 'DONE', summary: 'ok', toolCalls: [], durationMs: 250 },
      { stepOrder: 3, agentName: 'POLICY_DRAFTER_AGENT', status: 'FALLBACK', summary: 'fb', toolCalls: [], durationMs: 120 },
    ];
    const msg = formatOpsFallbackNotice(steps);
    expect(msg).toContain('Policy Drafter Agent');
    expect(msg).toContain('phản hồi AI không hợp lệ hoặc quá thời gian');
    expect(msg).not.toContain('chưa cấu hình');
  });

  it('keeps /ops passcode label human-friendly and Consumer Cooling-Off manual-only', () => {
    const opsSrc = readFileSync(join(process.cwd(), 'src/components/ops/OpsWorkspace.tsx'), 'utf8');
    const consumerSrc = readFileSync(join(process.cwd(), 'src/app/(consumer)/kiem-tra/page.tsx'), 'utf8');
    const modalSrc = readFileSync(join(process.cwd(), 'src/components/shield/CognitiveCoolingOffModal.tsx'), 'utf8');
    expect(opsSrc).not.toContain('OPS_DEMO_PASSCODE');
    expect(opsSrc).toContain('Mã truy cập trong Hướng dẫn sử dụng');
    expect(consumerSrc).not.toContain('COOLING_OFF_AUTO_OPEN_DELAY_MS');
    expect(modalSrc).toContain('Tiếp tục chuyển');
  });
});
