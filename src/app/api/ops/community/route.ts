import { getServerRepos } from '@/lib/db';
import { requireOpsSession } from '@/lib/db/ops-session';
import { handleReviewList, handleReviewLookup } from './_lib/handlers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = requireOpsSession(request);
  if ('errorResponse' in auth) return auth.errorResponse;
  const postId = new URL(request.url).searchParams.get('postId');
  try {
    if (postId !== null) return await handleReviewLookup(postId.trim(), { repos: getServerRepos() });
    return await handleReviewList({ repos: getServerRepos() });
  } catch {
    return Response.json({ message: postId !== null ? 'Chưa tìm được bài. Vui lòng thử lại.' : 'Chưa tải được hàng đợi. Vui lòng thử lại.' }, { status: 503 });
  }
}
