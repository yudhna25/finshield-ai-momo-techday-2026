import crypto from 'node:crypto';
import { NextResponse } from 'next/server';

export const OPS_SESSION_COOKIE = 'finshield_ops_session';
const OPS_SESSION_TTL_SECONDS = 8 * 3600; // 8 hours
const DEV_SESSION_FALLBACK_SECRET = 'finshield-ops-session-local-dev-secret-2026';

export class OpsSessionConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'OpsSessionConfigError';
  }
}

export interface OpsSessionPayload {
  sid: string;
  analystName: string;
  role: 'OPS_ANALYST';
  mode: 'DEMO' | 'VERIFIED';
  iat: number;
  exp: number;
}

function isPlaceholderSecret(val?: string): boolean {
  if (!val) return true;
  const trimmed = val.trim();
  return trimmed.length < 16 || trimmed.toLowerCase().startsWith('change-me');
}

export function isSessionSigningConfigured(): boolean {
  const dedicated = process.env.FINSHIELD_OPS_SESSION_SECRET?.trim();
  const shared = process.env.FINSHIELD_HMAC_SECRET?.trim();
  if (!isPlaceholderSecret(dedicated)) return true;
  if (!isPlaceholderSecret(shared)) return true;
  return process.env.NODE_ENV !== 'production';
}

function getSessionSecret(): string {
  const dedicated = process.env.FINSHIELD_OPS_SESSION_SECRET?.trim();
  if (!isPlaceholderSecret(dedicated)) return dedicated!;

  const shared = process.env.FINSHIELD_HMAC_SECRET?.trim();
  if (!isPlaceholderSecret(shared)) return shared!;

  if (process.env.NODE_ENV === 'production') {
    throw new OpsSessionConfigError(
      'FINSHIELD_OPS_SESSION_SECRET hoặc FINSHIELD_HMAC_SECRET chưa được cấu hình an toàn (>= 16 ký tự) cho môi trường production.',
    );
  }
  return DEV_SESSION_FALLBACK_SECRET;
}

function signPayloadB64(payloadB64: string): string {
  return crypto
    .createHmac('sha256', getSessionSecret())
    .update(payloadB64)
    .digest('base64url');
}

function sanitizeAnalystName(raw?: string): string {
  const cleaned = (raw ?? '')
    .replace(/[\r\n\t<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40);
  return cleaned || 'Analyst #01';
}

export function resolveAuthoritativeAnalystName(mode: 'DEMO' | 'VERIFIED'): string {
  if (mode === 'VERIFIED') {
    const configured = process.env.OPS_VERIFIED_ANALYST_NAME?.trim();
    const base = sanitizeAnalystName(configured || 'Analyst #01').replace(/^demo\s+/i, '');
    return base.includes('(Verified)') ? base : `${base} (Verified)`;
  }
  return 'Demo Analyst #01';
}

export function isOpsPasscodeRequired(): boolean {
  return Boolean(process.env.OPS_DEMO_PASSCODE?.trim());
}

export function isDemoSessionAllowedOnLiveDb(): boolean {
  return process.env.OPS_ALLOW_DEMO_SESSION?.trim().toLowerCase() === 'true';
}

export function verifyOpsPasscode(candidate?: string): boolean {
  const expected = process.env.OPS_DEMO_PASSCODE?.trim();
  if (!expected) return true;
  if (!candidate) return false;
  const a = Buffer.from(candidate.trim(), 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function issueOpsSessionCookieValue(input?: {
  analystName?: string;
  mode?: 'DEMO' | 'VERIFIED';
}): string {
  const mode = input?.mode ?? (isOpsPasscodeRequired() ? 'VERIFIED' : 'DEMO');
  const nowSec = Math.floor(Date.now() / 1000);
  const payload: OpsSessionPayload = {
    sid: `ops-${crypto.randomBytes(8).toString('hex')}`,
    analystName: input?.analystName
      ? sanitizeAnalystName(input.analystName)
      : resolveAuthoritativeAnalystName(mode),
    role: 'OPS_ANALYST',
    mode,
    iat: nowSec,
    exp: nowSec + OPS_SESSION_TTL_SECONDS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = signPayloadB64(payloadB64);
  return `${payloadB64}.${sig}`;
}

export function verifyOpsSessionToken(rawToken?: string | null): OpsSessionPayload | null {
  if (!rawToken || typeof rawToken !== 'string') return null;
  const dotIdx = rawToken.indexOf('.');
  if (dotIdx <= 0 || dotIdx === rawToken.length - 1) return null;

  let expectedSig: string;
  try {
    expectedSig = signPayloadB64(rawToken.slice(0, dotIdx));
  } catch {
    return null;
  }

  const payloadB64 = rawToken.slice(0, dotIdx);
  const providedSig = rawToken.slice(dotIdx + 1);

  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (providedBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8'),
    ) as Partial<OpsSessionPayload>;

    if (
      typeof parsed.sid !== 'string' ||
      typeof parsed.analystName !== 'string' ||
      parsed.role !== 'OPS_ANALYST' ||
      (parsed.mode !== 'DEMO' && parsed.mode !== 'VERIFIED') ||
      typeof parsed.exp !== 'number' ||
      typeof parsed.iat !== 'number'
    ) {
      return null;
    }

    const nowSec = Math.floor(Date.now() / 1000);
    if (parsed.exp <= nowSec) return null;

    return parsed as OpsSessionPayload;
  } catch {
    return null;
  }
}

export function parseCookieHeader(cookieHeader: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(val);
      } catch {
        out[key] = val;
      }
    }
  }
  return out;
}

export function getOpsSessionFromRequest(request: Request): OpsSessionPayload | null {
  const cookies = parseCookieHeader(request.headers.get('cookie'));
  return verifyOpsSessionToken(cookies[OPS_SESSION_COOKIE]);
}

export function requireOpsSession(
  request: Request,
): { session: OpsSessionPayload } | { errorResponse: Response } {
  const session = getOpsSessionFromRequest(request);
  if (!session) {
    return {
      errorResponse: NextResponse.json(
        {
          error: 'OPS_SESSION_REQUIRED',
          message:
            'Phiên chuyên viên An ninh chưa được xác thực. Vui lòng đăng nhập chế độ Chuyên viên trên /ops.',
        },
        { status: 401 },
      ),
    };
  }
  return { session };
}

export function buildOpsSessionSetCookieHeader(token: string): string {
  const parts = [
    `${OPS_SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${OPS_SESSION_TTL_SECONDS}`,
  ];
  if (process.env.NODE_ENV === 'production') {
    parts.push('Secure');
  }
  return parts.join('; ');
}

export function buildClearOpsSessionCookieHeader(): string {
  const parts = [
    `${OPS_SESSION_COOKIE}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
  ];
  if (process.env.NODE_ENV === 'production') {
    parts.push('Secure');
  }
  return parts.join('; ');
}
