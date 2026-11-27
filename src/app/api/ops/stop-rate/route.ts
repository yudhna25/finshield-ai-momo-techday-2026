import { getServerRepos } from '@/lib/db';
import { requireOpsSession } from '@/lib/db/ops-session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const headers = { 'Cache-Control': 'private, no-store' };

export async function GET(request: Request) {
  const auth = requireOpsSession(request);
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const entries = await getServerRepos().audit.listRecent(2000);
    let stopped = 0;
    let proceeded = 0;
    let guardian = 0;
    for (const entry of entries) {
      if (entry.actor !== 'CONSUMER' || entry.action !== 'CONSUMER_DECISION') continue;
      switch (entry.metadata?.decision) {
        case 'STOPPED': stopped++; break;
        case 'PROCEEDED': proceeded++; break;
        case 'GUARDIAN_REQUESTED': guardian++; break;
      }
    }
    const decisions = stopped + proceeded + guardian;
    const stopRate = decisions > 0 ? (stopped + guardian) / decisions : null;
    return Response.json({ decisions, stopped, proceeded, guardian, stopRate }, { headers });
  } catch {
    return Response.json({ error: 'Chưa tải được tỉ lệ dừng lại. Vui lòng thử lại.' }, { status: 500, headers });
  }
}
