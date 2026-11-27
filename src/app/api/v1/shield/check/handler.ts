import { analyzeShieldInput } from '@/lib/ai/consumer-agent';
import { createIpRateLimiter } from '@/lib/security/rate-limit';
import { API_V1_RATE_LIMIT_PER_MIN } from '@/shared/constants';
import type { FinShieldRepos } from '@/shared/db-interfaces';
import { AnalyzeRequestSchema } from '@/shared/schemas';
import type { ApiCheckResponse } from '@/shared/types';

const reserve = createIpRateLimiter(API_V1_RATE_LIMIT_PER_MIN);

export async function handlePublicShieldCheck(req: Request, deps: { repos: FinShieldRepos; hmacSecret: string }) {
  const start = performance.now();
  const headers = new Headers({ 'Cache-Control': 'no-store' });
  function json(body: unknown, status: number) {
    headers.set('X-FinShield-Latency-Ms', String(Math.round(performance.now() - start)));
    return Response.json(body, { status, headers });
  }
  try {
    const key = req.headers.get('x-api-key');
    if (!key || !(await deps.repos.apiKeys.verifyAndIncrement(key))) {
      return json({ error: 'Invalid API key' }, 401);
    }
    const quota = reserve(req);
    headers.set('X-FinShield-RateLimit-Remaining', String(quota.remaining));
    if (quota.retryAfter) {
      headers.set('Retry-After', String(quota.retryAfter));
      return json({ error: 'Rate limit exceeded' }, 429);
    }
    let input: unknown;
    try {
      input = await req.json();
    } catch {
      return json({ error: 'Malformed JSON' }, 400);
    }
    const parsed = AnalyzeRequestSchema.safeParse(input);
    if (!parsed.success) return json({ error: 'Invalid analyze request' }, 400);
    const verdict = await analyzeShieldInput(parsed.data, { ...deps, persistAlert: false });
    const { verdictId, riskScore, riskLevel, typology, recommendedAction, matchedPolicyIds, signals, telemetry } = verdict;
    const result: ApiCheckResponse = { verdictId, riskScore, riskLevel, typology, recommendedAction, matchedPolicyIds, signals, telemetry };
    await deps.repos.audit.append({ actor: 'API_CLIENT', action: 'SHIELD_CHECK', targetId: verdictId,
      metadata: { riskLevel, channel: parsed.data.channel } });
    return json(result, 200);
  } catch {
    return json({ error: 'Shield check unavailable' }, 503);
  }
}
