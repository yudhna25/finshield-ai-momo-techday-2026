import { isIP } from 'node:net';

/**
 * Giới hạn tần suất đơn giản theo khóa (vd IP), cửa sổ trượt, lưu trong bộ nhớ.
 * Trên Vercel mỗi instance có bộ nhớ riêng nên đây là lớp chặn cơ bản, không tuyệt đối;
 * đủ để không ai dùng 1 trình duyệt rải hàng loạt link người thân giả gây hoảng.
 */
export function createRateLimiter(options: { limit: number; windowMs: number }) {
  const hits = new Map<string, number[]>();
  return {
    /** true nếu còn được phép (và ghi nhận lượt này), false nếu đã quá giới hạn. */
    take(key: string, now: number = Date.now()): boolean {
      const recent = (hits.get(key) ?? []).filter((t) => now - t < options.windowMs);
      if (recent.length >= options.limit) {
        hits.set(key, recent);
        return false;
      }
      recent.push(now);
      hits.set(key, recent);
      // Dọn khóa cũ để bộ nhớ không phình mãi.
      if (hits.size > 5_000) {
        for (const [k, times] of hits) if (times.every((t) => now - t >= options.windowMs)) hits.delete(k);
      }
      return true;
    },
  };
}

/**
 * Lấy IP người gọi theo đúng quy tắc của `src/lib/security/rate-limit.ts`: chỉ tin `x-vercel-forwarded-for`
 * khi chạy trên Vercel và giá trị là IP hợp lệ. Header `x-forwarded-for` do trình duyệt tự gửi nên giả được,
 * không dùng. Ngoài Vercel (chạy local) thì gom chung một khóa.
 */
export function clientKeyFromRequest(request: Request): string {
  const address = process.env.VERCEL === '1' ? request.headers.get('x-vercel-forwarded-for')?.trim() : undefined;
  return address && isIP(address) ? address : 'local';
}

/**
 * Tối đa 20 link người thân mỗi 15 phút cho mỗi IP. Không đặt thấp hơn: nhiều giám khảo ngồi chung
 * mạng công ty (cùng 1 IP NAT), hoặc chạy local không có header IP (gom chung khóa "local").
 */
export const GUARDIAN_CREATE_LIMIT = { limit: 20, windowMs: 15 * 60_000 };

const globalForLimiter = globalThis as unknown as {
  __finshieldGuardianCreateLimiter?: ReturnType<typeof createRateLimiter>;
};

export function getGuardianCreateLimiter() {
  if (!globalForLimiter.__finshieldGuardianCreateLimiter) {
    globalForLimiter.__finshieldGuardianCreateLimiter = createRateLimiter(GUARDIAN_CREATE_LIMIT);
  }
  return globalForLimiter.__finshieldGuardianCreateLimiter;
}
