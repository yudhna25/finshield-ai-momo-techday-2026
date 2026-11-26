import { NextResponse } from 'next/server';
import { getDbMode, getServerRepos } from '@/lib/db';
import {
  buildClearOpsSessionCookieHeader,
  buildOpsSessionSetCookieHeader,
  getOpsSessionFromRequest,
  isDemoSessionAllowedOnLiveDb,
  isOpsPasscodeRequired,
  isSessionSigningConfigured,
  issueOpsSessionCookieValue,
  OpsSessionConfigError,
  resolveAuthoritativeAnalystName,
  verifyOpsPasscode,
  verifyOpsSessionToken,
} from '@/lib/db/ops-session';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const session = getOpsSessionFromRequest(request);
  const dbMode = getDbMode();
  const passcodeRequired =
    isOpsPasscodeRequired() || (dbMode === 'supabase' && !isDemoSessionAllowedOnLiveDb());

  return NextResponse.json({
    authenticated: Boolean(session),
    passcodeRequired,
    signingConfigured: isSessionSigningConfigured(),
    dbMode,
    session: session
      ? {
          sid: session.sid,
          analystName: session.analystName,
          role: session.role,
          mode: session.mode,
          expiresAt: new Date(session.exp * 1000).toISOString(),
        }
      : null,
  });
}

export async function POST(request: Request) {
  let body: { passcode?: string } = {};
  try {
    const raw = await request.text();
    if (raw.trim()) {
      body = JSON.parse(raw) as { passcode?: string };
    }
  } catch {
    return NextResponse.json(
      { error: 'INVALID_JSON', message: 'Body JSON không hợp lệ.' },
      { status: 400 },
    );
  }

  const dbMode = getDbMode();
  const hasPasscodeEnv = isOpsPasscodeRequired();

  // On live Supabase DB, NEVER silently issue open DEMO sessions unless explicitly opted in
  if (dbMode === 'supabase' && !hasPasscodeEnv && !isDemoSessionAllowedOnLiveDb()) {
    return NextResponse.json(
      {
        error: 'OPS_AUTH_NOT_CONFIGURED',
        message:
          'Môi trường Supabase thật yêu cầu cấu hình OPS_DEMO_PASSCODE (hoặc OPS_ALLOW_DEMO_SESSION=true cho sandbox).',
      },
      { status: 503 },
    );
  }

  if (hasPasscodeEnv && !verifyOpsPasscode(body.passcode)) {
    return NextResponse.json(
      {
        error: 'INVALID_PASSCODE',
        message: 'Mã xác thực Chuyên viên không chính xác.',
      },
      { status: 401 },
    );
  }

  const mode: 'DEMO' | 'VERIFIED' = hasPasscodeEnv ? 'VERIFIED' : 'DEMO';
  // Server-authoritative analyst identity: NEVER accept client-supplied analystName
  const authoritativeName = resolveAuthoritativeAnalystName(mode);

  let token: string;
  try {
    token = issueOpsSessionCookieValue({
      analystName: authoritativeName,
      mode,
    });
  } catch (err) {
    if (err instanceof OpsSessionConfigError) {
      return NextResponse.json(
        { error: 'OPS_SESSION_MISCONFIGURED', message: err.message },
        { status: 503 },
      );
    }
    throw err;
  }

  const verified = verifyOpsSessionToken(token)!;

  try {
    const repos = getServerRepos();
    await repos.audit.append({
      actor: 'HUMAN_ANALYST',
      action: 'OPS_SESSION_START',
      targetId: verified.sid,
      metadata: {
        analystName: verified.analystName,
        mode: verified.mode,
      },
    });
  } catch {
    // Non-blocking audit log on session start
  }

  const res = NextResponse.json(
    {
      authenticated: true,
      session: {
        sid: verified.sid,
        analystName: verified.analystName,
        role: verified.role,
        mode: verified.mode,
        expiresAt: new Date(verified.exp * 1000).toISOString(),
      },
    },
    { status: 200 },
  );
  res.headers.set('Set-Cookie', buildOpsSessionSetCookieHeader(token));
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ authenticated: false, session: null }, { status: 200 });
  res.headers.set('Set-Cookie', buildClearOpsSessionCookieHeader());
  return res;
}
