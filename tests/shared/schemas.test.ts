import { describe, it, expect } from 'vitest';
import {
  AnalyzeRequestSchema,
  PolicyRuleASTSchema,
  BatchAlertsSchema,
  GuardianCreateSchema,
  GuardianRespondSchema,
  ReportEscalateSchema,
  PolicyDecisionSchema,
} from '@/shared/schemas';
import { MAX_BASE64_CHARS, MAX_BATCH_CSV_ROWS } from '@/shared/constants';

describe('Shared Zod Schemas', () => {
  it('accepts valid consumer transfer scan request', () => {
    const res = AnalyzeRequestSchema.safeParse({
      channel: 'UNIVERSAL',
      text: 'Shipper báo hủy gói hội viên 4 triệu/tháng',
      amountVnd: 4_000_000,
      isOnSuspiciousCall: true,
    });
    expect(res.success).toBe(true);
  });

  it('rejects oversized imageBase64 exceeding MAX_BASE64_CHARS (Review Focus #1)', () => {
    const res = AnalyzeRequestSchema.safeParse({
      channel: 'RECEIPT_CHECK',
      imageBase64: 'data:image/jpeg;base64,' + 'A'.repeat(MAX_BASE64_CHARS + 10),
    });
    expect(res.success).toBe(false);
  });

  it('rejects malformed imageBase64 without valid image data URI header (Review Focus #1)', () => {
    const res = AnalyzeRequestSchema.safeParse({
      channel: 'RECEIPT_CHECK',
      imageBase64: 'not-a-valid-image-data-uri',
    });
    expect(res.success).toBe(false);
  });

  it('rejects padding-only base64 image payload (Review Fix #7)', () => {
    const res = AnalyzeRequestSchema.safeParse({
      channel: 'RECEIPT_CHECK',
      imageBase64: 'data:image/jpeg;base64,====',
    });
    expect(res.success).toBe(false);
  });

  it('accepts Supabase Postgres TIMESTAMPTZ +00:00 offsets on PolicyRuleAST (Review Fix #2)', () => {
    const res = PolicyRuleASTSchema.safeParse({
      id: 'rule-pg-ts',
      code: 'RULE-PG-TS',
      name: 'Postgres Offset Timestamp Rule',
      description: 'Validates TIMESTAMPTZ returned by PostgREST',
      effect: 'BLOCK',
      conditions: { domainPatterns: ['scam-demo.example'] },
      status: 'ACTIVE',
      isProtected: false,
      expiresAt: '2026-11-26T04:00:00+00:00',
      createdByAgent: true,
      createdAt: '2026-11-25T22:00:00+00:00',
    });
    expect(res.success).toBe(true);
  });

  it('rejects catch-all wildcard "*", regex "|", and LEGITIMATE typology in PolicyRuleAST (Review Fix #4)', () => {
    const base = {
      id: 'rule-wild',
      code: 'RULE-WILD',
      name: 'Wildcard Rule',
      description: 'Should fail',
      effect: 'BLOCK' as const,
      status: 'DRAFT_BY_AI' as const,
      createdByAgent: true,
      createdAt: '2026-11-25T22:00:00Z',
    };
    expect(PolicyRuleASTSchema.safeParse({ ...base, conditions: { keywords: ['*'] } }).success).toBe(false);
    expect(PolicyRuleASTSchema.safeParse({ ...base, conditions: { domainPatterns: ['a|b'] } }).success).toBe(false);
    expect(PolicyRuleASTSchema.safeParse({ ...base, conditions: { typologies: ['LEGITIMATE'] } }).success).toBe(false);
  });

  it('rejects empty AnalyzeRequest with neither text, url, qrPayload, nor imageBase64', () => {
    const res = AnalyzeRequestSchema.safeParse({ channel: 'UNIVERSAL' });
    expect(res.success).toBe(false);
  });

  it('rejects PolicyRuleAST with zero conditions to prevent catch-all Alarm Fatigue (Review Focus #2)', () => {
    const res = PolicyRuleASTSchema.safeParse({
      id: 'rule-empty',
      code: 'RULE-EMPTY',
      name: 'Empty Rule',
      description: 'Should fail',
      effect: 'BLOCK',
      conditions: {},
      status: 'DRAFT_BY_AI',
      createdByAgent: true,
      createdAt: new Date().toISOString(),
    });
    expect(res.success).toBe(false);
  });

  it('rejects PolicyRuleAST with only minAmountVnd and no identifying condition (Review Focus #2)', () => {
    const res = PolicyRuleASTSchema.safeParse({
      id: 'rule-amount-only',
      code: 'RULE-AMOUNT-ONLY',
      name: 'Amount only',
      description: 'Would match all transfers',
      effect: 'BLOCK',
      conditions: { minAmountVnd: 1_000_000 },
      status: 'DRAFT_BY_AI',
      createdByAgent: true,
      createdAt: new Date().toISOString(),
    });
    expect(res.success).toBe(false);
  });

  it('rejects PolicyRuleAST containing regex metacharacters like (a+)+ in domainPatterns (Review Focus #2)', () => {
    const res = PolicyRuleASTSchema.safeParse({
      id: 'rule-redos',
      code: 'RULE-REDOS',
      name: 'Unsafe regex',
      description: 'Should fail',
      effect: 'BLOCK',
      conditions: { domainPatterns: ['(a+)+$'] },
      status: 'DRAFT_BY_AI',
      createdByAgent: true,
      createdAt: new Date().toISOString(),
    });
    expect(res.success).toBe(false);
  });

  it('rejects BatchAlertsSchema with more than MAX_BATCH_CSV_ROWS rows', () => {
    const rows = Array.from({ length: MAX_BATCH_CSV_ROWS + 1 }, (_, i) => ({ text: `row ${i}` }));
    expect(BatchAlertsSchema.safeParse({ rows }).success).toBe(false);
  });

  it('validates GuardianCreate, GuardianRespond, ReportEscalate, and PolicyDecision schemas', () => {
    expect(
      GuardianCreateSchema.safeParse({
        alertId: 'al-1',
        senderAlias: 'Mẹ Lan',
        guardianName: 'Anh Minh',
        amountVnd: 15_000_000,
        riskSummary: 'Giả danh Công an VNeID',
      }).success,
    ).toBe(true);
    expect(GuardianRespondSchema.safeParse({ decision: 'REJECTED_STOP_TRANSFER' }).success).toBe(true);
    expect(ReportEscalateSchema.safeParse({ verdictId: 'vrd-1' }).success).toBe(true);
    expect(PolicyDecisionSchema.safeParse({ policyId: 'pol-1', action: 'APPROVE', analystName: 'Analyst #01' }).success).toBe(true);
  });
});
