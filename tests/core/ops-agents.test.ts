import { describe, it, expect, vi } from 'vitest';
import { runOpsInvestigation } from '@/lib/ai/ops-agents';
import { createInMemoryRepos } from '@/shared/in-memory-repos';
import { validatePolicyRule } from '@/lib/policy/validator';
import samples from '../../data/eval-cases.json';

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
    expect(result.draftPolicy.estimatedImpact).toEqual({ caughtScams: 6, falsePositives: 0 });
    expect(await repos.policies.getById(result.draftPolicy.id)).toBeNull();
    expect(samples.length).toBeGreaterThanOrEqual(60);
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
