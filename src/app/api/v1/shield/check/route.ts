import { getServerRepos, resolveRuntimeHmacSecret } from '@/lib/db';
import { handlePublicShieldCheck } from './handler';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export function POST(request: Request) {
  return handlePublicShieldCheck(request, {
    repos: getServerRepos(),
    hmacSecret: resolveRuntimeHmacSecret(),
  });
}
