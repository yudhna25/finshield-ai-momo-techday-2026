import { NextResponse } from 'next/server';
import { API_V1_RATE_LIMIT_PER_MIN, DEFAULT_SANDBOX_API_KEY } from '@/shared/constants';
import { getServerRepos } from '@/lib/db';

export const dynamic = 'force-dynamic';

/**
 * Dedicated least-privilege stats endpoint for /developers.
 * Returns ONLY sandbox key usage counters — zero scam_alerts, zero PII, zero internal evals.
 */
export async function GET() {
  try {
    const repos = getServerRepos();
    const stats = await repos.apiKeys.getKeyStats(DEFAULT_SANDBOX_API_KEY);
    return NextResponse.json({
      keyPrefix: stats?.keyPrefix ?? `${DEFAULT_SANDBOX_API_KEY.slice(0, 16)}...`,
      requestCount: stats?.requestCount ?? 0,
      rateLimitPerMin: stats?.rateLimitPerMin ?? API_V1_RATE_LIMIT_PER_MIN,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load sandbox stats';
    return NextResponse.json({ error: 'SANDBOX_STATS_ERROR', message }, { status: 500 });
  }
}
