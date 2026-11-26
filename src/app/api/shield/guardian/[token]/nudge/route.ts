import { getShieldRepos } from '../../../_lib/repos';
import { handleGuardianNudge } from '../../../_lib/guardian';
import { getGuardianNudgeStore } from '../../../_lib/guardian-nudges-store';
import { emitGuardianEvent } from '../../../_lib/broadcast';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** POST — người thân gửi 1 lời nhắn soạn sẵn tới màn hình người gửi. */
export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Dữ liệu gửi lên không hợp lệ.' }, { status: 400 });
  }
  return handleGuardianNudge(token, body, {
    repos: getShieldRepos(),
    nudges: getGuardianNudgeStore(),
    emitGuardianEvent,
  });
}
