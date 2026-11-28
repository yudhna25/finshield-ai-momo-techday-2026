import { getCommunityDeps, handleCreatePost, limitCommunityRequest } from '../_lib/handlers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  return limitCommunityRequest('post', request)
    ?? handleCreatePost(await request.json().catch(() => undefined), getCommunityDeps());
}
