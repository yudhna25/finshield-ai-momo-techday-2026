import { NextResponse } from 'next/server';
import type { FinShieldRepos } from '@/shared/db-interfaces';
import type { DbMode } from './index';
import { isOpsPasscodeConfigured, isSessionSigningConfigured } from './ops-session';

/**
 * Configuration problems that keep the app running but break part of the judge flow.
 * Names only — never values.
 */
export function collectConfigWarnings(dbMode: DbMode): string[] {
  const warnings: string[] = [];
  if (!process.env.DEEPSEEK_API_KEY?.trim() || process.env.USE_MOCK_AI === 'true') {
    warnings.push('AI_DETERMINISTIC_ONLY: DEEPSEEK_API_KEY chưa cấu hình hoặc USE_MOCK_AI=true');
  }
  if (dbMode === 'supabase' && !isOpsPasscodeConfigured()) {
    warnings.push('OPS_PASSCODE_MISSING: /ops sẽ trả 503 khi chưa có OPS_DEMO_PASSCODE');
  }
  // Local in-memory dev uses a fixed demo salt; only Supabase/production fall back to per-instance keys.
  const hmac = process.env.FINSHIELD_HMAC_SECRET?.trim() ?? '';
  const usesEphemeralHmac = dbMode === 'supabase' || process.env.NODE_ENV === 'production';
  if (usesEphemeralHmac && (hmac.length < 16 || hmac.toLowerCase().startsWith('change-me'))) {
    warnings.push('HMAC_SECRET_MISSING: mỗi instance tự sinh khoá băm riêng nên Mule Graph không liên kết được tài khoản');
  }
  if (!isSessionSigningConfigured()) {
    warnings.push('OPS_SIGNING_MISSING: cần FINSHIELD_OPS_SESSION_SECRET hoặc FINSHIELD_HMAC_SECRET (>= 16 ký tự)');
  }
  return warnings;
}

export async function handleHealthCheck(deps: {
  repos: FinShieldRepos;
  dbMode: DbMode;
  /** Vercel deployment environment; defaults to `process.env.VERCEL_ENV`. */
  deployEnv?: string;
}): Promise<Response> {
  const now = new Date();
  const timestamp = now.toISOString();
  const deployEnv = deps.deployEnv ?? process.env.VERCEL_ENV;

  // P0-1: on Vercel every instance has its own memory, so the Consumer → Ops → API v1 loop
  // silently breaks without Supabase. Fail loudly instead of reporting a healthy mock mode.
  if (deployEnv === 'production' && deps.dbMode === 'in-memory') {
    return NextResponse.json(
      {
        status: 'misconfigured',
        db: 'in-memory',
        dbMode: deps.dbMode,
        error: 'Production phải chạy Supabase: thiếu NEXT_PUBLIC_SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY.',
        timestamp,
      },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }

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
        warnings: collectConfigWarnings(deps.dbMode),
        timestamp,
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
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
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
