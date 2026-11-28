import { getCommunityDeps, handleGetPost } from '../../_lib/handlers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return handleGetPost(id, request.headers.get('x-finshield-device') ?? undefined, getCommunityDeps());
}
