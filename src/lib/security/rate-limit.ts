import { isIP } from 'node:net';

const windowMs = 60_000;

export const rateLimitMessageVi = 'Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau ít phút.';

export function createIpRateLimiter(limit: number) {
  // Each server instance keeps its own window. The shared daily model quota still applies across instances.
  const buckets = new Map<string, number[]>();
  let nextSweep = 0;

  return function reserve(request: Request, now = Date.now()) {
    const address = process.env.VERCEL === '1' ? request.headers.get('x-vercel-forwarded-for')?.trim() : undefined;
    const ip = address && isIP(address) ? address : 'local';
    const cutoff = now - windowMs;
    if (now >= nextSweep) {
      for (const [key, hits] of buckets) {
        if (hits[hits.length - 1] <= cutoff) buckets.delete(key);
      }
      nextSweep = now + windowMs;
    }
    const hits = (buckets.get(ip) ?? []).filter(time => time > cutoff);
    if (hits.length >= limit) {
      return { remaining: 0, retryAfter: Math.ceil((hits[0] - cutoff) / 1000) };
    }
    hits.push(now);
    buckets.set(ip, hits);
    return { remaining: limit - hits.length, retryAfter: 0 };
  };
}
