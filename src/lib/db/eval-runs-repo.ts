import type { SupabaseClient } from '@supabase/supabase-js';
import type { EvalRunsRepo } from '@/shared/db-interfaces';
import type { EvalRunSummary } from '@/shared/types';

interface EvalRunRow {
  id: string;
  run_name: string;
  total_cases: number;
  recall_critical: number;
  fpr_legit: number;
  p95_fast_ms: number;
  avg_cost_vnd: number;
  prompt_injection_resistance: number | null;
  created_at: string;
}

function mapEvalRow(row: EvalRunRow): EvalRunSummary {
  return {
    id: row.id,
    runName: row.run_name,
    totalCases: Number(row.total_cases),
    recallCritical: Number(row.recall_critical),
    fprLegit: Number(row.fpr_legit),
    p95FastMs: Number(row.p95_fast_ms),
    avgCostVnd: Number(row.avg_cost_vnd),
    promptInjectionResistance:
      row.prompt_injection_resistance !== null && row.prompt_injection_resistance !== undefined
        ? Number(row.prompt_injection_resistance)
        : undefined,
    createdAt: row.created_at,
  };
}

export function createEvalRunsRepo(client: SupabaseClient): EvalRunsRepo {
  return {
    async saveRun(run: EvalRunSummary): Promise<EvalRunSummary> {
      const { data, error } = await client
        .from('eval_runs')
        .upsert(
          {
            id: run.id,
            run_name: run.runName,
            total_cases: Math.max(0, Math.round(run.totalCases)),
            recall_critical: run.recallCritical,
            fpr_legit: run.fprLegit,
            p95_fast_ms: Math.max(0, Math.round(run.p95FastMs)),
            avg_cost_vnd: Math.max(0, Math.round(run.avgCostVnd)),
            prompt_injection_resistance: run.promptInjectionResistance ?? null,
            created_at: run.createdAt,
          },
          { onConflict: 'id' },
        )
        .select('*')
        .single<EvalRunRow>();

      if (error || !data) {
        throw new Error(`Failed to save eval run: ${error?.message ?? 'unknown error'}`);
      }
      return mapEvalRow(data);
    },

    async getLatest(): Promise<EvalRunSummary | null> {
      const { data, error } = await client
        .from('eval_runs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle<EvalRunRow>();

      if (error) throw new Error(`Failed to fetch latest eval run: ${error.message}`);
      return data ? mapEvalRow(data) : null;
    },
  };
}
