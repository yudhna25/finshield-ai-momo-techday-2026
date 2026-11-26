import { NextResponse } from 'next/server';
import { getDbMode, getServerRepos, getServerSupabaseClient } from '@/lib/db';
import { emitOpsRealtimeEvent } from '@/lib/db/ops-events';
import { handlePolicyDecision } from '@/lib/db/ops-policy-service';
import { requireOpsSession } from '@/lib/db/ops-session';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = requireOpsSession(request);
  if ('errorResponse' in auth && getDbMode() === 'supabase') return auth.errorResponse;

  try {
    const repos = getServerRepos();
    const authenticated = 'session' in auth;
    if (authenticated) await repos.policies.expireStalePolicies();

    const allPolicies = authenticated
      ? await repos.policies.listAllPolicies()
      : await repos.policies.listActivePolicies();

    const now = new Date();
    const activeCount = allPolicies.filter(
      (p) => p.status === 'ACTIVE' && (!p.expiresAt || new Date(p.expiresAt) > now),
    ).length;
    const draftCount = allPolicies.filter((p) => p.status === 'DRAFT_BY_AI').length;

    return NextResponse.json(
      { policies: allPolicies, activeCount, draftCount },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load policies';
    return NextResponse.json({ error: 'POLICIES_LOAD_ERROR', message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = requireOpsSession(request);
  if ('errorResponse' in auth) return auth.errorResponse;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'INVALID_JSON', message: 'Body JSON không hợp lệ.' },
      { status: 400 },
    );
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', message: 'Body phải là JSON object hợp lệ.' },
      { status: 400 },
    );
  }

  try {
    const repos = getServerRepos();
    // Server-authoritative identity: ALWAYS derive analystName from verified HttpOnly cookie
    const authoritativeInput = {
      ...(body as Record<string, unknown>),
      analystName: auth.session.analystName,
    };

    const result = await handlePolicyDecision(authoritativeInput, {
      repos,
      supabaseClient: getServerSupabaseClient(),
      sessionId: auth.session.sid,
      sessionMode: auth.session.mode,
    });
    if (result.status === 200) {
      emitOpsRealtimeEvent('policies_changed');
      if (result.body.containedAlertIds?.length) {
        emitOpsRealtimeEvent('alerts_changed');
      }
    }
    return NextResponse.json(result.body, { status: result.status });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to process policy decision';
    return NextResponse.json({ error: 'POLICY_DECISION_ERROR', message }, { status: 500 });
  }
}
