import { getShieldRepos } from '../_lib/repos';
import { handleGuardianCreate } from '../_lib/guardian';
import { clientKeyFromRequest, getGuardianCreateLimiter } from '../_lib/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** POST /api/shield/guardian — tạo link `/guardian/[token]` nhờ người thân đồng duyệt. */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Dữ liệu gửi lên không hợp lệ.' }, { status: 400 });
  }
  const key = clientKeyFromRequest(request);
  return handleGuardianCreate(body, {
    repos: getShieldRepos(),
    allowCreate: () => getGuardianCreateLimiter().take(key),
  });
}
