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

let cachedRepos: ServerRepos | null = null;
let cachedMode: DbMode | null = null;

export function getDbMode(): DbMode {
  return isSupabaseConfigured() ? 'supabase' : 'in-memory';
}

export function getServerRepos(): ServerRepos {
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

  const memoryRepos = createInMemoryRepos();
  const rawAlerts = memoryRepos.alerts;
  cachedRepos = {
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
  resolveRuntimeHmacSecret,
};
