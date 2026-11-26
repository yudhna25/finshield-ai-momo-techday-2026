import { describe, it, expect } from 'vitest';
import { createMockAnalyzer, runShieldAnalysis } from '@/app/api/shield/analyze/engine';
import { createInMemoryRepos } from '@/shared/in-memory-repos';
import { DEMO_PRESETS } from '@/shared/mocks';
import type { AnalyzeStreamEvent } from '@/shared/types';

const preset = (id: string) => {
  const found = DEMO_PRESETS.find((p) => p.id === id);
  if (!found) throw new Error(`missing preset ${id}`);
  return found.request;
};

async function collect(id: string, repos = createInMemoryRepos()) {
  const events: AnalyzeStreamEvent[] = [];
  const verdict = await runShieldAnalysis(preset(id), {
    analyzer: createMockAnalyzer({ simulateLatency: false }),
    repos,
    emit: (e) => events.push(e),
  });
  return { events, verdict, repos };
}

describe('Shield analyze engine (mock mode)', () => {
  it('streams all 4 stages then a verdict for a scam, and auto-signals it with masked PII', async () => {
    const { events, verdict, repos } = await collect('shipper-4m-vneid');
    expect(events.map((e) => (e.type === 'stage' ? e.stage : e.type))).toEqual([
      'LAYER1',
      'THREAT_KB',
      'VISION_AI',
      'POLICY_CHECK',
      'verdict',
    ]);
    expect(verdict?.riskScore).toBeGreaterThanOrEqual(50);

    const alerts = (await repos.alerts.listAlerts(100)).filter((a) => a.verdictId === verdict?.verdictId);
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatchObject({ source: 'AUTO_SIGNAL', userReported: false, maskedAccount: '***8821' });
    expect(JSON.stringify(alerts[0])).not.toContain('9704070000008821');
  });

  it('uses the fast path for a clean lunch transfer and does not create an alert', async () => {
    const repos = createInMemoryRepos();
    const before = (await repos.alerts.listAlerts(100)).length;
    const { events, verdict } = await collect('clean-lunch-250k', repos);
    expect(events.map((e) => e.type)).toEqual(['stage', 'verdict']);
    expect(verdict?.riskLevel).toBe('SAFE');
    expect(verdict?.telemetry.modelUsed).toContain('mock');
    expect((await repos.alerts.listAlerts(100)).length).toBe(before);
  });

  it('emits a Vietnamese error event instead of throwing when the analyzer fails', async () => {
    const events: AnalyzeStreamEvent[] = [];
    const verdict = await runShieldAnalysis(preset('quishing-qr'), {
      analyzer: async () => {
        throw new Error('DeepSeek timeout');
      },
      emit: (e) => events.push(e),
    });
    expect(verdict).toBeNull();
    expect(events).toHaveLength(1);
    expect(events[0].type).toBe('error');
  });
});
