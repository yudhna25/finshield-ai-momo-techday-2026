import { NextResponse } from 'next/server';
import { getServerRepos } from '@/lib/db';
import {
  buildClearOpsSessionCookieHeader,
  buildOpsSessionSetCookieHeader,
  getOpsSessionFromRequest,
  isOpsPasscodeRequired,
  issueOpsSessionCookieValue,
  verifyOpsPasscode,
} from '@/lib/db/ops-session';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const session = getOpsSessionFromRequest(request);
  return NextResponse.json({
    authenticated: Boolean(session),
    passcodeRequired: isOpsPasscodeRequired(),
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
  let body: { analystName?: string; passcode?: string } = {};
  try {
    const raw = await request.text();
    if (raw.trim()) {
      body = JSON.parse(raw) as { analystName?: string; passcode?: string };
    }
  } catch {
    return NextResponse.json(
      { error: 'INVALID_JSON', message: 'Body JSON không hợp lệ.' },
      { status: 400 },
    );
  }

  if (!verifyOpsPasscode(body.passcode)) {
    return NextResponse.json(
      {
        error: 'INVALID_PASSCODE',
        message: 'Mã xác thực Chuyên viên không chính xác.',
      },
      { status: 401 },
    );
  }

  const mode = isOpsPasscodeRequired() ? 'VERIFIED' : 'DEMO';
  const token = issueOpsSessionCookieValue({
    analystName: body.analystName || 'Analyst #01',
    mode,
  });

  // Extract normalized session payload by reading back verified token
  const { verifyOpsSessionToken } = await import('@/lib/db/ops-session');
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
