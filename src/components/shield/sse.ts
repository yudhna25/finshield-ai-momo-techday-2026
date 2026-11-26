import type { AnalyzeStreamEvent } from '@/shared/types';

/**
 * Mã hóa 1 sự kiện thành 1 khung SSE (`data: {...}\n\n`).
 * Dùng phía server trong `src/app/api/shield/analyze/route.ts`.
 */
export function encodeSseEvent(event: AnalyzeStreamEvent): string {
  return `data: ${JSON.stringify(event)}\n\n`;
}

function isAnalyzeStreamEvent(value: unknown): value is AnalyzeStreamEvent {
  if (!value || typeof value !== 'object') return false;
  const type = (value as { type?: unknown }).type;
  return type === 'stage' || type === 'verdict' || type === 'error';
}

/**
 * Tách một đoạn văn bản SSE hoàn chỉnh thành danh sách sự kiện.
 * Khung hỏng (JSON lỗi, thiếu `data:`) bị bỏ qua thay vì ném lỗi (Review Focus #5).
 */
export function parseSseChunk(raw: string): AnalyzeStreamEvent[] {
  const events: AnalyzeStreamEvent[] = [];
  for (const frame of raw.split(/\r?\n\r?\n/)) {
    const dataLines = frame
      .split(/\r?\n/)
      .filter((line) => line.startsWith('data:'))
      .map((line) => line.slice(5).trimStart());
    if (dataLines.length === 0) continue;
    try {
      const parsed: unknown = JSON.parse(dataLines.join('\n'));
      if (isAnalyzeStreamEvent(parsed)) events.push(parsed);
    } catch {
      // Bỏ qua khung bị cắt cụt hoặc JSON hỏng.
    }
  }
  return events;
}

/**
 * Bộ đệm cho luồng đọc theo từng chunk mạng: một khung SSE có thể bị cắt
 * giữa 2 chunk, nên chỉ trả về các khung đã kết thúc bằng dòng trống.
 */
export function createSseBuffer() {
  let buffer = '';
  return {
    push(chunk: string): AnalyzeStreamEvent[] {
      buffer += chunk;
      const lastBoundary = Math.max(buffer.lastIndexOf('\n\n'), buffer.lastIndexOf('\r\n\r\n'));
      if (lastBoundary === -1) return [];
      const complete = buffer.slice(0, lastBoundary);
      buffer = buffer.slice(lastBoundary).replace(/^(\r?\n)+/, '');
      return parseSseChunk(complete);
    },
    flush(): AnalyzeStreamEvent[] {
      const rest = buffer;
      buffer = '';
      return parseSseChunk(rest);
    },
  };
}
