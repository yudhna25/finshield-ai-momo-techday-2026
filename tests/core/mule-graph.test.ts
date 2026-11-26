import { describe, expect, it, vi } from 'vitest';
import { buildMuleEntityGraph } from '@/lib/graph/mule-graph';
import { createInMemoryRepos } from '@/shared/in-memory-repos';
import type { ScamAlertRecord } from '@/shared/types';

const now = '2026-11-26T09:00:00Z';

function alert(id: string, fields: Partial<ScamAlertRecord> = {}): ScamAlertRecord {
  return {
    id, verdictId: 'vrd-' + id, riskLevel: 'HIGH', riskScore: 70, typology: 'MONEY_MULE_RING',
    signals: [], status: 'NEW', source: 'AUTO_SIGNAL', userReported: false,
    createdAt: now, amountVnd: 100, ...fields,
  };
}

describe('buildMuleEntityGraph', () => {
  it('reconstructs the seeded ring and counts every alert amount once', async () => {
    const alerts = await createInMemoryRepos().alerts.listAlerts(50);
    const target = alerts.find(a => a.id === 'alert-seed-01')!;
    const result = buildMuleEntityGraph(target, [...alerts, target]);
    expect(result.linkedAlertIds.sort()).toEqual(['alert-seed-02', 'alert-seed-03', 'alert-seed-04']);
    expect(result.totalExposedVnd).toBe(50_700_000);
    expect(result.dormantMuleDetected).toBe(true);
    const accounts = result.graph.nodes.filter(n => n.type === 'MULE_ACCOUNT');
    expect(accounts).toHaveLength(1);
    expect(accounts[0].label).toContain('***8821');
    const ids = new Set(result.graph.nodes.map(n => n.id));
    expect(ids.size).toBe(result.graph.nodes.length);
    const edges = result.graph.edges;
    expect(edges.every(e => ids.has(e.source) && ids.has(e.target))).toBe(true);
    expect(new Set(edges.map(e => JSON.stringify(e))).size).toBe(edges.length);
  });

  it('stops after two alert-to-alert hops even when input is in reverse order', () => {
    const target = alert('root', { deviceHash: 'a' });
    const first = alert('one', { deviceHash: 'a', domainNormalized: 'TEST.example.' });
    const second = alert('two', { domainNormalized: 'test.example', recipientAccountHash: 'b' });
    const third = alert('three', { recipientAccountHash: 'b' });
    const collision = alert('other', { recipientAccountHash: 'a' });
    const result = buildMuleEntityGraph(target, [third, second, collision, first, first]);
    expect(result.linkedAlertIds).toEqual(['one', 'two']);
    expect(result.totalExposedVnd).toBe(300);
    expect(result.dormantMuleDetected).toBe(false);
  });

  it.each([
    [90, '2026-11-19T09:00:00Z', true],
    [89, '2026-11-19T09:00:00Z', false],
    [90, '2026-11-19T08:59:59Z', false],
    [90, '2026-11-26T09:00:01Z', false],
  ] as const)('applies the age and seven-day boundaries (%s, %s)', (age, date, expected) => {
    const clock = vi.spyOn(Date, 'now').mockReturnValue(Date.parse(now));
    try {
      const target = alert('root', { recipientAccountHash: 'account', accountAgeDays: age });
      const other = { ...target, id: 'other', createdAt: date };
      expect(buildMuleEntityGraph(target, [target, other]).dormantMuleDetected).toBe(expected);
    } finally {
      clock.mockRestore();
    }
  });

  it('does not link on a display suffix or expose raw labels and previews', () => {
    const target = alert('root', {
      recipientAccountHash: 'private-key', maskedAccount: '1234567890', piiRedactedPreview: 'private-preview',
    });
    const result = buildMuleEntityGraph(target, [alert('other', { maskedAccount: '1234567890' })]);
    expect(result.linkedAlertIds).toEqual([]);
    expect(JSON.stringify(result.graph)).not.toMatch(/1234567890|private-key|private-preview/);
    expect(result.dormantMuleDetected).toBe(false);
    expect(buildMuleEntityGraph(alert('alone', { amountVnd: undefined }), []).totalExposedVnd).toBe(0);
  });
});
