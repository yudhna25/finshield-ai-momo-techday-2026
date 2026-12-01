import { getServerRepos } from '@/lib/db';
import { requireOpsSession } from '@/lib/db/ops-session';
import { handleDeletePost, handleReviewAction } from '../_lib/handlers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = requireOpsSession(request);
  if ('errorResponse' in auth) return auth.errorResponse;
  let body: unknown;
  try { body = await request.json(); }
  catch { return Response.json({ message: 'Dữ liệu gửi lên không hợp lệ.' }, { status: 400 }); }
  try {
    const { id } = await context.params;
    return await handleReviewAction(id, body, {
      repos: getServerRepos(), analystName: auth.session.analystName, sessionId: auth.session.sid,
    });
  } catch {
    return Response.json({ message: 'Chưa hoàn tất thao tác. Hãy tải lại để kiểm tra trạng thái.' }, { status: 503 });
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = requireOpsSession(request);
  if ('errorResponse' in auth) return auth.errorResponse;
  try {
    const { id } = await context.params;
    return await handleDeletePost(id, {
      repos: getServerRepos(), analystName: auth.session.analystName, sessionId: auth.session.sid,
    });
  } catch {
    return Response.json({ message: 'Chưa xóa được bài. Hãy tải lại để kiểm tra.' }, { status: 503 });
  }
}
