import type { SupabaseClient } from '@supabase/supabase-js';
import type { AuditLogRepo } from '@/shared/db-interfaces';
import type { AuditLogEntry } from '@/shared/types';

interface AuditLogRow {
  id: string;
  actor: AuditLogEntry['actor'];
  action: string;
  target_id: string | null;
  metadata_json: Record<string, unknown> | null;
  created_at: string;
}

function mapAuditRow(row: AuditLogRow): AuditLogEntry {
  return {
    id: row.id,
    actor: row.actor,
    action: row.action,
    targetId: row.target_id ?? undefined,
    metadata: row.metadata_json ?? undefined,
    createdAt: row.created_at,
  };
}

export function createAuditLogRepo(client: SupabaseClient): AuditLogRepo {
  return {
    async append(entry: AuditLogEntry): Promise<void> {
      const { error } = await client.from('audit_logs').insert({
        actor: entry.actor,
        action: entry.action,
        target_id: entry.targetId ?? null,
        metadata_json: entry.metadata ?? {},
      });

      if (error) throw new Error(`Failed to append audit log: ${error.message}`);
    },

    async listRecent(limit = 50): Promise<AuditLogEntry[]> {
      const { data, error } = await client
        .from('audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw new Error(`Failed to list audit logs: ${error.message}`);
      return ((data as AuditLogRow[] | null) ?? []).map(mapAuditRow);
    },
  };
}
