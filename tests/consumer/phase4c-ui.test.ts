import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ForensicsSignal } from '@/shared/types';
import {
  COMMUNITY_CLUSTER_SIGNAL_ID,
  extractCommunityClusterCount,
  getCommunityClusterSignal,
} from '@/components/shield/verdict-display';
import { buildScamKillChain } from '@/components/shield/kill-chain';
import { reportShieldDecision } from '@/components/shield/shield-decision';
import { formatStopRateCard, parseStopRateResponse } from '@/components/ops/stop-rate';
import {
  CLIENT_ELA_JPEG_QUALITY,
  computeElaHeatmapGrid,
  elaIntensityToVisual,
} from '@/components/shield/ela-heatmap';

const makePsychSignal = (id: string, title = id): ForensicsSignal => ({
  id,
  layer: 'DETERMINISTIC',
  category: 'PSYCHOLOGY',
  severity: 'HIGH',
  title,
  evidence: `Dấu hiệu ${id}`,
  scoreDelta: 25,
});

describe('A1 UI: Privacy-preserving community cluster highlight', () => {
  it('extracts community-cluster signal and anonymous cluster count cleanly', () => {
    const clusterSig: ForensicsSignal = {
      id: COMMUNITY_CLUSTER_SIGNAL_ID,
      layer: 'THREAT_KB',
      category: 'MULE_GRAPH',
      severity: 'HIGH',
      title: 'Cộng đồng đã cảnh báo tài khoản này',
      evidence: 'Tài khoản nhận nằm trong cụm 4 cảnh báo ẩn danh (định danh HMAC, không lộ số tài khoản).',
      scoreDelta: 25,
    };

    const found = getCommunityClusterSignal({ signals: [makePsychSignal('psych-coercion'), clusterSig] });
    expect(found).toEqual(clusterSig);
    expect(extractCommunityClusterCount(found)).toBe(4);
  });

  it('degrades gracefully when community-cluster signal is absent', () => {
    expect(getCommunityClusterSignal({ signals: [makePsychSignal('psych-urgency')] })).toBeNull();
    expect(getCommunityClusterSignal(null)).toBeNull();
    expect(extractCommunityClusterCount(null)).toBeNull();
    expect(extractCommunityClusterCount({ evidence: 'Không có số lượng cụ thể' })).toBeNull();
  });

  it('wires community cluster block into VerdictHeroCard', () => {
    const src = readFileSync(join(process.cwd(), 'src/components/shield/VerdictHeroCard.tsx'), 'utf8');
    expect(src).toContain('getCommunityClusterSignal');
    expect(src).toContain('extractCommunityClusterCount');
    expect(src).toContain('báo cáo ẩn danh của cộng đồng');
  });
});

describe('A2: Scam Kill-Chain 4 phases & Active Call prompt at top of form', () => {
  it('maps psych-* signals accurately onto Mồi nhử -> Cô lập -> Hối thúc -> Chiếm quyền', () => {
    const summary = buildScamKillChain({
      riskLevel: 'CRITICAL',
      signals: [
        makePsychSignal('psych-coercion', 'Ngôn ngữ đe dọa'),
        makePsychSignal('psych-isolation', 'Cô lập nạn nhân'),
        makePsychSignal('psych-active-call', 'Đang nghe cuộc gọi lạ'),
        makePsychSignal('psych-urgency', 'Thúc ép 15 phút'),
        makePsychSignal('psych-takeover', 'Cài file APK'),
      ],
    });

    expect(summary.activeCount).toBe(4);
    expect(summary.highestActiveStep).toBe(4);
    expect(summary.phases.map((p) => [p.label, p.active, p.matchedSignals.length])).toEqual([
      ['Mồi nhử', true, 1],
      ['Cô lập', true, 2],
      ['Hối thúc', true, 1],
      ['Chiếm quyền', true, 1],
    ]);
  });

  it('maps transaction and authority psych-* variants to their expected phases', () => {
    const summary = buildScamKillChain({
      riskLevel: 'HIGH',
      signals: [
        makePsychSignal('psych-authority-request'),
        makePsychSignal('psych-refund'),
        makePsychSignal('psych-emergency-payment'),
      ],
    });

    expect(summary.activeCount).toBe(2);
    expect(summary.highestActiveStep).toBe(3);
    expect(summary.phases[0].active).toBe(true);
    expect(summary.phases[0].matchedSignals).toHaveLength(2);
    expect(summary.phases[1].active).toBe(false);
    expect(summary.phases[2].active).toBe(true);
    expect(summary.phases[3].active).toBe(false);
  });

  it('returns zero active phases for SAFE verdicts or non-psychology signals', () => {
    expect(
      buildScamKillChain({
        riskLevel: 'SAFE',
        signals: [makePsychSignal('psych-coercion')],
      }).activeCount,
    ).toBe(0);

    expect(
      buildScamKillChain({
        riskLevel: 'CRITICAL',
        signals: [
          {
            id: 'img-ela-anomaly',
            layer: 'DETERMINISTIC',
            category: 'IMAGE_FORENSICS',
            severity: 'CRITICAL',
            title: 'ELA',
            evidence: '75/100',
            scoreDelta: 45,
          },
        ],
      }).activeCount,
    ).toBe(0);
  });

  it('places the active call / screen-share question above the content textarea in UniversalShieldBox', () => {
    const src = readFileSync(join(process.cwd(), 'src/components/consumer/UniversalShieldBox.tsx'), 'utf8');
    const callPromptIdx = src.indexOf('Bạn đang nghe điện thoại hoặc chia sẻ màn hình');
    const textareaIdx = src.indexOf('<textarea');
    expect(callPromptIdx).toBeGreaterThan(-1);
    expect(textareaIdx).toBeGreaterThan(-1);
    expect(callPromptIdx).toBeLessThan(textareaIdx);
  });
});

describe('A3 UI: Consumer decision reporting & Ops Stop Rate KPI', () => {
  it('posts consumer decisions to /api/shield/decision and ignores errors silently', async () => {
    const okFetch = vi.fn(async () => new Response(null, { status: 204 })) as unknown as typeof fetch;
    await reportShieldDecision('vrd-123', 'STOPPED', okFetch);
    expect(okFetch).toHaveBeenCalledWith(
      '/api/shield/decision',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ verdictId: 'vrd-123', decision: 'STOPPED' }),
      }),
    );

    const failingFetch = vi.fn(async () => {
      throw new Error('404 / network down');
    }) as unknown as typeof fetch;
    await expect(reportShieldDecision('vrd-456', 'GUARDIAN_REQUESTED', failingFetch)).resolves.toBeUndefined();

    const emptyFetch = vi.fn() as unknown as typeof fetch;
    await reportShieldDecision('', 'PROCEEDED', emptyFetch);
    expect(emptyFetch).not.toHaveBeenCalled();
  });

  it('parses /api/ops/stop-rate contract and displays — when stopRate is null or unavailable', () => {
    expect(parseStopRateResponse(null)).toBeNull();
    expect(parseStopRateResponse({ decisions: 'bad' })).toBeNull();

    const zero = parseStopRateResponse({ decisions: 0, stopped: 0, proceeded: 0, guardian: 0, stopRate: null });
    expect(zero).toEqual({ decisions: 0, stopped: 0, proceeded: 0, guardian: 0, stopRate: null });
    expect(formatStopRateCard(zero)).toEqual({
      value: '-',
      delta: 'Chưa có lượt chọn',
    });
    expect(formatStopRateCard(null).value).toBe('-');

    const populated = parseStopRateResponse({
      decisions: 8,
      stopped: 5,
      proceeded: 1,
      guardian: 2,
      stopRate: 0.875,
    });
    expect(formatStopRateCard(populated)).toEqual({
      value: '87.5',
      unit: '%',
      delta: '7/8 dừng · hỏi',
      ringPercent: 88,
    });

    const full = parseStopRateResponse({
      decisions: 3,
      stopped: 2,
      proceeded: 0,
      guardian: 1,
      stopRate: 1,
    });
    expect(formatStopRateCard(full)).toEqual({
      value: '100',
      unit: '%',
      delta: '3/3 dừng · hỏi',
      ringPercent: 100,
    });
  });

  it('wires decision reporting in Consumer check page and Stop Rate KPI card in Ops page', () => {
    const consumerSrc = readFileSync(join(process.cwd(), 'src/app/(consumer)/kiem-tra/page.tsx'), 'utf8');
    const opsSrc = readFileSync(join(process.cwd(), 'src/components/ops/OpsWorkspace.tsx'), 'utf8');
    expect(consumerSrc).toContain("recordConsumerDecision('STOPPED')");
    expect(consumerSrc).toContain("recordConsumerDecision('PROCEEDED')");
    expect(consumerSrc).toContain("recordConsumerDecision('GUARDIAN_REQUESTED')");
    expect(opsSrc).toContain('/api/ops/stop-rate');
    expect(opsSrc).toContain('stopRate={stopRateCard}');
    expect(readFileSync(join(process.cwd(), 'src/components/ops/MetricsTable.tsx'), 'utf8')).toContain('Tỉ lệ dừng lại');
  });
});

describe('A5: Client-side ELA Heatmap calculation (JPEG Q≈90)', () => {
  it('uses JPEG quality ~0.90 and detects localized tampered cells accurately', () => {
    expect(CLIENT_ELA_JPEG_QUALITY).toBeCloseTo(0.9, 2);

    const width = 32;
    const height = 24;
    const orig = new Uint8ClampedArray(width * height * 4);
    const reencoded = new Uint8ClampedArray(width * height * 4);

    // Uniform baseline difference of ~2 across image
    for (let i = 0; i < width * height; i++) {
      const idx = i * 4;
      orig[idx] = 120;
      orig[idx + 1] = 120;
      orig[idx + 2] = 120;
      orig[idx + 3] = 255;

      reencoded[idx] = 118;
      reencoded[idx + 1] = 118;
      reencoded[idx + 2] = 118;
      reencoded[idx + 3] = 255;
    }

    // Inject high re-compression error inside cell (col=3, row=2) on a 8x6 grid
    for (let y = 8; y < 12; y++) {
      for (let x = 12; x < 16; x++) {
        const idx = (y * width + x) * 4;
        reencoded[idx] = 80;
        reencoded[idx + 1] = 80;
        reencoded[idx + 2] = 80;
      }
    }

    const result = computeElaHeatmapGrid(orig, reencoded, width, height, 8, 6);
    expect(result).not.toBeNull();
    expect(result!.cols).toBe(8);
    expect(result!.rows).toBe(6);
    expect(result!.cells).toHaveLength(48);
    expect(result!.peakCol).toBe(3);
    expect(result!.peakRow).toBe(2);
    expect(result!.hasAnomaly).toBe(true);
    expect(result!.elaScore).toBeGreaterThanOrEqual(80);

    const peakCell = result!.cells.find((c) => c.col === 3 && c.row === 2);
    const quietCell = result!.cells.find((c) => c.col === 0 && c.row === 0);
    expect(peakCell?.intensity).toBeCloseTo(1, 3);
    expect(quietCell?.intensity).toBe(0);
  });

  it('stays calm on uniform images and rejects invalid dimensions cleanly', () => {
    const clean = new Uint8ClampedArray(16 * 12 * 4).fill(128);
    const res = computeElaHeatmapGrid(clean, clean, 16, 12, 8, 6);
    expect(res).not.toBeNull();
    expect(res!.hasAnomaly).toBe(false);
    expect(res!.elaScore).toBe(0);

    expect(computeElaHeatmapGrid(clean, clean, 4, 4, 8, 6)).toBeNull();
    expect(computeElaHeatmapGrid(new Uint8ClampedArray(10), clean, 16, 12, 8, 6)).toBeNull();

    expect(elaIntensityToVisual(0.05).tier).toBe('low');
    expect(elaIntensityToVisual(0.3).tier).toBe('mid');
    expect(elaIntensityToVisual(0.55).tier).toBe('high');
    expect(elaIntensityToVisual(0.95).tier).toBe('hot');
    expect(elaIntensityToVisual(Number.NaN).tier).toBe('low');
  });

  it('integrates client ELA heatmap and scanline into ReceiptForensicsOverlay', () => {
    const src = readFileSync(join(process.cwd(), 'src/components/shield/ReceiptForensicsOverlay.tsx'), 'utf8');
    expect(src).toContain('computeClientElaFromDataUrl');
    expect(src).toContain('Tô màu vùng nghi sửa');
    expect(src).toContain('animate-zen-scan');
  });
});
