import { NextResponse } from 'next/server';
import { getServerRepos } from '@/lib/db';
import { handlePolicyDecision } from '@/lib/db/ops-policy-service';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const repos = getServerRepos();
    await repos.policies.expireStalePolicies();
    const policies = await repos.policies.listAllPolicies();
    const activeCount = policies.filter(
      (p) => p.status === 'ACTIVE' && (!p.expiresAt || new Date(p.expiresAt) > new Date()),
    ).length;
    const draftCount = policies.filter((p) => p.status === 'DRAFT_BY_AI').length;

    return NextResponse.json({
      policies,
      activeCount,
      draftCount,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load policies';
    return NextResponse.json({ error: 'POLICIES_LOAD_ERROR', message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'INVALID_JSON', message: 'Body JSON không hợp lệ.' },
      { status: 400 },
    );
  }

  try {
    const repos = getServerRepos();
    const result = await handlePolicyDecision(body, { repos });
    return NextResponse.json(result.body, { status: result.status });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to process policy decision';
    return NextResponse.json({ error: 'POLICY_DECISION_ERROR', message }, { status: 500 });
  }
}
