import type { PolicyRuleAST, ScamTypology } from '@/shared/types';

export interface PolicyEvalContext {
  text?: string;
  normalizedDomains: string[];
  hasApkDownload?: boolean;
  recipientAccountHash?: string;
  bankSuffix?: string;
  amountVnd?: number;
  isOnSuspiciousCall?: boolean;
  imageSha256?: string;
  typology?: ScamTypology;
}

function globToRegex(pattern: string, anchored: boolean): RegExp {
  const escaped = pattern
    .trim()
    .toLowerCase()
    .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
    .replace(/\*/g, '.*');
  return new RegExp(anchored ? `^${escaped}$` : escaped);
}

function matchDomainPattern(pattern: string, domain: string): boolean {
  const pat = pattern.trim().toLowerCase();
  const dom = domain.trim().toLowerCase();
  if (!pat || !dom) return false;
  if (pat.includes('*')) {
    return globToRegex(pat, true).test(dom);
  }
  return dom.includes(pat);
}

function matchKeywordPattern(pattern: string, textLower: string): boolean {
  const pat = pattern.trim().toLowerCase();
  if (!pat || !textLower) return false;
  if (pat.includes('*')) {
    return globToRegex(pat, false).test(textLower);
  }
  return textLower.includes(pat);
}

function matchSuffixPattern(pattern: string, value: string): boolean {
  const pat = pattern.trim().toLowerCase();
  const val = value.trim().toLowerCase();
  if (!pat || !val) return false;
  if (pat.includes('*')) {
    return globToRegex(pat, true).test(val);
  }
  return val.includes(pat);
}

/**
 * Evaluates active, non-expired PolicyRuleAST rules deterministically.
 * Uses AND across populated condition fields and OR within each array.
 */
export function evaluatePolicies(
  ctx: PolicyEvalContext,
  rules: PolicyRuleAST[],
  now: Date = new Date(),
): PolicyRuleAST[] {
  const textLower = (ctx.text ?? '').toLowerCase();
  const matched: PolicyRuleAST[] = [];

  for (const rule of rules) {
    if (rule.status !== 'ACTIVE') continue;
    if (rule.expiresAt != null && !(Date.parse(rule.expiresAt) > now.getTime())) continue;

    const c = rule.conditions;

    if (c.typologies?.length && (!ctx.typology || !c.typologies.includes(ctx.typology))) {
      continue;
    }
    if (c.minAmountVnd !== undefined && (ctx.amountVnd ?? 0) < c.minAmountVnd) {
      continue;
    }
    if (c.requireOnCall && !ctx.isOnSuspiciousCall) {
      continue;
    }
    if (c.accountHashes?.length) {
      const target = ctx.recipientAccountHash?.toLowerCase();
      if (!target || !c.accountHashes.some((h) => h.toLowerCase() === target)) continue;
    }
    if (c.imageHashes?.length) {
      const target = ctx.imageSha256?.toLowerCase();
      if (!target || !c.imageHashes.some((h) => h.toLowerCase() === target)) continue;
    }
    if (c.bankSuffixPatterns?.length) {
      if (!ctx.bankSuffix || !c.bankSuffixPatterns.some((pat) => matchSuffixPattern(pat, ctx.bankSuffix!))) {
        continue;
      }
    }
    if (c.domainPatterns?.length) {
      // The baseline includes ".apk" for APK downloads as well as host fragments.
      const hit = c.domainPatterns.some((pat) =>
        (pat.trim().toLowerCase() === '.apk' && ctx.hasApkDownload) ||
        ctx.normalizedDomains.some((dom) => matchDomainPattern(pat, dom)),
      );
      if (!hit) continue;
    }
    if (c.keywords?.length) {
      const hit = c.keywords.some((kw) => matchKeywordPattern(kw, textLower));
      if (!hit) continue;
    }

    matched.push(rule);
  }

  return matched;
}
