import crypto from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { GUARDIAN_TOKEN_TTL_MINUTES } from '@/shared/constants';
import {
  GuardianAlreadyRespondedError,
  GuardianExpiredError,
  GuardianNotFoundError,
  type CreateGuardianInput,
  type GuardianRepo,
} from '@/shared/db-interfaces';
import type { GuardianApprovalRequest, GuardianDecisionStatus } from '@/shared/types';
import { getServerSupabaseClient } from './supabase-server';

interface GuardianRequestRow {
  id: string;
  alert_id: string;
  sender_alias: string;
  guardian_name: string;
  amount_vnd: number | string;
  risk_summary: string;
  status: GuardianDecisionStatus;
  share_token: string;
  expires_at: string;
  created_at: string;
  responded_at: string | null;
}

function mapGuardianRow(row: GuardianRequestRow): GuardianApprovalRequest {
  return {
    requestId: row.id,
    alertId: row.alert_id,
    senderAlias: row.sender_alias,
    guardianName: row.guardian_name,
    amountVnd: Number(row.amount_vnd ?? 0),
    riskSummary: row.risk_summary,
    status: row.status,
    shareToken: row.share_token,
    expiresAt: row.expires_at,
    createdAt: row.created_at,
    respondedAt: row.responded_at ?? undefined,
  };
}

export async function emitGuardianBroadcast(
  token: string,
  status: GuardianApprovalRequest['status'],
  explicitClient?: SupabaseClient | null,
): Promise<void> {
  const client = explicitClient ?? getServerSupabaseClient();
  if (!client) return;

  const channel = client.channel(`guardian:${token}`);
  try {
    await new Promise<void>((resolve) => {
      const timeout = setTimeout(() => resolve(), 2500);
      channel.subscribe(async (subStatus) => {
        if (subStatus === 'SUBSCRIBED') {
          try {
            await channel.send({
              type: 'broadcast',
              event: 'decision',
              payload: { status, respondedAt: new Date().toISOString() },
            });
          } finally {
            clearTimeout(timeout);
            resolve();
          }
        } else if (subStatus === 'CHANNEL_ERROR' || subStatus === 'TIMED_OUT') {
          clearTimeout(timeout);
          resolve();
        }
      });
    });
  } finally {
    try {
      await client.removeChannel(channel);
    } catch {
      // Best-effort cleanup; ignore disconnect errors on short-lived serverless calls
    }
  }
}

export function createGuardianRepo(client: SupabaseClient): GuardianRepo {
  return {
    async createRequest(input: CreateGuardianInput): Promise<GuardianApprovalRequest> {
      const now = Date.now();
      const shareToken = crypto.randomBytes(16).toString('hex');
      const expiresAt = new Date(now + GUARDIAN_TOKEN_TTL_MINUTES * 60_000).toISOString();

      const { data, error } = await client
        .from('guardian_requests')
        .insert({
          alert_id: input.alertId,
          sender_alias: input.senderAlias,
          guardian_name: input.guardianName,
          amount_vnd: Math.max(0, Math.round(input.amountVnd)),
          risk_summary: input.riskSummary,
          status: 'PENDING',
          share_token: shareToken,
          expires_at: expiresAt,
        })
        .select('*')
        .single<GuardianRequestRow>();

      if (error || !data) {
        throw new Error(`Failed to create guardian request: ${error?.message ?? 'unknown error'}`);
      }
      return mapGuardianRow(data);
    },

    async getByToken(token: string): Promise<GuardianApprovalRequest | null> {
      const { data, error } = await client
        .from('guardian_requests')
        .select('*')
        .eq('share_token', token)
        .maybeSingle<GuardianRequestRow>();

      if (error) throw new Error(`Failed to fetch guardian request: ${error.message}`);
      return data ? mapGuardianRow(data) : null;
    },

    async respondByToken(
      token: string,
      decision: Exclude<GuardianDecisionStatus, 'PENDING'>,
    ): Promise<GuardianApprovalRequest> {
      const { data: existing, error: fetchErr } = await client
        .from('guardian_requests')
        .select('*')
        .eq('share_token', token)
        .maybeSingle<GuardianRequestRow>();

      if (fetchErr) throw new Error(`Failed to fetch guardian request: ${fetchErr.message}`);
      if (!existing) throw new GuardianNotFoundError(token);
      if (new Date(existing.expires_at) <= new Date()) throw new GuardianExpiredError();
      if (existing.status !== 'PENDING') throw new GuardianAlreadyRespondedError();

      const respondedAt = new Date().toISOString();
      const { data: updated, error: updateErr } = await client
        .from('guardian_requests')
        .update({
          status: decision,
          responded_at: respondedAt,
        })
        .eq('id', existing.id)
        .eq('status', 'PENDING')
        .select('*')
        .maybeSingle<GuardianRequestRow>();

      if (updateErr) throw new Error(`Failed to update guardian decision: ${updateErr.message}`);
      if (!updated) throw new GuardianAlreadyRespondedError();

      await emitGuardianBroadcast(token, decision, client);
      return mapGuardianRow(updated);
    },
  };
}
