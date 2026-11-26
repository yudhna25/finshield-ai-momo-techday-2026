import type { FinShieldRepos } from '@/shared/db-interfaces';
import { createInMemoryRepos } from '@/shared/in-memory-repos';
import { createAlertsRepo } from './alerts-repo';
import { createApiKeysRepo } from './api-keys-repo';
import { createAuditLogRepo } from './audit-repo';
import { createEvalRunsRepo } from './eval-runs-repo';
import {
  createGuardianRepo,
  emitGuardianBroadcast,
  mintGuardianRealtimeJwt,
} from './guardian-repo';
import { createInvestigationsRepo } from './investigations-repo';
import { createPatternsRepo } from './patterns-repo';
import { createPoliciesRepo } from './policies-repo';
import { getBrowserSupabaseClient, isBrowserSupabaseConfigured } from './supabase-browser';
import {
  getServerSupabaseClient,
  isSupabaseConfigured,
  resetServerSupabaseClient,
} from './supabase-server';

export type DbMode = 'supabase' | 'in-memory';

let cachedRepos: FinShieldRepos | null = null;
let cachedMode: DbMode | null = null;

export function getDbMode(): DbMode {
  return isSupabaseConfigured() ? 'supabase' : 'in-memory';
}

export function getServerRepos(): FinShieldRepos {
  const mode = getDbMode();
  if (cachedRepos && cachedMode === mode) {
    return cachedRepos;
  }

  const client = getServerSupabaseClient();
  if (client) {
    cachedRepos = {
      alerts: createAlertsRepo(client),
      policies: createPoliciesRepo(client),
      patterns: createPatternsRepo(client),
      guardian: createGuardianRepo(client),
      investigations: createInvestigationsRepo(client),
      evalRuns: createEvalRunsRepo(client),
      apiKeys: createApiKeysRepo(client),
      audit: createAuditLogRepo(client),
    };
    cachedMode = 'supabase';
    return cachedRepos;
  }

  cachedRepos = createInMemoryRepos();
  cachedMode = 'in-memory';
  return cachedRepos;
}

export function resetServerReposCache(): void {
  cachedRepos = null;
  cachedMode = null;
  resetServerSupabaseClient();
}

export {
  isSupabaseConfigured,
  getServerSupabaseClient,
  isBrowserSupabaseConfigured,
  getBrowserSupabaseClient,
  emitGuardianBroadcast,
  mintGuardianRealtimeJwt,
};
