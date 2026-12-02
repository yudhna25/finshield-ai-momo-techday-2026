import { incidentPauseResponse } from '@/lib/security/incident-pause';
import { MAX_SHIELD_IMAGE_BATCH_CHARS } from '@/shared/constants';
import { readBoundedJson } from '@/lib/security/bounded-json';
import { ConsumerAnalyzeRequestSchema } from '@/shared/schemas';
import { createIpRateLimiter, rateLimitMessageVi } from '@/lib/security/rate-limit';
import type { AnalyzeRequest } from '@/shared/types';
import { getShieldRepos } from '../_lib/repos';
import { createAnalysisStream, resolveAnalyzer } from './engine';
import { describeValidationError } from './validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const reserve = createIpRateLimiter(10);

function jsonError(status: number, message: string) {
  return Response.json({ error: message }, { status });
}

export async function POST(request: Request) {
  const paused = incidentPauseResponse('vi');
  if (paused) return paused;
  const { retryAfter } = reserve(request);
  if (retryAfter) {
    return Response.json({ error: rateLimitMessageVi }, { status: 429, headers: { 'Retry-After': String(retryAfter) } });
  }

  const body = await readBoundedJson(request, MAX_SHIELD_IMAGE_BATCH_CHARS + 64 * 1024);
  if (!body.ok) return jsonError(body.status, body.status === 413 ? 'Dữ liệu gửi lên quá lớn. Hãy bớt ảnh hoặc chọn ảnh nhẹ hơn.' : 'Dữ liệu gửi lên không hợp lệ.');
  const parsed = ConsumerAnalyzeRequestSchema.safeParse(body.value);
  if (!parsed.success) {
    return jsonError(400, describeValidationError(parsed.error.issues));
  }
  const req = parsed.data as AnalyzeRequest;

  const repos = getShieldRepos();
  const { stream } = createAnalysisStream(req, {
    analyzer: resolveAnalyzer(repos),
    repos,
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
