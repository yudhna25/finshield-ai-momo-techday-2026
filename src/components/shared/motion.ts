/** Tiện ích chuyển động dùng chung (redesign 30/11): rung nhẹ trên điện thoại và tôn trọng "giảm chuyển động". */
export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
}

/** Rung nhẹ nếu thiết bị hỗ trợ (Android); iOS Safari bỏ qua lặng lẽ. */
export function haptic(pattern: number | number[] = 10): void {
  if (prefersReducedMotion()) return;
  // Trình duyệt chặn (và báo lỗi console) nếu rung trước khi người dùng chạm vào trang.
  const activation = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation;
  if (activation && !activation.hasBeenActive) return;
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* không hỗ trợ rung */
  }
}

/** 8 hướng cho hiệu ứng nổ hạt (px). */
export const BURST_VECTORS: ReadonlyArray<readonly [number, number]> = [
  [0, -26], [18, -18], [26, 0], [18, 18], [0, 26], [-18, 18], [-26, 0], [-18, -18],
];
