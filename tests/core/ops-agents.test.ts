import { describe, it, expect, vi } from 'vitest';
import { runOpsInvestigation } from '@/lib/ai/ops-agents';
import { createInMemoryRepos } from '@/shared/in-memory-repos';
import { validatePolicyRule } from '@/lib/policy/validator';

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
