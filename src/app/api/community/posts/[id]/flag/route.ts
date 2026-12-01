import { getCommunityDeps, handleFlag } from '../../../_lib/handlers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return handleFlag(id, await request.json().catch(() => undefined), getCommunityDeps(), request);
}
