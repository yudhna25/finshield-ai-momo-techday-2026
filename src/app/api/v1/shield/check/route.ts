import { randomBytes } from 'node:crypto';
import { createInMemoryRepos } from '@/shared/in-memory-repos';
import { handlePublicShieldCheck } from './handler';

export const maxDuration = 60;
const repos = createInMemoryRepos();
const hmacSecret = process.env.FINSHIELD_HMAC_SECRET || randomBytes(32).toString('hex');

export function POST(request: Request) {
  return handlePublicShieldCheck(request, { repos, hmacSecret });
}
