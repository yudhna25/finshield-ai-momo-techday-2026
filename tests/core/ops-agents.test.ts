import { describe, it, expect, vi } from 'vitest';
import { runOpsInvestigation } from '@/lib/ai/ops-agents';
import { createInMemoryRepos } from '@/shared/in-memory-repos';
import { validatePolicyRule } from '@/lib/policy/validator';
import type { ForensicsSignal } from '@/shared/types';

const suspiciousCall: ForensicsSignal = {
  id: 'psych-active-call', layer: 'DETERMINISTIC', category: 'PSYCHOLOGY', severity: 'HIGH',
  title: 'Cuộc gọi nghi vấn', evidence: '', scoreDelta: 30,
};

describe('3-Agent Ops Investigation Pipeline (Review Focus #4)', () => {
  it('continues to the remaining agents after a model call never settles', async () => {
    const repos = createInMemoryRepos();
    const [alert] = await repos.alerts.listAlerts(1);
    const model = vi.fn().mockImplementationOnce(() => new Promise(() => {})).mockRejectedValue(new Error('offline'));
    vi.useFakeTimers();
    try {
      const pending = runOpsInvestigation(alert, { repos, deepseekCall: model });
      await vi.advanceTimersByTimeAsync(12_001);
      const res = await pending;
      expect(model).toHaveBeenCalledTimes(3);
      expect(res.traces.map(t => t.status)).toEqual(['FALLBACK', 'FALLBACK', 'FALLBACK']);
    } finally {
      vi.useRealTimers();
    }
  });
  it('isolates a failed stage and simulates the proposed domain rule without activating it', async () => {
    const repos = createInMemoryRepos();
    const [seed] = await repos.alerts.listAlerts(1);
    const domain = 'doi-qua.example';
    const alert = { ...seed, domainNormalized: domain };
    const reply = (data: unknown) => ({ data, estimatedCostVnd: 2 });
    const model = vi.fn().mockResolvedValueOnce(reply({ summaryVi: 'Đã kiểm tra giao dịch.' }))
      .mockRejectedValueOnce(new Error('unavailable'))
      .mockResolvedValueOnce(reply({ effect: 'WARN', conditions: { domainPatterns: [domain] },
        id: 'baseline', status: 'ACTIVE', approvedByHuman: 'fake', estimatedImpact: { caughtScams: 999 } }));
    const events: string[] = [];
    const result = await runOpsInvestigation(alert, { repos, deepseekCall: model }, ev =>
      events.push(ev.type === 'agent_step' ? ev.step.status : ev.type));
    expect(events).toEqual(['RUNNING', 'DONE', 'RUNNING', 'FALLBACK', 'RUNNING', 'DONE', 'result']);
    expect(result.telemetry.estimatedCostVnd).toBe(4);
    expect(result.draftPolicy.status).toBe('DRAFT_BY_AI');
    expect(result.draftPolicy.approvedByHuman).toBeUndefined();
    expect(result.draftPolicy.estimatedImpact).toEqual({ caughtScams: 1, falsePositives: 0 });
    expect(await repos.policies.getById(result.draftPolicy.id)).toBeNull();
  });

  it('keeps allowed draft conditions and counts unique historical matches across all populated fields', async () => {
    const repos = createInMemoryRepos();
    const [seed] = await repos.alerts.listAlerts(1);
    const account = 'a'.repeat(64);
    const alert = { ...seed, recipientAccountHash: account, amountVnd: 20_000_000, riskLevel: 'HIGH' as const };
    const related = { ...alert, id: 'history-account-match', amountVnd: 46_200_000 };
    const otherTypology = { ...alert, id: 'history-wrong-typology', typology: 'LEGITIMATE' as const, amountVnd: 0 };
    const otherAccount = { ...alert, id: 'history-wrong-account', recipientAccountHash: 'b'.repeat(64), amountVnd: 0 };
    vi.spyOn(repos.alerts, 'listAlerts').mockResolvedValue([alert, related, related, otherTypology, otherAccount]);
    const reply = (data: unknown) => ({ data, estimatedCostVnd: 1 });
    const model = vi.fn().mockResolvedValueOnce(reply({ summaryVi: 'Liên hệ 0912345678. ' + 'Bằng chứng '.repeat(65) }))
      .mockResolvedValueOnce(reply({ summaryVi: 'Cụm có các giao dịch liên kết.' }))
      .mockResolvedValueOnce(reply({ effect: 'BLOCK', conditions: {
        accountHashes: ['ACCOUNT', 'UNRELATED', 'ACCOUNT'], typologies: [alert.typology, 'LEGITIMATE'],
        domainPatterns: ['unrelated.example'], keywords: 'broad policy',
      } }));
    const result = await runOpsInvestigation(alert, { repos, deepseekCall: model });
    expect(result.traces.map(step => step.status)).toEqual(['DONE', 'DONE', 'DONE']);
    expect(model.mock.calls[1][0].userPrompt).toContain('66.200.000');
    expect(model.mock.calls[2][0].systemPrompt).toContain('{"effect":');
    expect(result.traces[0].summary.length).toBeLessThanOrEqual(600);
    expect(result.traces[0].summary).toContain('091***678');
    expect(result.traces[1].summary).toContain('66.200.000 đồng');
    expect(result.summaryVi.length).toBeLessThanOrEqual(600);
    expect(result.draftPolicy).toMatchObject({ effect: 'BLOCK', status: 'DRAFT_BY_AI',
      conditions: { accountHashes: [account], typologies: [alert.typology] }, estimatedImpact: { caughtScams: 2, falsePositives: 0 } });
    expect(Object.keys(result.draftPolicy.conditions).sort()).toEqual(['accountHashes', 'typologies']);
  });

  it('logs a safe fallback reason for each failed step without including provider payloads', async () => {
    const repos = createInMemoryRepos();
    const [alert] = await repos.alerts.listAlerts(1);
    const model = vi.fn().mockRejectedValue(new SyntaxError('Invalid JSON: 0912345678'));
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      await runOpsInvestigation(alert, { repos, deepseekCall: model });
      expect(warning).toHaveBeenCalledTimes(3);
      for (const args of warning.mock.calls) {
        expect(args).toEqual([expect.stringContaining('Invalid model JSON')]);
        expect(args[0]).not.toContain('0912345678');
      }
    } finally {
      warning.mockRestore();
    }
  });

  it('accepts the guardian example at exactly 10 million and simulates call history from stored signals', async () => {
    const repos = createInMemoryRepos();
    const [seed] = await repos.alerts.listAlerts(1);
    const alert = { ...seed, amountVnd: 10_000_000, signals: [suspiciousCall], riskLevel: 'HIGH' as const };
    vi.spyOn(repos.alerts, 'listAlerts').mockResolvedValue([
      alert, { ...alert, id: 'no-call', signals: [] }, { ...alert, id: 'below-threshold', amountVnd: 9_999_999 },
    ]);
    const summary = { data: { summaryVi: 'Chuyên viên cần rà soát.' }, estimatedCostVnd: 0 };
    const model = vi.fn().mockResolvedValueOnce(summary).mockResolvedValueOnce(summary)
      .mockResolvedValueOnce({ data: { effect: 'REQUIRE_GUARDIAN', status: 'ACTIVE',
        conditions: { minAmountVnd: 10_000_000, requireOnCall: true } }, estimatedCostVnd: 0 });

    const { draftPolicy, traces } = await runOpsInvestigation(alert, { repos, deepseekCall: model });

    expect(JSON.parse(model.mock.calls[2][0].userPrompt).choices)
      .toMatchObject({ minAmountVnd: 10_000_000, requireOnCall: true });
    expect(model.mock.calls[2][0].systemPrompt).toContain('"effect":"REQUIRE_GUARDIAN"');
    expect(traces[2].status).toBe('DONE');
    expect(draftPolicy).toMatchObject({ effect: 'REQUIRE_GUARDIAN', status: 'DRAFT_BY_AI',
      conditions: { accountHashes: [alert.recipientAccountHash], minAmountVnd: 10_000_000, requireOnCall: true },
      estimatedImpact: { caughtScams: 1 } });
    expect(draftPolicy.description).toContain('Ngưỡng tham chiếu QĐ 2345/QĐ-NHNN (> 10 triệu/lần)');
    expect(draftPolicy.description).toContain('mô phỏng');
    expect(await repos.policies.getById(draftPolicy.id)).toBeNull();
  });

  it.each([
    { amountVnd: 9_999_999, signals: [], conditions: { minAmountVnd: 10_000_000, requireOnCall: true } },
    { amountVnd: 10_000_000, signals: [], conditions: { minAmountVnd: 1, requireOnCall: true } },
    { amountVnd: 10_000_000, signals: [suspiciousCall], conditions: { minAmountVnd: '10000000', requireOnCall: false } },
  ])('filters invented or mistyped scalar conditions from the draft', async ({ amountVnd, signals, conditions }) => {
    const repos = createInMemoryRepos();
    const [seed] = await repos.alerts.listAlerts(1);
    const domain = 'giao-dich.example';
    const summary = { data: { summaryVi: 'Chuyên viên cần rà soát.' }, estimatedCostVnd: 0 };
    const model = vi.fn().mockResolvedValueOnce(summary).mockResolvedValueOnce(summary)
      .mockResolvedValueOnce({ data: { effect: 'WARN',
        conditions: { ...conditions, domainPatterns: [domain] } }, estimatedCostVnd: 0 });

    const { draftPolicy, traces } = await runOpsInvestigation({ ...seed, amountVnd, signals, domainNormalized: domain },
      { repos, deepseekCall: model });

    const { choices } = JSON.parse(model.mock.calls[2][0].userPrompt);
    expect(choices.minAmountVnd).toBe(amountVnd >= 10_000_000 ? 10_000_000 : undefined);
    expect(choices.requireOnCall).toBe(signals.length ? true : undefined);
    expect(traces[2].status).toBe('DONE');
    expect(draftPolicy.conditions).toEqual({ domainPatterns: [domain] });
    expect(draftPolicy.description).not.toContain('QĐ 2345/QĐ-NHNN');
  });

  it('falls back to a scoped guardian draft when both the amount and call cues are present', async () => {
    const repos = createInMemoryRepos();
    const [seed] = await repos.alerts.listAlerts(1);
    const account = 'a'.repeat(64);
    const { draftPolicy, traces } = await runOpsInvestigation({
      ...seed, amountVnd: 12_000_000, signals: [suspiciousCall], recipientAccountHash: account,
    }, { repos, deepseekCall: vi.fn().mockRejectedValue(new Error('Live model disabled')) });

    expect(traces[2].status).toBe('FALLBACK');
    expect(draftPolicy).toMatchObject({ effect: 'REQUIRE_GUARDIAN', status: 'DRAFT_BY_AI',
      conditions: { accountHashes: [account], minAmountVnd: 10_000_000, requireOnCall: true } });
  });

  it('avoids a guardian draft when no identifying matcher can scope the rule', async () => {
    const repos = createInMemoryRepos();
    const [seed] = await repos.alerts.listAlerts(1);
    const { draftPolicy } = await runOpsInvestigation({
      ...seed, typology: 'LEGITIMATE', amountVnd: 12_000_000, signals: [suspiciousCall],
      recipientAccountHash: undefined, domainNormalized: undefined,
    }, { repos, deepseekCall: vi.fn().mockRejectedValue(new Error('Live model disabled')) });

    expect(draftPolicy).toMatchObject({ effect: 'WARN', status: 'DRAFT_BY_AI' });
    expect(Object.keys(draftPolicy.conditions)).toEqual(['keywords']);
    expect(validatePolicyRule(draftPolicy).valid).toBe(true);
  });

  it('rejects a rule for an unrelated domain and keeps the fallback draft scoped to the alert', async () => {
    const repos = createInMemoryRepos();
    const [seed] = await repos.alerts.listAlerts(1);
    const model = vi.fn().mockResolvedValue({ estimatedCostVnd: 1, data: {
      effect: 'BLOCK', conditions: { domainPatterns: ['unrelated.example'] } } });
    const res = await runOpsInvestigation({ ...seed, recipientAccountHash: undefined, domainNormalized: 'vi-xacminh.example' },
      { repos, deepseekCall: model });
    expect(res.draftPolicy.conditions).toEqual({ domainPatterns: ['vi-xacminh.example'] });
    expect(res.draftPolicy.effect).toBe('WARN');
    expect(res.traces[2].status).toBe('FALLBACK');
  });
  it('runs 3 sequential agents, emits traces, builds mule graph, and always outputs DRAFT_BY_AI policy (never auto-ACTIVE)', async () => {
    const repos = createInMemoryRepos();
    const [alert] = await repos.alerts.listAlerts(5);
    const events: string[] = [];
    const failingLlm = vi.fn().mockRejectedValue(new Error('timeout'));
    const res = await runOpsInvestigation(alert, { repos, deepseekCall: failingLlm }, (e) => events.push(e.type));
    expect(res.traces).toHaveLength(3);
    expect(res.draftPolicy.status).toBe('DRAFT_BY_AI');
    expect(res.draftPolicy.createdByAgent).toBe(true);
    expect(validatePolicyRule(res.draftPolicy).valid).toBe(true);
    expect(res.draftPolicy.estimatedImpact).toBeDefined();
    expect(events).toContain('agent_step');
  });
});
