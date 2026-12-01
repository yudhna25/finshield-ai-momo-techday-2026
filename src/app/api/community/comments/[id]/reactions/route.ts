import { getCommunityDeps, handleToggleReaction } from '../../../_lib/handlers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return handleToggleReaction(id, await request.json().catch(() => undefined), getCommunityDeps(), request);
}
