import {
  getCommunityDeps,
  handleAddComment,
  handleListComments,
  hashCommunityRequestIp,
  limitCommunityRequest,
} from '../../../_lib/handlers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return handleListComments(id, request.headers.get('x-finshield-device') ?? undefined, getCommunityDeps());
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const limited = limitCommunityRequest('comment', request);
  if (limited) return limited;
  const { id } = await context.params;
  const deps = getCommunityDeps();
  const body: unknown = await request.json().catch(() => undefined);
  return handleAddComment(id, body, { ...deps, ipHash: hashCommunityRequestIp(request, deps.hmacSecret) });
}
