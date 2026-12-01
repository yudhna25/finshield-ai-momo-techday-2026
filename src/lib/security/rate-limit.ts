import { isIP } from 'node:net';

const windowMs = 60_000;

export const rateLimitMessageVi = 'Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau ít phút.';

/**
 * IP of the caller: only the Vercel-set header, only on Vercel, only when it is a valid IP.
 * `x-forwarded-for` can be sent by the browser itself, so it is never trusted. Locally everything shares 'local'.
 */
export function clientIpFromRequest(request: Request): string {
  const address = process.env.VERCEL === '1' ? request.headers.get('x-vercel-forwarded-for')?.trim() : undefined;
  return address && isIP(address) ? address : 'local';
}

/**
 * Counts only FAILED attempts (e.g. a wrong ops passcode) per IP in a sliding window, so a correct login is never
 * slowed down but guessing the passcode is. Per server instance, like `createIpRateLimiter`.
 */
export function createFailedAttemptLimiter(options: { maxFailures: number; windowMs: number }) {
  const failures = new Map<string, number[]>();
  const recent = (ip: string, now: number) => (failures.get(ip) ?? []).filter((time) => time > now - options.windowMs);
  return {
    /** Seconds to wait before another attempt, or 0 when attempts are still allowed. */
    retryAfter(request: Request, now = Date.now()): number {
      const hits = recent(clientIpFromRequest(request), now);
      return hits.length >= options.maxFailures ? Math.max(1, Math.ceil((hits[0] + options.windowMs - now) / 1000)) : 0;
    },
    recordFailure(request: Request, now = Date.now()): void {
      const ip = clientIpFromRequest(request);
      failures.set(ip, [...recent(ip, now), now]);
      if (failures.size > 5_000) {
        for (const [key, times] of failures) if (times.every((time) => time <= now - options.windowMs)) failures.delete(key);
      }
    },
    reset(request: Request): void {
      failures.delete(clientIpFromRequest(request));
    },
  };
}

export function createIpRateLimiter(limit: number) {
  // Each server instance keeps its own window. The shared daily model quota still applies across instances.
  const buckets = new Map<string, number[]>();
  let nextSweep = 0;

  return function reserve(request: Request, now = Date.now()) {
    const ip = clientIpFromRequest(request);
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
