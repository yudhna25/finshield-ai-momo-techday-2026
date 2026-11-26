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
      // Production Supabase mode: single atomic Postgres transaction (policy update + audit_logs insert)
      if (deps.supabaseClient) {
        const updated = await decidePolicyAtomicOnSupabase(deps.supabaseClient, {
          policyId,
          action,
          analystName,
          sessionId: deps.sessionId,
          overrideEffect,
          overrideMinAmountVnd,
        });

        return {
          status: 200,
          body: {
            policy: updated,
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
              ? { effect: updated.effect, expiresAt: updated.expiresAt ?? null }
              : {}),
          },
        });
      } catch (auditErr) {
        // Atomic rollback: restore exact pre-transaction snapshot so policy never activates without audit
        await deps.repos.policies.saveDraft(beforeSnapshot);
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
