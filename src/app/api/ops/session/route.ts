import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDbMode, getServerRepos } from '@/lib/db';
import {
  buildClearOpsSessionCookieHeader,
  buildOpsSessionSetCookieHeader,
  getOpsSessionFromRequest,
  isOpsPasscodeConfigured,
  isSessionSigningConfigured,
  issueOpsSessionCookieValue,
  OpsSessionConfigError,
  verifyOpsPasscode,
  verifyOpsSessionToken,
} from '@/lib/db/ops-session';
import { createFailedAttemptLimiter } from '@/lib/security/rate-limit';

export const dynamic = 'force-dynamic';
const sessionHeaders = { 'Cache-Control': 'private, no-store' };

/**
 * Chống dò mã Chuyên viên: tối đa 10 lần nhập SAI mỗi 15 phút cho mỗi IP. Nhập đúng thì không bị tính và xoá
 * bộ đếm, nên người dùng thật (kể cả nhiều giám khảo chung 1 IP) gần như không bao giờ chạm giới hạn.
 */
const passcodeFailures = createFailedAttemptLimiter({ maxFailures: 10, windowMs: 15 * 60_000 });
const sessionBodySchema = z.object({ passcode: z.string().optional() });

export async function GET(request: Request) {
  const session = getOpsSessionFromRequest(request);
  const dbMode = getDbMode();
  const passcodeRequired = dbMode === 'supabase' || isOpsPasscodeConfigured();

  return NextResponse.json(
    {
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
    },
    { headers: sessionHeaders },
  );
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    const raw = await request.text();
    body = raw.trim() ? JSON.parse(raw) : {};
  } catch {
    return NextResponse.json(
      { error: 'INVALID_JSON', message: 'Body JSON không hợp lệ.' },
      { status: 400 },
    );
  }

  const input = sessionBodySchema.safeParse(body);
  if (!input.success) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', message: 'Body phải là JSON object với passcode dạng chuỗi nếu được cung cấp.' },
      { status: 400 },
    );
  }

  const dbMode = getDbMode();
  const hasPasscode = isOpsPasscodeConfigured();

  if (dbMode === 'supabase' && !hasPasscode) {
    return NextResponse.json(
      {
        error: 'OPS_AUTH_NOT_CONFIGURED',
        message: 'Môi trường Supabase yêu cầu cấu hình OPS_DEMO_PASSCODE.',
      },
      { status: 503 },
    );
  }

  if (hasPasscode) {
    const retryAfter = passcodeFailures.retryAfter(request);
    if (retryAfter) {
      return NextResponse.json(
        {
          error: 'RATE_LIMIT_EXCEEDED',
          message: 'Nhập sai mã quá nhiều lần. Vui lòng thử lại sau ít phút.',
        },
        { status: 429, headers: { ...sessionHeaders, 'Retry-After': String(retryAfter) } },
      );
    }
  }

  if (hasPasscode && !verifyOpsPasscode(input.data.passcode)) {
    passcodeFailures.recordFailure(request);
    return NextResponse.json(
      {
        error: 'INVALID_PASSCODE',
        message: 'Mã xác thực Chuyên viên không chính xác.',
      },
      { status: 401 },
    );
  }

  if (hasPasscode) passcodeFailures.reset(request);

  let token: string;
  try {
    token = issueOpsSessionCookieValue({ mode: hasPasscode ? 'VERIFIED' : 'DEMO' });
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
    { status: 200, headers: sessionHeaders },
  );
  res.headers.set('Set-Cookie', buildOpsSessionSetCookieHeader(token));
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ authenticated: false, session: null }, { headers: sessionHeaders });
  res.headers.set('Set-Cookie', buildClearOpsSessionCookieHeader());
  return res;
}
