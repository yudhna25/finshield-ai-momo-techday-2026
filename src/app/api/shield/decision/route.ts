import { z } from 'zod';
import { createIpRateLimiter, rateLimitMessageVi } from '@/lib/security/rate-limit';
import { getShieldRepos } from '../_lib/repos';

export const runtime = 'nodejs';

const reserve = createIpRateLimiter(20);
const decisionSchema = z.object({
  verdictId: z.string().uuid().or(z.string().regex(/^vrd-[a-z0-9]{8}$/)),
  decision: z.enum(['STOPPED', 'PROCEEDED', 'GUARDIAN_REQUESTED']),
});

export async function POST(request: Request) {
  const { retryAfter } = reserve(request);
  if (retryAfter) {
    return Response.json({ error: rateLimitMessageVi }, { status: 429, headers: { 'Retry-After': String(retryAfter) } });
  }

  const body: unknown = await request.json().catch(() => undefined);
  const parsed = decisionSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: 'Quyết định hoặc mã kết quả kiểm tra không hợp lệ.' }, { status: 400 });
  }

  const { verdictId, decision } = parsed.data;
  try {
    await getShieldRepos().audit.append({
      actor: 'CONSUMER', action: 'CONSUMER_DECISION', targetId: verdictId, metadata: { decision },
    });
    return new Response(null, { status: 204 });
  } catch {
    return Response.json({ error: 'Hệ thống chưa ghi nhận được quyết định. Vui lòng thử lại.' }, { status: 500 });
  }
}
