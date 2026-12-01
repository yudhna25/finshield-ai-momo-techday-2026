import { getCommunityDeps, handleGetImage } from '../../../../_lib/handlers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request, context: { params: Promise<{ id: string; n: string }> }) {
  const { id, n } = await context.params;
  return handleGetImage(id, n, request, getCommunityDeps());
}
