import type { SupabaseClient } from '@supabase/supabase-js';
import type { InvestigationsRepo } from '@/shared/db-interfaces';
import type {
  AgentTraceStep,
  EntityGraphPayload,
  OpsInvestigationResult,
  PolicyRuleAST,
} from '@/shared/types';
import { mapPolicyRow, type PolicyRuleRow } from './policies-repo';

interface InvestigationRow {
  id: string;
  alert_id: string;
  campaign_title: string;
  summary_vi: string;
  traces_json: AgentTraceStep[];
  graph_json: EntityGraphPayload;
  draft_policy_id: string | null;
  telemetry_json: OpsInvestigationResult['telemetry'] & {
    fallbackDraftPolicy?: PolicyRuleAST;
  };
  created_at: string;
}

export function createInvestigationsRepo(client: SupabaseClient): InvestigationsRepo {
  return {
    async saveInvestigation(result: OpsInvestigationResult): Promise<OpsInvestigationResult> {
      const { error } = await client.from('investigation_cases').upsert(
        {
          id: result.caseId,
          alert_id: result.alertId,
          campaign_title: result.campaignTitle,
          summary_vi: result.summaryVi,
          traces_json: result.traces,
          graph_json: result.graph,
          draft_policy_id: result.draftPolicy?.id ?? null,
          telemetry_json: {
            ...result.telemetry,
            fallbackDraftPolicy: result.draftPolicy,
          },
        },
        { onConflict: 'id' },
      );

      if (error) {
        throw new Error(`Failed to save investigation case: ${error.message}`);
      }
      return result;
    },

    async listRecent(limit = 20): Promise<OpsInvestigationResult[]> {
      const { data, error } = await client
        .from('investigation_cases')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw new Error(`Failed to list investigations: ${error.message}`);
      const rows = (data as InvestigationRow[] | null) ?? [];
      if (rows.length === 0) return [];

      const policyIds = Array.from(
        new Set(rows.map((r) => r.draft_policy_id).filter((id): id is string => Boolean(id))),
      );
      const policyMap = new Map<string, PolicyRuleAST>();
      if (policyIds.length > 0) {
        const { data: policies } = await client
          .from('policy_rules')
          .select('*')
          .in('id', policyIds);

        for (const p of (policies as PolicyRuleRow[] | null) ?? []) {
          policyMap.set(p.id, mapPolicyRow(p));
        }
      }

      return rows
        .map((row): OpsInvestigationResult | null => {
          const linkedPolicy =
            (row.draft_policy_id ? policyMap.get(row.draft_policy_id) : undefined) ??
            row.telemetry_json?.fallbackDraftPolicy;

          if (!linkedPolicy) return null;

          return {
            caseId: row.id,
            alertId: row.alert_id,
            campaignTitle: row.campaign_title,
            summaryVi: row.summary_vi,
            traces: Array.isArray(row.traces_json) ? row.traces_json : [],
            graph: row.graph_json ?? { caseId: row.id, nodes: [], edges: [] },
            draftPolicy: linkedPolicy,
            telemetry: {
              totalMs: Number(row.telemetry_json?.totalMs ?? 0),
              modelUsed: String(row.telemetry_json?.modelUsed ?? 'deepseek-flash'),
              estimatedCostVnd: Number(row.telemetry_json?.estimatedCostVnd ?? 0),
              fallbackUsed: Boolean(row.telemetry_json?.fallbackUsed),
            },
          };
        })
        .filter((item): item is OpsInvestigationResult => item !== null);
    },
  };
}
