import { getServerRepos } from '@/lib/db';
import { requireOpsSession } from '@/lib/db/ops-session';
import { handleReviewList } from './_lib/handlers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = requireOpsSession(request);
  if ('errorResponse' in auth) return auth.errorResponse;
  try {
    return await handleReviewList({ repos: getServerRepos() });
  } catch {
    return Response.json({ message: 'Chưa tải được hàng đợi. Vui lòng thử lại.' }, { status: 503 });
  }
}
