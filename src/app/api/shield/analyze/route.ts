import { AnalyzeRequestSchema } from '@/shared/schemas';
import type { AnalyzeRequest } from '@/shared/types';
import { encodeSseEvent } from '@/components/shield/sse';
import { getShieldRepos } from '../_lib/repos';
import { resolveAnalyzer, runShieldAnalysis } from './engine';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function jsonError(status: number, message: string) {
  return Response.json({ error: message }, { status });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, 'Dữ liệu gửi lên không hợp lệ.');
  }

  const parsed = AnalyzeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      400,
      'Vui lòng nhập ít nhất một nội dung: tin nhắn, đường link, mã QR, số tài khoản hoặc ảnh.',
    );
  }
  const req = parsed.data as AnalyzeRequest;

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      await runShieldAnalysis(req, {
        analyzer: resolveAnalyzer(),
        repos: getShieldRepos(),
        emit: (event) => controller.enqueue(encoder.encode(encodeSseEvent(event))),
      });
      controller.close();
    },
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
