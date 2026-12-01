import { getCommunityDeps, handleRemoveReport, handleReport } from '../../../_lib/handlers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return handleReport(id, await request.json().catch(() => undefined), getCommunityDeps(), request);
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return handleRemoveReport(id, await request.json().catch(() => undefined), getCommunityDeps(), request);
}
