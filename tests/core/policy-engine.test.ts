import { describe, it, expect } from 'vitest';
import { evaluatePolicies } from '@/lib/policy/evaluator';
import { validatePolicyRule } from '@/lib/policy/validator';
import type { PolicyRuleAST } from '@/shared/types';

const activeRule: PolicyRuleAST = {
  id: 'p1',
  code: 'RULE-VNEID-MULE',
  name: 'Chặn chiến dịch VNeID APK',
  description: 'Chặn domain giả VNeID hoặc từ khóa gói 4 triệu',
  effect: 'BLOCK',
  conditions: { keywords: ['gói hội viên 4 triệu', 'vneid.apk'], minAmountVnd: 1_000_000 },
  status: 'ACTIVE',
  isProtected: false,
  expiresAt: new Date(Date.now() + 6 * 3_600_000).toISOString(),
  createdByAgent: true,
  createdAt: new Date().toISOString(),
};

describe('Deterministic Policy Engine (Review Focus #5)', () => {
  it('returns validation errors for malformed keyword data', () => {
    expect(validatePolicyRule({ ...activeRule, conditions: { keywords: [123] } })).toMatchObject({
      valid: false,
      errors: [expect.stringContaining('conditions.keywords.0')],
    });
  });

  it('ignores policies with invalid expiry timestamps', () => {
    const rule = { ...activeRule, conditions: { keywords: ['vneid.apk'] }, expiresAt: 'invalid' };
    expect(evaluatePolicies({ text: 'vneid.apk', normalizedDomains: [] }, [rule])).toEqual([]);
  });

  it('matches AND across fields and OR within arrays using case-insensitive substring', () => {
    const hit = evaluatePolicies(
      { text: 'Hủy GÓI HỘI VIÊN 4 TRIỆU ngay', normalizedDomains: [], amountVnd: 4_000_000 },
      [activeRule],
    );
    expect(hit.map((r) => r.code)).toEqual(['RULE-VNEID-MULE']);

    const missAmount = evaluatePolicies(
      { text: 'Hủy gói hội viên 4 triệu', normalizedDomains: [], amountVnd: 200_000 },
      [activeRule],
    );
    expect(missAmount).toHaveLength(0);
  });

  it('supports case-insensitive glob matching for domainPatterns and keywords', () => {
    const globRule: PolicyRuleAST = {
      ...activeRule,
      id: 'p-glob',
      code: 'RULE-GLOB-TEST',
      conditions: {
        domainPatterns: ['*.vneid-fake.xyz'],
        keywords: ['cài*vneid'],
      },
    };
    const hit = evaluatePolicies(
      { text: 'Yêu cầu CÀI ngay VNeID bản mới', normalizedDomains: ['APP.VNEID-FAKE.XYZ'] },
      [globRule],
    );
    expect(hit.map((r) => r.id)).toEqual(['p-glob']);

    const missDomain = evaluatePolicies(
      { text: 'Yêu cầu cài ngay VNeID', normalizedDomains: ['vneid.gov.vn'] },
      [globRule],
    );
    expect(missDomain).toHaveLength(0);
  });

  it('ignores REVOKED, DRAFT_BY_AI, EXPIRED status, and expired (> 6h) rules', () => {
    const expiredByTime: PolicyRuleAST = {
      ...activeRule,
      id: 'p-exp-time',
      expiresAt: new Date(Date.now() - 1000).toISOString(),
    };
    const revoked: PolicyRuleAST = { ...activeRule, id: 'p-revoked', status: 'REVOKED' };
    const draft: PolicyRuleAST = { ...activeRule, id: 'p-draft', status: 'DRAFT_BY_AI' };
    const expiredStatus: PolicyRuleAST = { ...activeRule, id: 'p-exp-status', status: 'EXPIRED' };

    const hit = evaluatePolicies(
      { text: 'gói hội viên 4 triệu', normalizedDomains: [], amountVnd: 5_000_000 },
      [expiredByTime, revoked, draft, expiredStatus],
    );
    expect(hit).toHaveLength(0);
  });

  it('rejects overly broad keyword rules (< 4 chars after trim) and accepts valid rules', () => {
    expect(validatePolicyRule(activeRule).valid).toBe(true);

    const shortKw = { ...activeRule, conditions: { keywords: ['ok'] } };
    const shortRes = validatePolicyRule(shortKw);
    expect(shortRes.valid).toBe(false);
    expect(shortRes.errors.length).toBeGreaterThan(0);

    const paddedShortKw = { ...activeRule, conditions: { keywords: ['  abc  '] } };
    expect(validatePolicyRule(paddedShortKw).valid).toBe(false);
  });
});
