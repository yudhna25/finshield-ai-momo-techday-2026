import type { SupabaseClient } from '@supabase/supabase-js';
import { DEMO_POLICY_TTL_HOURS } from '@/shared/constants';
import { ProtectedPolicyError, type PoliciesRepo } from '@/shared/db-interfaces';
import type { PolicyEffect, PolicyRuleAST, PolicyRuleConditions } from '@/shared/types';

export interface PolicyRuleRow {
  id: string;
  code: string;
  name: string;
  description: string;
  effect: PolicyEffect;
  conditions_json: PolicyRuleConditions;
  status: PolicyRuleAST['status'];
  is_protected: boolean;
  expires_at: string | null;
  created_by_agent: boolean;
  approved_by_human: string | null;
  estimated_impact_json: { caughtScams: number; falsePositives: number } | null;
  created_at: string;
}

export function mapPolicyRow(row: PolicyRuleRow): PolicyRuleAST {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    description: row.description,
    effect: row.effect,
    conditions: row.conditions_json ?? {},
    status: row.status,
    isProtected: Boolean(row.is_protected),
    expiresAt: row.expires_at,
    createdByAgent: Boolean(row.created_by_agent),
    approvedByHuman: row.approved_by_human ?? undefined,
    estimatedImpact: row.estimated_impact_json ?? undefined,
    createdAt: row.created_at,
  };
}

export function createPoliciesRepo(client: SupabaseClient): PoliciesRepo {
  return {
    async listActivePolicies(now = new Date()): Promise<PolicyRuleAST[]> {
      const { data, error } = await client
        .from('policy_rules')
        .select('*')
        .eq('status', 'ACTIVE')
        .order('created_at', { ascending: false });

      if (error) throw new Error(`Failed to list active policies: ${error.message}`);
      const rows = (data as PolicyRuleRow[] | null) ?? [];
      return rows
        .filter((r) => !r.expires_at || new Date(r.expires_at) > now)
        .map(mapPolicyRow);
    },

    async listAllPolicies(): Promise<PolicyRuleAST[]> {
      const { data, error } = await client
        .from('policy_rules')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw new Error(`Failed to list all policies: ${error.message}`);
      return ((data as PolicyRuleRow[] | null) ?? []).map(mapPolicyRow);
    },

    async getById(id: string): Promise<PolicyRuleAST | null> {
      const { data, error } = await client
        .from('policy_rules')
        .select('*')
        .eq('id', id)
        .maybeSingle<PolicyRuleRow>();

      if (error) throw new Error(`Failed to fetch policy: ${error.message}`);
      return data ? mapPolicyRow(data) : null;
    },

    async saveDraft(rule: PolicyRuleAST): Promise<PolicyRuleAST> {
      const { data: existingByCode, error: lookupErr } = await client
        .from('policy_rules')
        .select('*')
        .eq('code', rule.code)
        .maybeSingle<PolicyRuleRow>();

      if (lookupErr) throw new Error(`Failed to lookup policy by code: ${lookupErr.message}`);

      if (existingByCode) {
        if (existingByCode.is_protected) {
          throw new ProtectedPolicyError(existingByCode.id);
        }
        const { data: updated, error: updateErr } = await client
          .from('policy_rules')
          .update({
            name: rule.name,
            description: rule.description,
            effect: rule.effect,
            conditions_json: rule.conditions,
            status: rule.status,
            expires_at: rule.expiresAt ?? null,
            approved_by_human: rule.approvedByHuman ?? null,
            estimated_impact_json: rule.estimatedImpact ?? null,
          })
          .eq('id', existingByCode.id)
          .select('*')
          .single<PolicyRuleRow>();

        if (updateErr || !updated) {
          throw new Error(`Failed to update policy draft: ${updateErr?.message ?? 'unknown error'}`);
        }
        return mapPolicyRow(updated);
      }

      const payload = {
        id: rule.id,
        code: rule.code,
        name: rule.name,
        description: rule.description,
        effect: rule.effect,
        conditions_json: rule.conditions,
        status: rule.status,
        is_protected: Boolean(rule.isProtected),
        expires_at: rule.expiresAt ?? null,
        created_by_agent: rule.createdByAgent,
        approved_by_human: rule.approvedByHuman ?? null,
        estimated_impact_json: rule.estimatedImpact ?? null,
        created_at: rule.createdAt,
      };

      const { data, error } = await client
        .from('policy_rules')
        .insert(payload)
        .select('*')
        .single<PolicyRuleRow>();

      if (error || !data) {
        throw new Error(`Failed to save policy draft: ${error?.message ?? 'unknown error'}`);
      }
      return mapPolicyRow(data);
    },

    async approvePolicy(
      id: string,
      analystName: string,
      overrides?: { effect?: PolicyEffect; minAmountVnd?: number },
    ): Promise<PolicyRuleAST> {
      const { data: existing, error: lookupErr } = await client
        .from('policy_rules')
        .select('*')
        .eq('id', id)
        .maybeSingle<PolicyRuleRow>();

      if (lookupErr) throw new Error(`Failed to load policy: ${lookupErr.message}`);
      if (!existing) throw new Error(`Policy ${id} not found`);
      if (existing.is_protected) {
        throw new ProtectedPolicyError(id);
      }

      const nextConditions: PolicyRuleConditions = {
        ...(existing.conditions_json ?? {}),
        ...(overrides?.minAmountVnd !== undefined
          ? { minAmountVnd: Math.round(overrides.minAmountVnd) }
          : {}),
      };

      const expiresAt = new Date(Date.now() + DEMO_POLICY_TTL_HOURS * 3_600_000).toISOString();

      const { data: updated, error: updateErr } = await client
        .from('policy_rules')
        .update({
          status: 'ACTIVE',
          approved_by_human: analystName,
          effect: overrides?.effect ?? existing.effect,
          conditions_json: nextConditions,
          expires_at: expiresAt,
        })
        .eq('id', id)
        .select('*')
        .single<PolicyRuleRow>();

      if (updateErr || !updated) {
        throw new Error(`Failed to approve policy: ${updateErr?.message ?? 'unknown error'}`);
      }
      return mapPolicyRow(updated);
    },

    async revokePolicy(id: string, analystName: string): Promise<PolicyRuleAST> {
      const { data: existing, error: lookupErr } = await client
        .from('policy_rules')
        .select('*')
        .eq('id', id)
        .maybeSingle<PolicyRuleRow>();

      if (lookupErr) throw new Error(`Failed to load policy: ${lookupErr.message}`);
      if (!existing) throw new Error(`Policy ${id} not found`);
      if (existing.is_protected) {
        throw new ProtectedPolicyError(id);
      }

      const { data: updated, error: updateErr } = await client
        .from('policy_rules')
        .update({
          status: 'REVOKED',
          approved_by_human: analystName,
        })
        .eq('id', id)
        .select('*')
        .single<PolicyRuleRow>();

      if (updateErr || !updated) {
        throw new Error(`Failed to revoke policy: ${updateErr?.message ?? 'unknown error'}`);
      }
      return mapPolicyRow(updated);
    },

    async expireStalePolicies(now = new Date()): Promise<number> {
      const { data, error } = await client
        .from('policy_rules')
        .update({ status: 'EXPIRED' })
        .eq('status', 'ACTIVE')
        .eq('is_protected', false)
        .not('expires_at', 'is', null)
        .lte('expires_at', now.toISOString())
        .select('id');

      if (error) throw new Error(`Failed to expire stale policies: ${error.message}`);
      return Array.isArray(data) ? data.length : 0;
    },
  };
}
