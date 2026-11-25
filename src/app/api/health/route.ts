import { getDbMode, getServerRepos } from '@/lib/db';
import { handleHealthCheck } from '@/lib/db/health-service';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handleHealthCheck({
    repos: getServerRepos(),
    dbMode: getDbMode(),
  });
}
