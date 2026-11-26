import type { PolicyRuleAST, ScamTypology } from '@/shared/types';

export interface PolicyEvalContext {
  textCombined: string;
  domainsAndUrls: string[];
  typology?: ScamTypology;
  amountVnd?: number;
  recipientAccount?: string;
  recipientAccountHash?: string;
  bankCode?: string;
  imageSha256?: string;
  isOnSuspiciousCall?: boolean;
}

function globMatch(target: string, pattern: string): boolean {
  const normTarget = target.toLowerCase();
  const normPattern = pattern.toLowerCase().trim();
  if (!normPattern) return false;
  if (!normPattern.includes('*')) {
    return normTarget.includes(normPattern);
  }
  const escaped = normPattern
    .split('*')
    .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('.*');
  return new RegExp(escaped, 'i').test(normTarget);
}

export function extractDomainsAndUrls(url?: string, text?: string): string[] {
  const results = new Set<string>();
  const addCandidate = (raw: string) => {
    const trimmed = raw.trim().replace(/[),.;!?]+$/, '');
    if (!trimmed) return;
    results.add(trimmed.toLowerCase());
    try {
      const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
      const parsed = new URL(withProto);
      const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
      if (host) results.add(host);
    } catch {
      // Non-URL raw domain snippet already added above
    }
  };

  if (url) addCandidate(url);
  if (text) {
    const matches = text.match(/\b(?:https?:\/\/[^\s"'<>]+|(?:[a-z0-9-]+\.)+(?:vn|com|net|org|xyz|top|click|tk|ml|cc|vip|example)(?:\/[^\s"'<>]*)?)/gi);
    if (matches) {
      for (const m of matches) addCandidate(m);
    }
  }
  return Array.from(results);
}

function matchBankSuffixPattern(
  account: string,
  bankCode: string | undefined,
  pattern: string,
): boolean {
  const cleanedAcc = account.replace(/\s+/g, '').toLowerCase();
  const cleanedBank = bankCode?.trim().toLowerCase() ?? '';
  const combined = cleanedBank ? `${cleanedBank}:${cleanedAcc}` : cleanedAcc;
  const cleanedPattern = pattern.trim().toLowerCase().replace(/^\*+/, '');
  if (!cleanedPattern) return false;

  if (pattern.includes('*') && !/^\*+[^*]+$/.test(pattern.trim())) {
    return globMatch(combined, pattern) || globMatch(cleanedAcc, pattern);
  }
  return (
    cleanedAcc.endsWith(cleanedPattern) ||
    combined.endsWith(cleanedPattern)
  );
}

/**
 * Evaluates a PolicyRuleAST with exact Master Spec Section 7.1 & Lane 1 Section 3.2 semantics:
 * - AND across every populated condition field
 * - OR within each array field
 * - Substring/glob matching only (ReDoS-safe)
 * - Unexpired ACTIVE rules only
 */
export function evaluatePolicyRule(
  policy: PolicyRuleAST,
  ctx: PolicyEvalContext,
  now = new Date(),
): boolean {
  if (policy.status !== 'ACTIVE') return false;
  if (policy.expiresAt && new Date(policy.expiresAt) <= now) return false;

  const c = policy.conditions;
  const hasIdentifyingMatcher = Boolean(
    c.typologies?.length ||
      c.domainPatterns?.length ||
      c.accountHashes?.length ||
      c.bankSuffixPatterns?.length ||
      c.keywords?.length ||
      c.imageHashes?.length,
  );
  if (!hasIdentifyingMatcher) return false;

  // Threshold / behavioral guards (AND)
  if (c.minAmountVnd !== undefined && (ctx.amountVnd ?? 0) < c.minAmountVnd) {
    return false;
  }
  if (c.requireOnCall === true && ctx.isOnSuspiciousCall !== true) {
    return false;
  }

  // Identifying fields (AND across fields, OR within each array)
  if (c.typologies && c.typologies.length > 0) {
    if (!ctx.typology || ctx.typology === 'LEGITIMATE' || !c.typologies.includes(ctx.typology)) {
      return false;
    }
  }

  if (c.keywords && c.keywords.length > 0) {
    const matchedKeyword = c.keywords.some((kw) => globMatch(ctx.textCombined, kw));
    if (!matchedKeyword) return false;
  }

  if (c.domainPatterns && c.domainPatterns.length > 0) {
    if (ctx.domainsAndUrls.length === 0) return false;
    const matchedDomain = c.domainPatterns.some((dp) =>
      ctx.domainsAndUrls.some((d) => globMatch(d, dp)),
    );
    if (!matchedDomain) return false;
  }

  if (c.accountHashes && c.accountHashes.length > 0) {
    if (!ctx.recipientAccountHash) return false;
    const targetHash = ctx.recipientAccountHash.toLowerCase();
    const matchedHash = c.accountHashes.some((h) => h.toLowerCase() === targetHash);
    if (!matchedHash) return false;
  }

  if (c.bankSuffixPatterns && c.bankSuffixPatterns.length > 0) {
    if (!ctx.recipientAccount) return false;
    const matchedSuffix = c.bankSuffixPatterns.some((pat) =>
      matchBankSuffixPattern(ctx.recipientAccount!, ctx.bankCode, pat),
    );
    if (!matchedSuffix) return false;
  }

  if (c.imageHashes && c.imageHashes.length > 0) {
    if (!ctx.imageSha256) return false;
    const targetImg = ctx.imageSha256.toLowerCase();
    const matchedImg = c.imageHashes.some((h) => h.toLowerCase() === targetImg);
    if (!matchedImg) return false;
  }

  return true;
}

export function evaluateActivePolicies(
  policies: PolicyRuleAST[],
  ctx: PolicyEvalContext,
  now = new Date(),
): PolicyRuleAST[] {
  return policies.filter((policy) => evaluatePolicyRule(policy, ctx, now));
}
