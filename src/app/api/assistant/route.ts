import { getServerRepos, resolveRuntimeHmacSecret } from '@/lib/db';
import { createIpRateLimiter, rateLimitMessageVi } from '@/lib/security/rate-limit';
import { AssistantInputSchema, handleAssistant } from './_lib/handler';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;
const reserve = createIpRateLimiter(12);
const MAX_BODY_BYTES = 48_000;
const json = (data: unknown, status = 200, headers?: Record<string, string>) => Response.json(data,
  { status, headers: { 'Cache-Control': 'no-store', ...headers } });

export async function POST(request: Request) {
  const { retryAfter } = reserve(request);
  if (retryAfter) return json({ error: rateLimitMessageVi }, 429, { 'Retry-After': String(retryAfter) });
  const reader = request.body?.getReader();
  if (!reader) return json({ error: 'Hãy gửi câu hỏi hoặc chọn gợi ý.' }, 400);
  let body: unknown;
  try {
    let bytes = 0;
    const chunks: Uint8Array[] = [];
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_BODY_BYTES) {
        await reader.cancel();
        return json({ error: 'Nội dung quá dài. Bạn hãy gửi ngắn hơn nhé.' }, 413);
      }
      chunks.push(value);
    }
    body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    return json({ error: 'Dữ liệu gửi lên không hợp lệ.' }, 400);
  } finally {
    reader.releaseLock();
  }
  const parsed = AssistantInputSchema.safeParse(body);
  if (!parsed.success) return json({ error: 'Câu hỏi, mã máy hoặc lịch sử không hợp lệ. Bạn hãy gửi ngắn hơn và thử lại.' }, 400);
  try {
    return json(await handleAssistant(parsed.data, { repos: getServerRepos(), hmacSecret: resolveRuntimeHmacSecret() }));
  } catch {
    return json({ error: 'Trợ lý chưa trả lời được. Bạn vẫn có thể mở Tự vệ để xem kế hoạch khi lỡ bị lừa.' }, 503);
  }
}
