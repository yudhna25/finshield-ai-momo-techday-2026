import { incidentPauseResponse } from '@/lib/security/incident-pause';
import { COMMUNITY_IMAGES_TOTAL_CHARS } from '@/shared/constants';
import { readBoundedJson } from '@/lib/security/bounded-json';
import { getCommunityDeps, handleCreatePost, limitCommunityRequest } from '../_lib/handlers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const paused = incidentPauseResponse();
  if (paused) return paused;
  const limited = limitCommunityRequest('post', request);
  if (limited) return limited;
  const body = await readBoundedJson(request, COMMUNITY_IMAGES_TOTAL_CHARS + 64 * 1024);
  if (!body.ok && body.status === 413) return Response.json({ error: 'Payload too large' }, { status: 413 });
  return handleCreatePost(body.ok ? body.value : undefined, getCommunityDeps());
}
