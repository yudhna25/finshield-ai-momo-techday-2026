import { mintGuardianRealtimeJwt } from '@/lib/db';
import { getShieldRepos } from '../../_lib/repos';
import { handleGuardianGet, handleGuardianRespond } from '../../_lib/guardian';
import { getGuardianNudgeStore } from '../../_lib/guardian-nudges-store';
import { getGuardianEscalator } from '../../_lib/guardian-escalation';
import { emitGuardianBroadcast } from '../../_lib/broadcast';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ token: string }> };

/** GET — thông tin yêu cầu cho trang người thân và để người gửi theo dõi kết quả + lời nhắn. */
export async function GET(_request: Request, { params }: Context) {
  const { token } = await params;
  return handleGuardianGet(token, {
    repos: getShieldRepos(),
    nudges: getGuardianNudgeStore(),
    mintRealtimeJwt: mintGuardianRealtimeJwt,
  });
}

/** POST — người thân trả lời (Dừng / Đã gọi nói chuyện); "đã gọi" vẫn nâng được lên DỪNG, không bao giờ hạ. */
export async function POST(request: Request, { params }: Context) {
  const { token } = await params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Dữ liệu gửi lên không hợp lệ.' }, { status: 400 });
  }
  return handleGuardianRespond(token, body, {
    repos: getShieldRepos(),
    nudges: getGuardianNudgeStore(),
    emitGuardianBroadcast,
    escalateToStop: getGuardianEscalator(),
  });
}
