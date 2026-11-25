import { ProtectedPolicyError, type FinShieldRepos } from '@/shared/db-interfaces';
import { PolicyDecisionSchema } from '@/shared/schemas';
import type { PolicyRuleAST } from '@/shared/types';

export interface PolicyDecisionOutcome {
  status: number;
  body: {
    policy?: PolicyRuleAST;
    error?: string;
    message?: string;
  };
}

export async function handlePolicyDecision(
  rawInput: unknown,
  deps: { repos: FinShieldRepos },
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

  try {
    if (action === 'REVOKE') {
      const revoked = await deps.repos.policies.revokePolicy(policyId, analystName);
      await deps.repos.audit.append({
        actor: 'HUMAN_ANALYST',
        action: 'REVOKE_POLICY',
        targetId: revoked.id,
        metadata: {
          code: revoked.code,
          analystName,
        },
      });
      return {
        status: 200,
        body: {
          policy: revoked,
          message: `Đã thu hồi luật ${revoked.code}.`,
        },
      };
    }

    if (existing.isProtected) {
      return {
        status: 403,
        body: {
          error: 'PROTECTED_POLICY',
          message: 'Luật nền bảo vệ hệ thống (is_protected = true) không thể bị sửa đổi hoặc thu hồi.',
        },
      };
    }

    if (existing.status === 'REVOKED') {
      return {
        status: 409,
        body: {
          error: 'INVALID_POLICY_STATE',
          message: `Chính sách ${existing.code} đã bị thu hồi và không thể kích hoạt lại.`,
        },
      };
    }

    const approved = await deps.repos.policies.approvePolicy(policyId, analystName, {
      effect: overrideEffect,
      minAmountVnd: overrideMinAmountVnd,
    });

    await deps.repos.audit.append({
      actor: 'HUMAN_ANALYST',
      action: 'APPROVE_POLICY',
      targetId: approved.id,
      metadata: {
        code: approved.code,
        analystName,
        effect: approved.effect,
        expiresAt: approved.expiresAt ?? null,
      },
    });

    return {
      status: 200,
      body: {
        policy: approved,
        message: `Đã phê duyệt & phát trực tuyến luật ${approved.code} (hiệu lực 6 giờ).`,
      },
    };
  } catch (err) {
    if (err instanceof ProtectedPolicyError) {
      return {
        status: 403,
        body: {
          error: 'PROTECTED_POLICY',
          message: 'Luật nền bảo vệ hệ thống (is_protected = true) không thể bị thu hồi.',
        },
      };
    }
    throw err;
  }
}
