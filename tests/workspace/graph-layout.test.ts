import { describe, it, expect } from 'vitest';
import {
  layoutEntityGraphNodes,
  buildEntityGraphEdges,
} from '@/components/ops/graph-layout';

describe('EntityMuleGraph Layout Safety (Review Focus #4)', () => {
  it('produces finite numeric coordinates for empty graph and single isolated node', () => {
    expect(layoutEntityGraphNodes({ caseId: 'c0', nodes: [], edges: [] })).toEqual([]);

    const single = layoutEntityGraphNodes({
      caseId: 'c1',
      nodes: [{ id: 'n1', type: 'MULE_ACCOUNT', label: '***8821', riskScore: 90 }],
      edges: [],
    });
    expect(single).toHaveLength(1);
    expect(Number.isFinite(single[0].position.x)).toBe(true);
    expect(Number.isFinite(single[0].position.y)).toBe(true);
    expect(single[0].position.x).toBeGreaterThanOrEqual(0);
    expect(single[0].position.y).toBeGreaterThanOrEqual(0);
  });

  it('lays out multi-node mule rings across 3 columns without overlapping NaN positions', () => {
    const graph = {
      caseId: 'c2',
      nodes: [
        { id: 'v1', type: 'VICTIM_SIM' as const, label: 'Nạn nhân #1', riskScore: 94 },
        { id: 'v2', type: 'VICTIM_SIM' as const, label: 'Nạn nhân #2', riskScore: 91 },
        { id: 'm1', type: 'MULE_ACCOUNT' as const, label: 'TK Mule ***8821', riskScore: 98 },
        { id: 'd1', type: 'PHISHING_DOMAIN' as const, label: 'tongdai-huygoi.example', riskScore: 95 },
        { id: 'dev1', type: 'DEVICE_FP' as const, label: 'Thiết bị #4B2D', riskScore: 88 },
      ],
      edges: [
        { source: 'v1', target: 'm1', relation: 'TRANSFERRED_TO' as const, amountVnd: 15_000_000 },
        { source: 'v2', target: 'm1', relation: 'TRANSFERRED_TO' as const, amountVnd: 22_000_000 },
        { source: 'd1', target: 'm1', relation: 'LINKED_CAMPAIGN' as const },
        { source: 'dev1', target: 'm1', relation: 'SHARED_DEVICE' as const },
      ],
    };

    const nodes = layoutEntityGraphNodes(graph);
    const edges = buildEntityGraphEdges(graph);

    expect(nodes).toHaveLength(5);
    for (const node of nodes) {
      expect(Number.isFinite(node.position.x)).toBe(true);
      expect(Number.isFinite(node.position.y)).toBe(true);
    }

    const victim1 = nodes.find((n) => n.id === 'v1')!;
    const mule = nodes.find((n) => n.id === 'm1')!;
    const domain = nodes.find((n) => n.id === 'd1')!;
    expect(victim1.position.x).toBeLessThan(mule.position.x);
    expect(mule.position.x).toBeLessThan(domain.position.x);

    expect(edges).toHaveLength(4);
    expect(edges[0].label).toContain('15.000.000');
  });
});
