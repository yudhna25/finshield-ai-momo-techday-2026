import { RISK_AUTO_SIGNAL_THRESHOLD } from '@/shared/constants';
import type { FinShieldRepos } from '@/shared/db-interfaces';
import { getMockVerdict } from '@/shared/mocks';
import type { AnalyzeRequest, AnalyzeStreamEvent, RiskVerdict } from '@/shared/types';
import { encodeSseEvent } from '@/components/shield/sse';
import { redactPii } from '../_lib/redact';

/**
 * Hàm phân tích thật của Lane 1 (Khanh) sẽ có dạng này.
 * Khi `src/lib/ai` có `analyzeShieldInput`, chỉ cần gắn nó vào `resolveAnalyzer()` bên dưới.
 */
export type ShieldAnalyzer = (
  req: AnalyzeRequest,
  emit: (event: AnalyzeStreamEvent) => void,
) => Promise<RiskVerdict>;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Bộ phân tích MOCK: trả về `getMockVerdict` từ `src/shared/mocks.ts`, phát các
 * bước stage theo đúng thời gian ghi trong telemetry để giao diện streaming
 * được dựng trước khi Lane 1 xong. Kết quả luôn có `modelUsed` chứa "(mock)"
 * hoặc là đường nhanh deterministic — giao diện hiển thị nhãn "Dữ liệu mô phỏng".
 */
export function createMockAnalyzer(options: { simulateLatency?: boolean } = {}): ShieldAnalyzer {
  const simulate = options.simulateLatency ?? true;
  return async (req, emit) => {
    const base = getMockVerdict(req);
    // Luôn gắn nhãn "(mock)" để giao diện hiện "Dữ liệu mô phỏng", kể cả đường nhanh.
    const verdict: RiskVerdict = base.telemetry.modelUsed.includes('mock')
      ? base
      : { ...base, telemetry: { ...base.telemetry, modelUsed: `${base.telemetry.modelUsed} (mock)` } };
    const { fastFilterMs, totalMs } = verdict.telemetry;

    if (simulate) await sleep(Math.min(fastFilterMs, 200));
    emit({ type: 'stage', stage: 'LAYER1', label: 'Bộ lọc nhanh (VietQR, link, dấu hiệu tâm lý)', ms: fastFilterMs });

    // Đường nhanh: giao dịch sạch không cần gọi tầng AI nặng.
    if (verdict.riskLevel !== 'SAFE') {
      const remaining = Math.max(totalMs - fastFilterMs, 0);
      const kbMs = Math.round(remaining * 0.05);
      const visionMs = Math.round(remaining * 0.9);
      const policyMs = Math.max(remaining - kbMs - visionMs, 0);

      if (simulate) await sleep(Math.min(kbMs, 150));
      emit({ type: 'stage', stage: 'THREAT_KB', label: 'Đối chiếu kho thủ đoạn lừa đảo VN', ms: kbMs });
      if (simulate) await sleep(Math.min(visionMs, 1200));
      emit({ type: 'stage', stage: 'VISION_AI', label: 'AI phân tích ngữ cảnh & hình ảnh', ms: visionMs });
      if (simulate) await sleep(Math.min(policyMs, 150));
      emit({ type: 'stage', stage: 'POLICY_CHECK', label: 'Đối chiếu luật phòng vệ đang hiệu lực', ms: policyMs });
    }

    return verdict;
  };
}

export function resolveAnalyzer(): ShieldAnalyzer {
  // TODO(lane-1): khi Khanh merge `analyzeShieldInput`, trả về nó ở đây nếu USE_MOCK_AI !== 'true'.
  return createMockAnalyzer();
}

function maskAccount(account?: string): string | undefined {
  const digits = account?.replace(/\D/g, '') ?? '';
  return digits.length >= 4 ? `***${digits.slice(-4)}` : undefined;
}

function normalizeDomain(url?: string): string | undefined {
  if (!url) return undefined;
  try {
    return new URL(url.includes('://') ? url : `https://${url}`).hostname.toLowerCase();
  } catch {
    return undefined;
  }
}

/**
 * Chạy phân tích và trả về toàn bộ sự kiện theo thứ tự.
 * Khi `riskScore >= 50` tự ghi tín hiệu ẩn danh (đã che PII) vào `scam_alerts`
 * với `source = 'AUTO_SIGNAL'`, upsert theo `verdictId` nên không tạo trùng.
 */
export async function runShieldAnalysis(
  req: AnalyzeRequest,
  deps: {
    analyzer: ShieldAnalyzer;
    repos?: Pick<FinShieldRepos, 'alerts'>;
    emit: (event: AnalyzeStreamEvent) => void;
  },
): Promise<RiskVerdict | null> {
  try {
    const raw = await deps.analyzer(req, deps.emit);
    // Bản xem trước là thứ được gửi sang Ops, nên người dùng cũng thấy đúng bản đã che.
    const verdict: RiskVerdict = { ...raw, piiRedactedPreview: redactPii(raw.piiRedactedPreview) };

    if (deps.repos && verdict.riskScore >= RISK_AUTO_SIGNAL_THRESHOLD) {
      try {
        await deps.repos.alerts.upsertAlert({
          verdictId: verdict.verdictId,
          typology: verdict.typology,
          riskScore: verdict.riskScore,
          riskLevel: verdict.riskLevel,
          amountVnd: req.amountVnd,
          maskedAccount: maskAccount(req.recipientAccount),
          domainNormalized: normalizeDomain(req.url ?? req.qrPayload),
          piiRedactedPreview: verdict.piiRedactedPreview,
          signals: verdict.signals.map((s) => ({
            ...s,
            title: redactPii(s.title),
            evidence: redactPii(s.evidence),
          })),
          source: 'AUTO_SIGNAL',
          userReported: false,
        });
      } catch (err) {
        // Ghi tín hiệu thất bại không được làm hỏng kết quả của người dùng.
        console.error('[shield/analyze] auto-signal upsert failed', err);
      }
    }

    deps.emit({ type: 'verdict', verdict });
    return verdict;
  } catch (err) {
    console.error('[shield/analyze] analyzer failed', err);
    deps.emit({
      type: 'error',
      message: 'Hệ thống phân tích đang bận. Vui lòng thử lại sau vài giây.',
    });
    return null;
  }
}

/**
 * Bọc `runShieldAnalysis` thành luồng SSE cho route.
 * Nếu người dùng đóng tab / bấm mẫu khác giữa chừng, các sự kiện còn lại bị bỏ qua
 * một cách êm (không ném lỗi), còn phân tích vẫn chạy hết để kịp ghi tín hiệu ẩn danh.
 */
export function createAnalysisStream(
  req: AnalyzeRequest,
  deps: { analyzer: ShieldAnalyzer; repos?: Pick<FinShieldRepos, 'alerts'> },
): { stream: ReadableStream<Uint8Array>; done: Promise<RiskVerdict | null> } {
  const encoder = new TextEncoder();
  let closed = false;
  let resolveDone!: (verdict: RiskVerdict | null) => void;
  const done = new Promise<RiskVerdict | null>((resolve) => {
    resolveDone = resolve;
  });

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const emit = (event: AnalyzeStreamEvent) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(encodeSseEvent(event)));
        } catch {
          closed = true; // phía trình duyệt đã ngắt kết nối
        }
      };
      const verdict = await runShieldAnalysis(req, { ...deps, emit });
      if (!closed) {
        closed = true;
        try {
          controller.close();
        } catch {
          // đã bị hủy từ phía người dùng
        }
      }
      resolveDone(verdict);
    },
    cancel() {
      closed = true;
    },
  });

  return { stream, done };
}
