import type { SupabaseClient } from '@supabase/supabase-js';
import { ProtectedPolicyError, type FinShieldRepos } from '@/shared/db-interfaces';
import { PolicyDecisionSchema, PolicyRuleASTSchema } from '@/shared/schemas';
import type { PolicyRuleAST } from '@/shared/types';
import {
  AuditTransactionError,
  decidePolicyAtomicOnSupabase,
  PolicyNotFoundError,
  PolicyStateConflictError,
} from './policies-repo';

export interface PolicyDecisionOutcome {
  status: number;
  body: {
    policy?: PolicyRuleAST;
    containedAlertIds?: string[];
    error?: string;
    message?: string;
  };
}

// Per-policy in-process mutex to serialize concurrent approve/revoke calls on the same policyId
const policyLocks = new Map<string, Promise<void>>();

async function withPolicyLock<T>(policyId: string, fn: () => Promise<T>): Promise<T> {
  const previous = policyLocks.get(policyId) ?? Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });
  const chained = previous.then(() => current);
  policyLocks.set(policyId, chained);

  await previous;
  try {
    return await fn();
  } finally {
    release();
    if (policyLocks.get(policyId) === chained) {
      policyLocks.delete(policyId);
    }
  }
}

function clonePolicySnapshot(rule: PolicyRuleAST): PolicyRuleAST {
  return {
    ...rule,
    conditions: { ...rule.conditions },
    ...(rule.estimatedImpact ? { estimatedImpact: { ...rule.estimatedImpact } } : {}),
  };
}

export async function handlePolicyDecision(
  rawInput: unknown,
  deps: {
    repos: FinShieldRepos;
    supabaseClient?: SupabaseClient | null;
    sessionId?: string;
    sessionMode?: 'DEMO' | 'VERIFIED';
  },
): Promise<PolicyDecisionOutcome> {
  const parsed = PolicyDecisionSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      status: 400,
      body: {
        error: 'VALIDATION_ERROR',
        message: parsed.error.issues.map((i) => i.message).join('; '),
      },
    };
  }

  const { policyId, action, analystName, overrideEffect, overrideMinAmountVnd } = parsed.data;

  return withPolicyLock(policyId, async () => {
    const existing = await deps.repos.policies.getById(policyId);
    if (!existing) {
      return {
        status: 404,
        body: {
          error: 'POLICY_NOT_FOUND',
          message: `Không tìm thấy chính sách ${policyId}.`,
        },
      };
    }

    if (existing.isProtected) {
      return {
        status: 403,
        body: {
          error: 'PROTECTED_POLICY',
          message:
            'Luật nền bảo vệ hệ thống (is_protected = true) không thể bị sửa đổi hoặc thu hồi.',
        },
      };
    }

    // Separate DEMO vs VERIFIED scope: DEMO sessions cannot revoke rules approved by non-Demo (Verified) analysts
    if (
      deps.sessionMode === 'DEMO' &&
      action === 'REVOKE' &&
      Boolean(existing.approvedByHuman) &&
      !existing.approvedByHuman!.startsWith('Demo ')
    ) {
      return {
        status: 403,
        body: {
          error: 'DEMO_SCOPE_RESTRICTED',
          message:
            'Phiên DEMO không được phép thu hồi luật đã được Chuyên viên xác thực (Verified) ký duyệt.',
        },
      };
    }

    // Conditional state transition validation before mutation
    if (action === 'APPROVE') {
      if (existing.status !== 'DRAFT_BY_AI' && existing.status !== 'EXPIRED') {
        return {
          status: 409,
          body: {
            error: 'POLICY_STATE_CONFLICT',
            message: `Chính sách ${existing.code} đang ở trạng thái ${existing.status}, không thể phê duyệt lại.`,
          },
        };
      }

      // Validate resulting AST with analyst overrides via PolicyRuleASTSchema
      const candidateAst: PolicyRuleAST = {
        ...existing,
        effect: overrideEffect ?? existing.effect,
        conditions: {
          ...existing.conditions,
          ...(overrideMinAmountVnd !== undefined
            ? { minAmountVnd: Math.round(overrideMinAmountVnd) }
            : {}),
        },
        status: 'ACTIVE',
        approvedByHuman: analystName,
      };
      const astCheck = PolicyRuleASTSchema.safeParse(candidateAst);
      if (!astCheck.success) {
        return {
          status: 400,
          body: {
            error: 'INVALID_POLICY_AST',
            message: astCheck.error.issues.map((i) => i.message).join('; '),
          },
        };
      }
    } else if (existing.status !== 'ACTIVE') {
      return {
        status: 409,
        body: {
          error: 'POLICY_STATE_CONFLICT',
          message: `Chính sách ${existing.code} đang ở trạng thái ${existing.status}, chỉ có thể thu hồi luật ACTIVE.`,
        },
      };
    }

    try {
      // Production Supabase mode: single atomic Postgres transaction (policy + containment + audit_logs)
      if (deps.supabaseClient) {
        const { policy: updated, containedAlertIds } = await decidePolicyAtomicOnSupabase(
          deps.supabaseClient,
          {
            policyId,
            action,
            analystName,
            sessionId: deps.sessionId,
            overrideEffect,
            overrideMinAmountVnd,
          },
        );

        return {
          status: 200,
          body: {
            policy: updated,
            containedAlertIds,
            message:
              action === 'APPROVE'
                ? `Đã phê duyệt & phát trực tuyến luật ${updated.code} (hiệu lực 6 giờ).`
                : `Đã thu hồi luật ${updated.code}.`,
          },
        };
      }

      // In-Memory transactional unit-of-work with guaranteed snapshot rollback on audit failure
      const beforeSnapshot = clonePolicySnapshot(existing);
      const updated =
        action === 'REVOKE'
          ? await deps.repos.policies.revokePolicy(policyId, analystName)
          : await deps.repos.policies.approvePolicy(policyId, analystName, {
              effect: overrideEffect,
              minAmountVnd: overrideMinAmountVnd,
            });

      // P2 #6: Persist CONTAINED strictly on alerts linked to this policy's investigation records
      const priorAlertStatuses: Array<{ alertId: string; status: 'NEW' | 'INVESTIGATING' | 'CONTAINED' }> = [];
      const containedAlertIds: string[] = [];

      if (action === 'APPROVE') {
        const recentInvs = await deps.repos.investigations.listRecent(100);
        const linkedAlertIds = Array.from(
          new Set(
            recentInvs
              .filter((inv) => inv.draftPolicy.id === updated.id)
              .map((inv) => inv.alertId),
          ),
        );

        for (const alertId of linkedAlertIds) {
          const alertRow = await deps.repos.alerts.getById(alertId);
          if (alertRow) {
            priorAlertStatuses.push({ alertId: alertRow.id, status: alertRow.status });
            await deps.repos.alerts.updateStatus(alertRow.id, 'CONTAINED');
            containedAlertIds.push(alertRow.id);
          }
        }
      }

      try {
        await deps.repos.audit.append({
          actor: 'HUMAN_ANALYST',
          action: action === 'REVOKE' ? 'REVOKE_POLICY' : 'APPROVE_POLICY',
          targetId: updated.id,
          metadata: {
            code: updated.code,
            analystName,
            ...(deps.sessionId ? { sessionId: deps.sessionId } : {}),
            ...(action === 'APPROVE'
              ? {
                  effect: updated.effect,
                  expiresAt: updated.expiresAt ?? null,
                  containedAlertIds,
                }
              : {}),
          },
        });
      } catch (auditErr) {
        // Atomic rollback: restore exact pre-transaction policy & linked alert statuses
        await deps.repos.policies.saveDraft(beforeSnapshot);
        for (const prior of priorAlertStatuses) {
          await deps.repos.alerts.updateStatus(prior.alertId, prior.status);
        }
        const detail = auditErr instanceof Error ? auditErr.message : 'audit_logs write error';
        return {
          status: 500,
          body: {
            error: 'AUDIT_TRANSACTION_FAILED',
            message: `Ghi nhật ký kiểm toán thất bại (${detail}); đã hoàn tác trạng thái luật ${beforeSnapshot.code}.`,
          },
        };
      }

      return {
        status: 200,
        body: {
          policy: updated,
          containedAlertIds,
          message:
            action === 'APPROVE'
              ? `Đã phê duyệt & phát trực tuyến luật ${updated.code} (hiệu lực 6 giờ).`
              : `Đã thu hồi luật ${updated.code}.`,
        },
      };
    } catch (err) {
      if (err instanceof ProtectedPolicyError) {
        return {
          status: 403,
          body: {
            error: 'PROTECTED_POLICY',
            message:
              'Luật nền bảo vệ hệ thống (is_protected = true) không thể bị sửa đổi hoặc thu hồi.',
          },
        };
      }
      if (err instanceof PolicyNotFoundError) {
        return {
          status: 404,
          body: {
            error: 'POLICY_NOT_FOUND',
            message: err.message,
          },
        };
      }
      if (err instanceof PolicyStateConflictError) {
        return {
          status: 409,
          body: {
            error: 'POLICY_STATE_CONFLICT',
            message: err.message,
          },
        };
      }
      if (err instanceof AuditTransactionError) {
        return {
          status: 500,
          body: {
            error: 'AUDIT_TRANSACTION_FAILED',
            message: err.message,
          },
        };
      }
      throw err;
    }
  });
}
