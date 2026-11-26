import type { SupabaseClient } from '@supabase/supabase-js';
import type { AlertsRepo, UpsertAlertInput } from '@/shared/db-interfaces';
import type { ForensicsSignal, ScamAlertRecord } from '@/shared/types';
import { ensureMaskedAccount, redactPiiText } from './batch-scorer';

interface ScamAlertRow {
  id: string;
  verdict_id: string;
  typology: ScamAlertRecord['typology'];
  risk_score: number;
  risk_level: ScamAlertRecord['riskLevel'];
  amount_vnd: number | string | null;
  masked_account: string | null;
  recipient_account_hash: string | null;
  domain_normalized: string | null;
  device_hash: string | null;
  account_age_days: number | null;
  pii_redacted_preview: string | null;
  signals_json: ForensicsSignal[] | null;
  status: ScamAlertRecord['status'];
  source: ScamAlertRecord['source'];
  user_reported: boolean;
  created_at: string;
}

export function mapAlertRow(row: ScamAlertRow): ScamAlertRecord {
  const parsedAmount =
    row.amount_vnd !== null && row.amount_vnd !== undefined ? Number(row.amount_vnd) : undefined;
  return {
    id: row.id,
    verdictId: row.verdict_id,
    typology: row.typology,
    riskScore: Number(row.risk_score),
    riskLevel: row.risk_level,
    amountVnd: parsedAmount !== undefined && Number.isFinite(parsedAmount) ? parsedAmount : undefined,
    maskedAccount: ensureMaskedAccount(row.masked_account ?? undefined),
    recipientAccountHash: row.recipient_account_hash ?? undefined,
    domainNormalized: row.domain_normalized ?? undefined,
    deviceHash: row.device_hash ?? undefined,
    accountAgeDays: row.account_age_days ?? undefined,
    piiRedactedPreview: row.pii_redacted_preview
      ? redactPiiText(row.pii_redacted_preview)
      : undefined,
    signals: Array.isArray(row.signals_json) ? row.signals_json : [],
    status: row.status,
    source: row.source,
    userReported: Boolean(row.user_reported),
    createdAt: row.created_at,
  };
}

function clampRiskScore(score: number): number {
  return Math.max(0, Math.min(100, Math.round(score)));
}

function scoreToRiskLevel(score: number): ScamAlertRecord['riskLevel'] {
  if (score >= 80) return 'CRITICAL';
  if (score >= 55) return 'HIGH';
  if (score >= 30) return 'CAUTION';
  return 'SAFE';
}

export function createAlertsRepo(client: SupabaseClient): AlertsRepo {
  async function updateExistingAlert(
    existing: ScamAlertRow,
    input: UpsertAlertInput,
  ): Promise<ScamAlertRecord> {
    const mergedScore = clampRiskScore(Math.max(Number(existing.risk_score), input.riskScore));
    const mergedRiskLevel =
      mergedScore > Number(existing.risk_score)
        ? scoreToRiskLevel(mergedScore)
        : existing.risk_level;
    const mergedUserReported = Boolean(existing.user_reported) || input.userReported;

    const { data: updated, error: updateErr } = await client
      .from('scam_alerts')
      .update({
        risk_score: mergedScore,
        risk_level: mergedRiskLevel,
        user_reported: mergedUserReported,
        source: input.userReported ? 'USER_REPORT' : existing.source,
      })
      .eq('id', existing.id)
      .select('*')
      .single<ScamAlertRow>();

    if (updateErr || !updated) {
      throw new Error(`Failed to update alert: ${updateErr?.message ?? 'unknown error'}`);
    }
    return mapAlertRow(updated);
  }

  return {
    async upsertAlert(input: UpsertAlertInput): Promise<ScamAlertRecord> {
      const { data: existing, error: fetchErr } = await client
        .from('scam_alerts')
        .select('*')
        .eq('verdict_id', input.verdictId)
        .maybeSingle<ScamAlertRow>();

      if (fetchErr) throw new Error(`Failed to lookup alert: ${fetchErr.message}`);

      if (existing) {
        return updateExistingAlert(existing, input);
      }

      const safeRiskScore = clampRiskScore(input.riskScore);
      const safeAmount =
        input.amountVnd !== undefined && Number.isFinite(input.amountVnd)
          ? Math.round(input.amountVnd)
          : null;
      const safeAgeDays =
        input.accountAgeDays !== undefined && Number.isFinite(input.accountAgeDays)
          ? Math.round(input.accountAgeDays)
          : null;

      const { data: inserted, error: insertErr } = await client
        .from('scam_alerts')
        .insert({
          verdict_id: input.verdictId,
          typology: input.typology,
          risk_score: safeRiskScore,
          risk_level: input.riskLevel,
          amount_vnd: safeAmount,
          masked_account: ensureMaskedAccount(input.maskedAccount) ?? null,
          recipient_account_hash: input.recipientAccountHash ?? null,
          domain_normalized: input.domainNormalized ?? null,
          device_hash: input.deviceHash ?? null,
          account_age_days: safeAgeDays,
          pii_redacted_preview: input.piiRedactedPreview
            ? redactPiiText(input.piiRedactedPreview)
            : null,
          signals_json: input.signals,
          status: 'NEW',
          source: input.source,
          user_reported: input.userReported,
        })
        .select('*')
        .single<ScamAlertRow>();

      // Handle concurrent unique_violation (Postgres 23505) gracefully by updating the winning row
      if (insertErr && (insertErr.code === '23505' || insertErr.message.includes('duplicate key'))) {
        const { data: raced, error: retryFetchErr } = await client
          .from('scam_alerts')
          .select('*')
          .eq('verdict_id', input.verdictId)
          .maybeSingle<ScamAlertRow>();
        if (retryFetchErr || !raced) {
          throw new Error(`Failed to resolve alert upsert conflict: ${retryFetchErr?.message ?? 'missing row'}`);
        }
        return updateExistingAlert(raced, input);
      }

      if (insertErr || !inserted) {
        throw new Error(`Failed to insert alert: ${insertErr?.message ?? 'unknown error'}`);
      }
      return mapAlertRow(inserted);
    },

    async escalateUserReport(verdictId: string): Promise<ScamAlertRecord | null> {
      const { data, error } = await client
        .from('scam_alerts')
        .update({ user_reported: true, source: 'USER_REPORT' })
        .eq('verdict_id', verdictId)
        .select('*')
        .maybeSingle<ScamAlertRow>();

      if (error) throw new Error(`Failed to escalate user report: ${error.message}`);
      return data ? mapAlertRow(data) : null;
    },

    async getById(id: string): Promise<ScamAlertRecord | null> {
      const { data, error } = await client
        .from('scam_alerts')
        .select('*')
        .eq('id', id)
        .maybeSingle<ScamAlertRow>();

      if (error) throw new Error(`Failed to get alert: ${error.message}`);
      return data ? mapAlertRow(data) : null;
    },

    async listAlerts(limit = 50): Promise<ScamAlertRecord[]> {
      const { data, error } = await client
        .from('scam_alerts')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw new Error(`Failed to list alerts: ${error.message}`);
      return ((data as ScamAlertRow[] | null) ?? []).map(mapAlertRow);
    },

    async updateStatus(id: string, status: ScamAlertRecord['status']): Promise<ScamAlertRecord | null> {
      const { data, error } = await client
        .from('scam_alerts')
        .update({ status })
        .eq('id', id)
        .select('*')
        .maybeSingle<ScamAlertRow>();

      if (error) throw new Error(`Failed to update alert status: ${error.message}`);
      return data ? mapAlertRow(data) : null;
    },
  };
}
