import { getShieldRepos } from '../_lib/repos';
import { handleReportEscalate } from '../_lib/report';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** POST /api/shield/report — đánh dấu báo cáo ưu tiên cho đội An ninh (không tạo bản ghi trùng). */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Dữ liệu gửi lên không hợp lệ.' }, { status: 400 });
  }
  return handleReportEscalate(body, { repos: getShieldRepos() });
}
