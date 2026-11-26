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

export const GUARDIAN_BROADCAST_EVENT = 'decision_updated';
const DEV_GUARDIAN_PROOF_SECRET = 'finshield-guardian-proof-local-dev-2026';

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

function getGuardianProofSecret(): string {
  return (
    process.env.FINSHIELD_HMAC_SECRET?.trim() ||
    process.env.FINSHIELD_OPS_SESSION_SECRET?.trim() ||
    DEV_GUARDIAN_PROOF_SECRET
  );
}

export function createGuardianChannelConfig(token: string, privateChannel = true) {
  return {
    topic: `guardian:${token}`,
    options: {
      config: {
        private: privateChannel,
        broadcast: { ack: true },
      },
    },
  };
}

export function createGuardianEventProof(
  token: string,
  status: GuardianApprovalRequest['status'],
  respondedAt: string,
): string {
  return crypto
    .createHmac('sha256', getGuardianProofSecret())
    .update(`guardian:${token}:${status}:${respondedAt}`)
    .digest('hex');
}

export function verifyGuardianEventProof(
  token: string,
  status: GuardianApprovalRequest['status'],
  respondedAt: string,
  proof: string,
): boolean {
  if (!proof || typeof proof !== 'string') return false;
  const expected = createGuardianEventProof(token, status, respondedAt);
  const a = Buffer.from(proof, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Mints a short-lived HS256 JWT scoped strictly to `guardian:<token>` for Supabase Private Realtime
 * (`realtime.messages` RLS policy `guardian_private_broadcast_select`).
 * Returns null if `SUPABASE_JWT_SECRET` is not configured (clients fall back to verified server polling).
 */
export function mintGuardianRealtimeJwt(token: string, ttlSeconds = 1800): string | null {
  const jwtSecret = process.env.SUPABASE_JWT_SECRET?.trim();
  const ttl = Math.floor(Math.min(ttlSeconds, GUARDIAN_TOKEN_TTL_MINUTES * 60));
  if (!jwtSecret || !token.trim() || !Number.isFinite(ttl) || ttl < 1) return null;

  const nowSec = Math.floor(Date.now() / 1000);
  const headerB64 = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' }), 'utf8').toString(
    'base64url',
  );
  const payloadB64 = Buffer.from(
    JSON.stringify({
      role: 'authenticated',
      aud: 'authenticated',
      guardian_token: token.trim(),
      iat: nowSec,
      exp: nowSec + ttl,
    }),
    'utf8',
  ).toString('base64url');

  const sig = crypto
    .createHmac('sha256', jwtSecret)
    .update(`${headerB64}.${payloadB64}`)
    .digest('base64url');
  return `${headerB64}.${payloadB64}.${sig}`;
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

export async function getVerifiedGuardianStatus(
  token: string,
  repo: GuardianRepo,
): Promise<{
  found: boolean;
  status?: GuardianDecisionStatus;
  expired?: boolean;
  respondedAt?: string;
}> {
  const req = await repo.getByToken(token);
  if (!req) return { found: false };
  return {
    found: true,
    status: req.status,
    expired: new Date(req.expiresAt) <= new Date(),
    respondedAt: req.respondedAt,
  };
}

/**
 * Emits a server-authenticated Broadcast event on a private Realtime channel (`private: true`, `ack: true`).
 * Includes HMAC proof and `refetchRequired: true` so clients treat the broadcast as a wake-up trigger
 * and re-read authoritative decision status from the server endpoint instead of trusting client broadcasts.
 */
export async function emitGuardianBroadcast(
  token: string,
  status: GuardianApprovalRequest['status'],
  explicitClient?: SupabaseClient | null,
  options?: { privateChannel?: boolean; respondedAt?: string },
): Promise<void> {
  const client = explicitClient ?? getServerSupabaseClient();
  if (!client) return;

  const usePrivate = options?.privateChannel ?? process.env.SUPABASE_REALTIME_PRIVATE !== 'false';
  const { topic, options: channelOptions } = createGuardianChannelConfig(token, usePrivate);
  const channel = client.channel(topic, channelOptions);
  const respondedAt = options?.respondedAt ?? new Date().toISOString();
  const proof = createGuardianEventProof(token, status, respondedAt);

  try {
    await new Promise<void>((resolve) => {
      const timeout = setTimeout(() => resolve(), 2500);
      channel.subscribe(async (subStatus) => {
        if (subStatus === 'SUBSCRIBED') {
          try {
            await channel.send({
              type: 'broadcast',
              event: GUARDIAN_BROADCAST_EVENT,
              payload: {
                status,
                respondedAt,
                refetchRequired: true,
                proof,
              },
            });
          } catch {
            // The stored decision remains available to the authenticated status poll.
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
        .gt('expires_at', 'now')
        .select('*')
        .maybeSingle<GuardianRequestRow>();

      if (updateErr) throw new Error(`Failed to update guardian decision: ${updateErr.message}`);
      if (!updated) {
        const latest = await this.getByToken(token);
        if (!latest) throw new GuardianNotFoundError(token);
        if (latest.status === 'PENDING' && new Date(latest.expiresAt) <= new Date()) {
          throw new GuardianExpiredError();
        }
        throw new GuardianAlreadyRespondedError();
      }

      await emitGuardianBroadcast(token, decision, client, { respondedAt });
      return mapGuardianRow(updated);
    },
  };
}
