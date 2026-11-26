import type { SupabaseClient } from '@supabase/supabase-js';
import type { AlertsRepo, UpsertAlertInput } from '@/shared/db-interfaces';
import type { ForensicsSignal, ScamAlertRecord } from '@/shared/types';
import {
  ensureMaskedAccount,
  normalizeDomain,
  redactPiiText,
  safeAlertSummary,
  sanitizeAlertSignals,
} from './batch-scorer';
import { emitOpsRealtimeEvent } from './ops-events';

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

export interface ServerAlertsRepo extends AlertsRepo {
  getByVerdictId?(verdictId: string): Promise<ScamAlertRecord | null>;
  updateStatus(
    id: string,
    status: ScamAlertRecord['status'],
    expectedStatus?: ScamAlertRecord['status'],
  ): Promise<ScamAlertRecord | null>;
}

export function sanitizeAlert<T extends UpsertAlertInput & { id?: string }>(alert: T): T {
  // Only repository fixtures and the server-generated drill own these identifiers.
  const seed = alert.id?.match(/^alert-seed-(0[1-6])$/)?.[1];
  const synthetic = (seed && alert.verdictId === `vrd-seed-${seed}`) ||
    (alert.source === 'SIMULATED_DRILL' && /^drill-[qam][1-4]-[A-F0-9]{4}$/.test(alert.verdictId));
  const maskedAccount = synthetic && /^\*{3}\d{4}$/.test(alert.maskedAccount ?? '')
    ? alert.maskedAccount
    : ensureMaskedAccount(alert.maskedAccount);
  if (synthetic) {
    const rawSignals = Array.isArray(alert.signals) ? alert.signals : [];
    return {
      ...alert,
      maskedAccount,
      piiRedactedPreview: redactPiiText(alert.piiRedactedPreview) || undefined,
      signals: rawSignals
        .filter((signal): signal is ForensicsSignal => Boolean(signal && typeof signal === 'object'))
        .map((signal) => ({
          ...signal,
          title: redactPiiText(signal.title),
          evidence: redactPiiText(signal.evidence),
        })),
    };
  }
  const domain = normalizeDomain(alert.domainNormalized);
  const legacyIdentifier = alert.maskedAccount?.match(/^\*{0,3}(\d+)$/)?.[1];
  const hmac = /^[a-f0-9]{64}$/i;
  // Legacy rows can contain user or model prose without the identifiers needed to redact it.
  return {
    ...alert,
    maskedAccount,
    domainNormalized: domain && redactPiiText(domain, [legacyIdentifier]) === domain ? domain : undefined,
    recipientAccountHash: hmac.test(alert.recipientAccountHash ?? '') ? alert.recipientAccountHash : undefined,
    deviceHash: hmac.test(alert.deviceHash ?? '') ? alert.deviceHash : undefined,
    piiRedactedPreview: safeAlertSummary(alert.typology),
    signals: sanitizeAlertSignals(alert.signals),
  };
}

export function mapAlertRow(row: ScamAlertRow): ScamAlertRecord {
  const parsedAmount =
    row.amount_vnd !== null && row.amount_vnd !== undefined ? Number(row.amount_vnd) : undefined;
  return sanitizeAlert<ScamAlertRecord>({
    id: row.id,
    verdictId: row.verdict_id,
    typology: row.typology,
    riskScore: Number(row.risk_score),
    riskLevel: row.risk_level,
    amountVnd: parsedAmount !== undefined && Number.isFinite(parsedAmount) ? parsedAmount : undefined,
    maskedAccount: row.masked_account ?? undefined,
    recipientAccountHash: row.recipient_account_hash ?? undefined,
    domainNormalized: row.domain_normalized ?? undefined,
    deviceHash: row.device_hash ?? undefined,
    accountAgeDays: row.account_age_days ?? undefined,
    piiRedactedPreview: row.pii_redacted_preview ?? undefined,
    signals: Array.isArray(row.signals_json) ? row.signals_json : [],
    status: row.status,
    source: row.source,
    userReported: Boolean(row.user_reported),
    createdAt: row.created_at,
  });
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

export function createAlertsRepo(client: SupabaseClient): ServerAlertsRepo {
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
    const safeExisting = mapAlertRow(existing);

    const { data: updated, error: updateErr } = await client
      .from('scam_alerts')
      .update({
        risk_score: mergedScore,
        risk_level: mergedRiskLevel,
        user_reported: mergedUserReported,
        source: input.userReported ? 'USER_REPORT' : existing.source,
        masked_account: safeExisting.maskedAccount ?? null,
        pii_redacted_preview: safeExisting.piiRedactedPreview ?? null,
        signals_json: safeExisting.signals,
      })
      .eq('id', existing.id)
      .select('*')
      .single<ScamAlertRow>();

    if (updateErr || !updated) {
      throw new Error(`Failed to update alert: ${updateErr?.message ?? 'unknown error'}`);
    }
    emitOpsRealtimeEvent('alerts_changed');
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
      const safeInput = sanitizeAlert(input);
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
          masked_account: safeInput.maskedAccount ?? null,
          recipient_account_hash: safeInput.recipientAccountHash ?? null,
          domain_normalized: safeInput.domainNormalized ?? null,
          device_hash: safeInput.deviceHash ?? null,
          account_age_days: safeAgeDays,
          pii_redacted_preview: safeInput.piiRedactedPreview ?? null,
          signals_json: safeInput.signals,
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
      emitOpsRealtimeEvent('alerts_changed');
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
      if (data) emitOpsRealtimeEvent('alerts_changed');
      return data ? mapAlertRow(data) : null;
    },

    async getByVerdictId(verdictId: string): Promise<ScamAlertRecord | null> {
      const { data, error } = await client
        .from('scam_alerts')
        .select('*')
        .eq('verdict_id', verdictId)
        .maybeSingle<ScamAlertRow>();

      if (error) throw new Error(`Failed to lookup alert by verdictId: ${error.message}`);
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

    async updateStatus(id, status, expectedStatus) {
      const update = client.from('scam_alerts').update({ status }).eq('id', id);
      const matching = expectedStatus === undefined ? update : update.eq('status', expectedStatus);
      const { data, error } = await matching.select('*').maybeSingle<ScamAlertRow>();

      if (error) throw new Error(`Failed to update alert status: ${error.message}`);
      return data ? mapAlertRow(data) : null;
    },
  };
}
