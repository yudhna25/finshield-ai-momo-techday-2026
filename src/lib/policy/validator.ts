import { PolicyRuleASTSchema } from '@/shared/schemas';

const MIN_KEYWORD_LENGTH = 4;

/**
 * Validates PolicyRuleAST against the shared Zod schema and safety guards
 * (e.g. rejecting overly broad keywords under 4 characters after trimming).
 */
export function validatePolicyRule(rule: unknown): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  const parsed = PolicyRuleASTSchema.safeParse(rule);

  if (!parsed.success) {
    const errors = parsed.error.issues.map((issue) => {
      const path = issue.path.length ? `${issue.path.join('.')}: ` : '';
      return `${path}${issue.message}`;
    });
    return { valid: false, errors };
  }

  const keywords = parsed.data.conditions.keywords ?? [];
  for (const kw of keywords) {
    const trimmed = kw.trim();
    const literalLength = trimmed.replace(/\*/g, '').trim().length;
    if (trimmed.length < MIN_KEYWORD_LENGTH || literalLength < MIN_KEYWORD_LENGTH) {
      errors.push(
        `Keyword "${kw}" is too short (${trimmed.length} chars); must be at least ${MIN_KEYWORD_LENGTH} characters after trim to prevent alarm fatigue.`,
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
