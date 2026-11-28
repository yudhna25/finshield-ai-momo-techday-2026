import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  RECOVERY_COMPOSER_PREFILL_KEY,
  RECOVERY_STORAGE_KEY,
  buildCommunityWarningDraft,
  buildRecoveryPlan,
  formatContactSourceLine,
  formatIsoDateVi,
  getReportPoliceExtras,
  personalizeWording,
  readRecoveryChecklist,
  stripUnsourcedNumbers,
  toTelHref,
  writeRecoveryChecklist,
  type RecoveryAnswers,
} from '@/lib/assistant/recovery';

const JARGON_REGEX =
  /\b(ELA|EXIF|HMAC|PII|COERCION|URGENCY|ISOLATION|isOnSuspiciousCall|CRC|Typosquatting|BASE-[A-Z]+-\d+|L[1-5]|Vision|Ops|STK|VietQR|APK)\b/i;

describe('Task 11: buildRecoveryPlan & official-data sourcing', () => {
  it('builds a plan with no model available and fills CALL_BANK.contact from official-contacts.json when bank is known', async () => {
    const answers: RecoveryAnswers = {
      channel: { kind: 'BANK', contactId: 'vietcombank' },
      elapsed: 'UNDER_30_MIN',
      exposed: [],
    };

    const plan = buildRecoveryPlan(answers);
    const personalized = await personalizeWording(plan, answers);

    expect(personalized).toEqual(plan);
    expect(plan.length).toBeGreaterThanOrEqual(5);

    const callBank = plan.find((step) => step.id === 'CALL_BANK');
    expect(callBank).toBeDefined();
    expect(callBank?.contact).toBeDefined();
    expect(callBank?.contact?.id).toBe('vietcombank');
    expect(callBank?.contact?.phone).toBe('1900 545413');
    expect(callBank?.contact?.sourceUrl).toMatch(/^https:\/\//);
    expect(callBank?.contact?.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);

    const reportPolice = plan.find((step) => step.id === 'REPORT_POLICE');
    expect(reportPolice).toBeDefined();
    expect(reportPolice?.contact).toBeDefined();
    expect(['POLICE', 'REPORT_PORTAL']).toContain(reportPolice?.contact?.kind);
    expect(reportPolice?.contact?.sourceUrl).toMatch(/^https:\/\//);

    expect(plan.some((step) => step.id === 'KEEP_EVIDENCE')).toBe(true);
    expect(plan.some((step) => step.id === 'NO_MORE_TRANSFERS')).toBe(true);
    expect(plan.some((step) => step.id === 'BEWARE_RECOVERY_SCAM')).toBe(true);
    expect(plan.some((step) => step.id === 'WARN_COMMUNITY')).toBe(true);
  });

  it('supports lookup by bank alias, BIN, and wallet id, and omits contact when channel is unknown', () => {
    const byBin = buildRecoveryPlan({
      channel: { kind: 'BANK', contactId: '970422' },
      elapsed: 'UNDER_30_MIN',
      exposed: [],
    });
    expect(byBin[0].contact?.id).toBe('mb');
    expect(byBin[0].contact?.phone).toBe('1900 545426');

    const byAlias = buildRecoveryPlan({
      channel: { kind: 'BANK', contactId: 'vcb' },
      elapsed: 'UNDER_24_H',
      exposed: [],
    });
    expect(byAlias[0].contact?.id).toBe('vietcombank');

    const byWallet = buildRecoveryPlan({
      channel: { kind: 'WALLET', contactId: 'zalopay' },
      elapsed: 'UNDER_30_MIN',
      exposed: [],
    });
    expect(byWallet[0].id).toBe('CALL_BANK');
    expect(byWallet[0].contact?.kind).toBe('WALLET');
    expect(byWallet[0].contact?.phone).toBe('1900 545 436');
    expect(byWallet[0].contact?.sourceUrl).toMatch(/^https:\/\//);

    const unknownBank = buildRecoveryPlan({
      channel: { kind: 'BANK', contactId: 'unknown-bank' },
      elapsed: 'UNDER_30_MIN',
      exposed: [],
    });
    expect(unknownBank[0].id).toBe('CALL_BANK');
    expect(unknownBank[0].contact).toBeUndefined();
    expect(unknownBank[0].detail.replace(/[\s.-]/g, '')).not.toMatch(/\d{6,}/);
  });

  it('places CALL_BANK first for UNDER_30_MIN and UNDER_24_H, and prioritizes evidence/police when OVER_24_H', () => {
    const under30 = buildRecoveryPlan({
      channel: { kind: 'BANK', contactId: 'bidv' },
      elapsed: 'UNDER_30_MIN',
      exposed: ['STRANGE_APP', 'OTP'],
    });
    expect(under30[0].id).toBe('CALL_BANK');

    const under24 = buildRecoveryPlan({
      channel: { kind: 'BANK', contactId: 'bidv' },
      elapsed: 'UNDER_24_H',
      exposed: ['PASSWORD'],
    });
    expect(under24[0].id).toBe('CALL_BANK');

    const over24 = buildRecoveryPlan({
      channel: { kind: 'BANK', contactId: 'bidv' },
      elapsed: 'OVER_24_H',
      exposed: [],
    });
    expect(over24[0].id).not.toBe('CALL_BANK');
    const keepIdx = over24.findIndex((s) => s.id === 'KEEP_EVIDENCE');
    const policeIdx = over24.findIndex((s) => s.id === 'REPORT_POLICE');
    const callIdx = over24.findIndex((s) => s.id === 'CALL_BANK');
    expect(keepIdx).toBeGreaterThanOrEqual(0);
    expect(policeIdx).toBeGreaterThan(keepIdx);
    expect(callIdx).toBeGreaterThan(policeIdx);
  });

  it('includes SECURE_ACCOUNTS only with PASSWORD or OTP, REMOVE_APP only with STRANGE_APP, and always keeps NO_MORE_TRANSFERS and BEWARE_RECOVERY_SCAM', () => {
    const none = buildRecoveryPlan({
      channel: { kind: 'BANK' },
      elapsed: 'UNDER_30_MIN',
      exposed: [],
    });
    expect(none.some((s) => s.id === 'SECURE_ACCOUNTS')).toBe(false);
    expect(none.some((s) => s.id === 'REMOVE_APP')).toBe(false);
    expect(none.some((s) => s.id === 'NO_MORE_TRANSFERS')).toBe(true);
    expect(none.some((s) => s.id === 'BEWARE_RECOVERY_SCAM')).toBe(true);

    const idOnly = buildRecoveryPlan({
      channel: { kind: 'BANK' },
      elapsed: 'OVER_24_H',
      exposed: ['ID_PHOTO'],
    });
    expect(idOnly.some((s) => s.id === 'SECURE_ACCOUNTS')).toBe(false);
    expect(idOnly.some((s) => s.id === 'REMOVE_APP')).toBe(false);
    expect(idOnly.some((s) => s.id === 'NO_MORE_TRANSFERS')).toBe(true);
    expect(idOnly.some((s) => s.id === 'BEWARE_RECOVERY_SCAM')).toBe(true);
    expect(idOnly.map((s) => `${s.title} ${s.detail}`).join(' ').toLowerCase()).toContain('căn cước');

    const pwdOnly = buildRecoveryPlan({
      channel: { kind: 'WALLET' },
      elapsed: 'UNDER_24_H',
      exposed: ['PASSWORD'],
    });
    expect(pwdOnly.some((s) => s.id === 'SECURE_ACCOUNTS')).toBe(true);
    expect(pwdOnly.some((s) => s.id === 'REMOVE_APP')).toBe(false);

    const otpOnly = buildRecoveryPlan({
      channel: { kind: 'WALLET' },
      elapsed: 'UNDER_24_H',
      exposed: ['OTP'],
    });
    expect(otpOnly.some((s) => s.id === 'SECURE_ACCOUNTS')).toBe(true);

    const appAndDupes = buildRecoveryPlan({
      channel: { kind: 'BANK', contactId: 'acb' },
      elapsed: 'UNDER_30_MIN',
      exposed: ['STRANGE_APP', 'STRANGE_APP', 'OTP'],
    });
    expect(appAndDupes.some((s) => s.id === 'REMOVE_APP')).toBe(true);
    expect(appAndDupes.some((s) => s.id === 'SECURE_ACCOUNTS')).toBe(true);
    expect(new Set(appAndDupes.map((s) => s.id)).size).toBe(appAndDupes.length);
    const removeStep = appAndDupes.find((s) => s.id === 'REMOVE_APP');
    expect(removeStep?.detail.toLowerCase()).toContain('điện thoại khác');
  });

  it('uses plain Vietnamese without banned technical jargon across all deterministic plan steps', () => {
    const plan = buildRecoveryPlan({
      channel: { kind: 'BANK', contactId: 'vietinbank' },
      elapsed: 'UNDER_30_MIN',
      exposed: ['PASSWORD', 'OTP', 'ID_PHOTO', 'STRANGE_APP'],
    });

    for (const step of plan) {
      expect(step.title).not.toMatch(JARGON_REGEX);
      expect(step.detail).not.toMatch(JARGON_REGEX);
      expect(step.title.toLowerCase()).not.toContain('momo');
      expect(step.detail.toLowerCase()).not.toContain('momo');
    }
  });
});

describe('Task 11: stripUnsourcedNumbers & personalizeWording', () => {
  it('removes 1900 1234 56 and other unsourced >=6-digit runs while keeping allowed numbers and short codes', () => {
    expect(stripUnsourcedNumbers('Gọi ngay 1900 1234 56 để được hỗ trợ.', [])).toBe('Gọi ngay để được hỗ trợ.');
    expect(stripUnsourcedNumbers('Số giả: 1900.123.456 hoặc 0912-345-678.', ['1900 545413'])).toBe(
      'Số giả: hoặc.',
    );
    expect(stripUnsourcedNumbers('Gọi +84 912 345 678 ngay', [])).toBe('Gọi ngay');
    expect(stripUnsourcedNumbers('Gọi 1900 545413 trong 30 phút hoặc 113.', ['1900 545413'])).toBe(
      'Gọi 1900 545413 trong 30 phút hoặc 113.',
    );
    expect(stripUnsourcedNumbers('Gọi 1900545413 (tra ngày 28/11/2026).', ['1900 545413'])).toBe(
      'Gọi 1900545413 (tra ngày 28/11/2026).',
    );
  });

  it('strips invented phone numbers returned by a model while keeping sourced contact numbers intact', async () => {
    const answers: RecoveryAnswers = {
      channel: { kind: 'BANK', contactId: 'vietcombank' },
      elapsed: 'UNDER_30_MIN',
      exposed: ['OTP'],
    };
    const steps = buildRecoveryPlan(answers);

    const callModel = vi.fn().mockResolvedValue({
      steps: [
        {
          id: 'CALL_BANK',
          title: 'Gọi Vietcombank 1900 545413 hoặc số giả 1900 1234 56',
          detail: 'Hãy gọi 1900 545413, đừng gọi 0987.654.321 hay 1900-999-888.',
          contact: {
            id: 'hijacked',
            kind: 'BANK',
            name: 'Fake',
            phone: '1900 999 888',
            sourceUrl: 'https://evil.example',
            checkedAt: '2026-11-28',
          },
        },
        {
          id: 'BEWARE_RECOVERY_SCAM',
          title: 'Cảnh giác dịch vụ lấy lại tiền',
          detail: 'Không gọi số lạ 1900 1234 56 hay chuyển khoản vào 19036543210988.',
        },
      ],
    });

    const result = await personalizeWording(steps, answers, callModel);
    expect(callModel).toHaveBeenCalledOnce();

    const callBank = result.find((s) => s.id === 'CALL_BANK');
    expect(callBank?.title).toContain('1900 545413');
    expect(callBank?.title).not.toContain('1900 1234 56');
    expect(callBank?.detail).toContain('1900 545413');
    expect(callBank?.detail.replace(/[\s.-]/g, '')).not.toContain('0987654321');
    expect(callBank?.detail.replace(/[\s.-]/g, '')).not.toContain('1900999888');
    expect(callBank?.contact?.id).toBe('vietcombank');
    expect(callBank?.contact?.sourceUrl).toContain('vietcombank.com.vn');

    const beware = result.find((s) => s.id === 'BEWARE_RECOVERY_SCAM');
    expect(beware?.detail.replace(/[\s.-]/g, '')).not.toMatch(/\d{6,}/);
  });

  it('returns steps unchanged when the model throws or returns malformed output', async () => {
    const answers: RecoveryAnswers = {
      channel: { kind: 'BANK', contactId: 'techcombank' },
      elapsed: 'UNDER_30_MIN',
      exposed: [],
    };
    const steps = buildRecoveryPlan(answers);

    const throwingModel = vi.fn().mockRejectedValue(new Error('DeepSeek offline'));
    expect(await personalizeWording(steps, answers, throwingModel)).toEqual(steps);

    const malformedModel = vi.fn().mockResolvedValue({ unexpected: true });
    expect(await personalizeWording(steps, answers, malformedModel)).toEqual(steps);
  });
});

describe('Task 11: helpers, persistence, community draft & UI wiring', () => {
  it('formats Vietnamese dates, tel: links, and source attribution lines accurately', () => {
    expect(formatIsoDateVi('2026-11-28')).toBe('28/11/2026');
    expect(toTelHref('1900 545413')).toBe('tel:1900545413');
    expect(toTelHref('113')).toBe('tel:113');
    const extras = getReportPoliceExtras();
    expect(extras.length).toBeGreaterThanOrEqual(2);
    for (const contact of extras) {
      expect(formatContactSourceLine(contact)).toMatch(/^Nguồn: [^,]+, tra ngày \d{2}\/\d{2}\/\d{4}$/);
    }
  });

  it('reads and writes recovery checklist in storage safely even when storage throws', () => {
    const store = new Map<string, string>();
    const okStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
    };

    const answers: RecoveryAnswers = {
      channel: { kind: 'BANK', contactId: 'bidv' },
      elapsed: 'UNDER_24_H',
      exposed: ['OTP'],
    };
    writeRecoveryChecklist({ answers, checkedIds: ['CALL_BANK', 'KEEP_EVIDENCE'] }, okStorage);
    expect(store.has(RECOVERY_STORAGE_KEY)).toBe(true);
    expect(readRecoveryChecklist(okStorage)).toEqual({
      answers,
      checkedIds: ['CALL_BANK', 'KEEP_EVIDENCE'],
    });

    const brokenStorage = {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };
    expect(() => writeRecoveryChecklist({ answers, checkedIds: ['CALL_BANK'] }, brokenStorage)).not.toThrow();
    expect(readRecoveryChecklist(brokenStorage)).toBeNull();
  });

  it('builds a plain-language community warning draft without phone or account numbers', () => {
    const draft = buildCommunityWarningDraft({
      channel: { kind: 'WALLET', contactId: 'momo' },
      elapsed: 'UNDER_30_MIN',
      exposed: ['STRANGE_APP', 'OTP'],
    });

    expect(draft.title.length).toBeGreaterThan(10);
    expect(draft.title.length).toBeLessThanOrEqual(120);
    expect(draft.body.length).toBeGreaterThan(30);
    expect(draft.body.length).toBeLessThanOrEqual(1000);
    expect(draft.title.replace(/[\s.-]/g, '')).not.toMatch(/\d{6,}/);
    expect(draft.body.replace(/[\s.-]/g, '')).not.toMatch(/\d{6,}/);
    expect(draft.title).not.toMatch(JARGON_REGEX);
    expect(draft.body).not.toMatch(JARGON_REGEX);
    expect(draft.title.toLowerCase()).not.toContain('momo');
    expect(draft.body.toLowerCase()).not.toContain('momo');
  });

  it('wires RecoveryPlan into /tu-ve with >=16px text, >=48px targets, sourced tel: links, and sessionStorage prefill', () => {
    const componentSrc = readFileSync(join(process.cwd(), 'src/components/assistant/RecoveryPlan.tsx'), 'utf8');
    const pageSrc = readFileSync(join(process.cwd(), 'src/app/(consumer)/tu-ve/page.tsx'), 'utf8');

    expect(RECOVERY_COMPOSER_PREFILL_KEY).toBe('finshield:composer-prefill');
    expect(componentSrc).toContain('buildRecoveryPlan');
    expect(componentSrc).toContain('formatContactSourceLine');
    expect(componentSrc).toContain('toTelHref');
    expect(componentSrc).toContain('RECOVERY_COMPOSER_PREFILL_KEY');
    expect(componentSrc).toContain('/?soan-canh-bao=1');
    expect(componentSrc).toContain('Đăng cảnh báo cho cộng đồng');
    expect(componentSrc).toContain('try {');

    // Minimum 16px body text & 48px touch targets
    expect(componentSrc).not.toMatch(/\btext-(?:xs|sm)\b/);
    expect(componentSrc).not.toMatch(/\btext-\[(?:1[0-5]|[0-9])(?:\.\d+)?px\]/);
    expect(componentSrc).toContain('min-h-[48px]');

    // Single lime button rule & no banned technical jargon
    const brandFillMatches = componentSrc.match(/bg-\[var\(--fs-brand\)\]/g) ?? [];
    expect(brandFillMatches).toHaveLength(1);
    expect(componentSrc).not.toMatch(JARGON_REGEX);

    // /tu-ve replaces the placeholder with RecoveryPlan as the first card
    expect(pageSrc).toContain('RecoveryPlan');
    expect(pageSrc).not.toContain('đang được hoàn thiện tại đây');
  });
});
