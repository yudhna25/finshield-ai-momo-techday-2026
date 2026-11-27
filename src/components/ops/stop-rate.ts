export interface StopRateMetrics {
  decisions: number;
  stopped: number;
  proceeded: number;
  guardian: number;
  stopRate: number | null;
}

export interface StopRateDisplay {
  value: string;
  unit?: string;
  delta: string;
  ringPercent?: number;
}

function isNonNegativeNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0;
}

/**
 * Parse phản hồi từ `GET /api/ops/stop-rate` theo contract ADR-008 A3:
 * `{ decisions, stopped, proceeded, guardian, stopRate }` (`stopRate` là `null` khi `decisions = 0`).
 */
export function parseStopRateResponse(raw: unknown): StopRateMetrics | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (
    !isNonNegativeNumber(obj.decisions) ||
    !isNonNegativeNumber(obj.stopped) ||
    !isNonNegativeNumber(obj.proceeded) ||
    !isNonNegativeNumber(obj.guardian)
  ) {
    return null;
  }

  const stopRate =
    obj.stopRate === null
      ? null
      : typeof obj.stopRate === 'number' && Number.isFinite(obj.stopRate)
        ? Math.max(0, Math.min(1, obj.stopRate))
        : null;

  return {
    decisions: Math.round(obj.decisions),
    stopped: Math.round(obj.stopped),
    proceeded: Math.round(obj.proceeded),
    guardian: Math.round(obj.guardian),
    stopRate: obj.decisions === 0 ? null : stopRate,
  };
}

/**
 * Định dạng giá trị thẻ KPI "Tỉ lệ dừng lại" trên `/ops`.
 * Trả `"—"` khi `stopRate` là `null` hoặc chưa có dữ liệu.
 */
export function formatStopRateCard(data: StopRateMetrics | null): StopRateDisplay {
  if (!data || data.stopRate === null || data.decisions <= 0) {
    return {
      value: '—',
      delta: 'Chưa có lượt chọn',
    };
  }

  const pct = Math.max(0, Math.min(100, data.stopRate * 100));
  const rounded = Math.round(pct * 10) / 10;
  const protectedCount = data.stopped + data.guardian;

  return {
    value: Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1),
    unit: '%',
    delta: `${protectedCount}/${data.decisions} dừng · hỏi`,
    ringPercent: Math.round(pct),
  };
}
