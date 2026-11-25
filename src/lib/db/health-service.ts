import { NextResponse } from 'next/server';
import type { FinShieldRepos } from '@/shared/db-interfaces';
import type { DbMode } from './index';

export async function handleHealthCheck(deps: {
  repos: FinShieldRepos;
  dbMode: DbMode;
}): Promise<Response> {
  const now = new Date();
  const timestamp = now.toISOString();

  try {
    const expiredCleanedCount = await deps.repos.policies.expireStalePolicies(now);
    const activePolicies = await deps.repos.policies.listActivePolicies(now);
    const status = deps.dbMode === 'supabase' ? 'ok' : 'mock-mode';

    return NextResponse.json(
      {
        status,
        db: status,
        dbMode: deps.dbMode,
        activePoliciesCount: activePolicies.length,
        expiredCleanedCount,
        timestamp,
      },
      { status: 200 },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Health check failed';
    return NextResponse.json(
      {
        status: 'degraded',
        db: 'error',
        dbMode: deps.dbMode,
        error: message,
        timestamp,
      },
      { status: 503 },
    );
  }
}
