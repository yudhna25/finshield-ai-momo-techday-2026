import { getShieldRepos } from '../../_lib/repos';
import { listActivePolicySummaries } from '../../_lib/policies';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET /api/shield/policies/active — số luật đang hiệu lực + tên dễ hiểu (không lộ điều kiện phát hiện). */
export async function GET() {
  try {
    const body = await listActivePolicySummaries(getShieldRepos().policies);
    return Response.json(body, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    console.error('[shield/policies/active] failed', err);
    return Response.json({ error: 'Không tải được danh sách luật phòng vệ.' }, { status: 500 });
  }
}
