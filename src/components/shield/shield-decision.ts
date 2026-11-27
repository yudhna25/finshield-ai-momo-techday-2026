export type ConsumerDecision = 'STOPPED' | 'PROCEEDED' | 'GUARDIAN_REQUESTED';

/**
 * Báo cáo ẩn danh quyết định của người dùng sau cảnh báo (`POST /api/shield/decision`)
 * để tính chỉ số Stop Rate trên `/ops` (ADR-008 A3).
 * Luôn chạy không chặn giao diện và bỏ qua lỗi êm (kể cả khi backend chưa bật endpoint).
 */
export async function reportShieldDecision(
  verdictId: string | null | undefined,
  decision: ConsumerDecision,
  fetchImpl: typeof fetch = fetch,
): Promise<void> {
  if (!verdictId) return;
  try {
    await fetchImpl('/api/shield/decision', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ verdictId, decision }),
      keepalive: true,
    });
  } catch {
    // Non-blocking telemetry: ignore network or unavailable endpoint errors silently.
  }
}
