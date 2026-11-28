import type { FinShieldRepos } from '@/shared/db-interfaces';
import { createInMemoryRepos } from '@/shared/in-memory-repos';
import { createAlertsRepo, sanitizeAlert, type ServerAlertsRepo } from './alerts-repo';
import { createApiKeysRepo } from './api-keys-repo';
import { createAuditLogRepo } from './audit-repo';
import { resolveRuntimeHmacSecret } from './batch-scorer';
import { createEvalRunsRepo } from './eval-runs-repo';
import {
  createGuardianRepo,
  emitGuardianBroadcast,
  mintGuardianRealtimeJwt,
} from './guardian-repo';
import { createInvestigationsRepo } from './investigations-repo';
import { emitOpsRealtimeEvent } from './ops-events';
import { createPatternsRepo } from './patterns-repo';
import { createPoliciesRepo } from './policies-repo';
import { getBrowserSupabaseClient, isBrowserSupabaseConfigured } from './supabase-browser';
import {
  getServerSupabaseClient,
  isSupabaseConfigured,
  resetServerSupabaseClient,
} from './supabase-server';

export type DbMode = 'supabase' | 'in-memory';

type ServerRepos = Omit<FinShieldRepos, 'alerts'> & { alerts: ServerAlertsRepo };

// T-027 / P1-4: `next dev` compiles each route on demand and can give every route bundle its own
// copy of this module. Module-level variables would then hold separate in-memory stores, so an alert
// written by /api/shield/analyze was invisible to /api/shield/guardian (404). Keep the cache on
// globalThis so every bundle in the same Node process shares one store (standard Next.js pattern).
const globalForRepos = globalThis as unknown as {
  __finshieldServerRepos?: { repos: ServerRepos; mode: DbMode };
};

export function getDbMode(): DbMode {
  return isSupabaseConfigured() ? 'supabase' : 'in-memory';
}

export function getServerRepos(): ServerRepos {
  const mode = getDbMode();
  const cached = globalForRepos.__finshieldServerRepos;
  if (cached && cached.mode === mode) {
    return cached.repos;
  }

  const client = getServerSupabaseClient();
  if (client) {
    const repos: ServerRepos = {
      alerts: createAlertsRepo(client),
      policies: createPoliciesRepo(client),
      patterns: createPatternsRepo(client),
      guardian: createGuardianRepo(client),
      investigations: createInvestigationsRepo(client),
      evalRuns: createEvalRunsRepo(client),
      apiKeys: createApiKeysRepo(client),
      audit: createAuditLogRepo(client),
      // The Supabase adapter lands with migration 004 in Task 2.
      community: createInMemoryRepos().community,
    };
    globalForRepos.__finshieldServerRepos = { repos, mode: 'supabase' };
    return repos;
  }

  const memoryRepos = createInMemoryRepos();
  const rawAlerts = memoryRepos.alerts;
  const repos: ServerRepos = {
    ...memoryRepos,
    alerts: {
      async upsertAlert(input) {
        const saved = sanitizeAlert(await rawAlerts.upsertAlert(sanitizeAlert(input)));
        emitOpsRealtimeEvent('alerts_changed');
        return saved;
      },
      async escalateUserReport(verdictId) {
        const alert = await rawAlerts.escalateUserReport(verdictId);
        if (alert) emitOpsRealtimeEvent('alerts_changed');
        return alert && sanitizeAlert(alert);
      },
      async getByVerdictId(verdictId) {
        const match = (await rawAlerts.listAlerts(500)).find((a) => a.verdictId === verdictId);
        return match ? sanitizeAlert(match) : null;
      },
      async getById(id) {
        const alert = await rawAlerts.getById(id);
        return alert && sanitizeAlert(alert);
      },
      async listAlerts(limit) {
        return (await rawAlerts.listAlerts(limit)).map(sanitizeAlert);
      },
      async updateStatus(id, status, expectedStatus) {
        if (expectedStatus !== undefined) {
          const current = await rawAlerts.getById(id);
          if (current?.status !== expectedStatus) return null;
        }
        const alert = await rawAlerts.updateStatus(id, status);
        return alert && sanitizeAlert(alert);
      },
    },
  };
  globalForRepos.__finshieldServerRepos = { repos, mode: 'in-memory' };
  return repos;
}

export function resetServerReposCache(): void {
  delete globalForRepos.__finshieldServerRepos;
  resetServerSupabaseClient();
}

export {
  isSupabaseConfigured,
  getServerSupabaseClient,
  isBrowserSupabaseConfigured,
  getBrowserSupabaseClient,
  emitGuardianBroadcast,
  mintGuardianRealtimeJwt,
  resolveRuntimeHmacSecret,
};
