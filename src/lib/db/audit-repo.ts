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
      const entries: AuditLogEntry[] = [];
      let cursor: AuditLogRow | undefined;
      while (entries.length < limit) {
        const pageSize = Math.min(limit - entries.length, 1000);
        const query = client.from('audit_logs').select('*')
          .order('created_at', { ascending: false })
          .order('id', { ascending: false })
          .limit(pageSize);
        // New audit rows can arrive between pages. Continue from the last row read.
        if (cursor) {
          const time = cursor.created_at;
          query.or(`created_at.lt.${time},and(created_at.eq.${time},id.lt.${JSON.stringify(cursor.id)})`);
        }
        const { data, error } = await query;
        if (error) throw new Error(`Failed to list audit logs: ${error.message}`);
        const page = (data as AuditLogRow[] | null) ?? [];
        entries.push(...page.map(mapAuditRow));
        if (page.length < pageSize) break;
        cursor = page[page.length - 1];
      }
      return entries;
    },
  };
}
