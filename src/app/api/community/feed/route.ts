import { getCommunityDeps, handleFeed } from '../_lib/handlers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  return handleFeed(await request.json().catch(() => undefined), getCommunityDeps());
}
