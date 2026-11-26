import type { Edge, Node } from '@xyflow/react';
import type { EntityGraphEdge, EntityGraphNode, EntityGraphPayload } from '@/shared/types';

export interface EntityFlowNodeData extends Record<string, unknown> {
  label: string;
  nodeType: EntityGraphNode['type'];
  riskScore: number;
  meta?: Record<string, string | number | boolean>;
  rawNode: EntityGraphNode;
}

const NODE_STYLE_BY_TYPE: Record<
  EntityGraphNode['type'],
  { border: string; background: string; glow: string; tag: string }
> = {
  MULE_ACCOUNT: {
    border: '#F43F5E',
    background: '#1F101B',
    glow: '0 0 24px rgba(244, 63, 94, 0.35)',
    tag: 'TK MULE',
  },
  CAMPAIGN: {
    border: '#D82D8B',
    background: '#1E1021',
    glow: '0 0 22px rgba(216, 45, 139, 0.35)',
    tag: 'CHIẾN DỊCH',
  },
  PHISHING_DOMAIN: {
    border: '#F59E0B',
    background: '#1C160C',
    glow: '0 0 18px rgba(245, 158, 11, 0.28)',
    tag: 'DOMAIN PHISHING',
  },
  DEVICE_FP: {
    border: '#A855F7',
    background: '#181126',
    glow: '0 0 18px rgba(168, 85, 247, 0.28)',
    tag: 'THIẾT BỊ CHUNG',
  },
  VICTIM_SIM: {
    border: '#38BDF8',
    background: '#0D1B2A',
    glow: '0 0 16px rgba(56, 189, 248, 0.24)',
    tag: 'NẠN NHÂN',
  },
};

function buildStyledNode(
  node: EntityGraphNode,
  x: number,
  y: number,
): Node<EntityFlowNodeData> {
  const palette = NODE_STYLE_BY_TYPE[node.type] ?? NODE_STYLE_BY_TYPE.CAMPAIGN;
  const safeX = Number.isFinite(x) ? Math.round(x) : 280;
  const safeY = Number.isFinite(y) ? Math.round(y) : 140;

  return {
    id: node.id,
    position: { x: safeX, y: safeY },
    data: {
      label: `[${palette.tag}] ${node.label} (${node.riskScore}/100)`,
      nodeType: node.type,
      riskScore: node.riskScore,
      meta: node.meta,
      rawNode: node,
    },
    style: {
      background: palette.background,
      color: '#F8FAFC',
      border: `1.5px solid ${palette.border}`,
      boxShadow: palette.glow,
      borderRadius: '12px',
      padding: '10px 12px',
      fontSize: '12px',
      fontWeight: 600,
      width: 220,
      fontFamily: 'var(--font-sans), system-ui, sans-serif',
    },
  };
}

export function layoutEntityGraphNodes(
  graph: EntityGraphPayload,
): Node<EntityFlowNodeData>[] {
  const rawNodes = graph?.nodes ?? [];
  if (rawNodes.length === 0) return [];

  // Isolated single-node case (Review Focus #4)
  if (rawNodes.length === 1) {
    return [buildStyledNode(rawNodes[0], 260, 120)];
  }

  const leftNodes = rawNodes.filter((n) => n.type === 'VICTIM_SIM');
  const centerNodes = rawNodes.filter(
    (n) => n.type === 'MULE_ACCOUNT' || n.type === 'CAMPAIGN',
  );
  const rightNodes = rawNodes.filter(
    (n) => n.type === 'PHISHING_DOMAIN' || n.type === 'DEVICE_FP',
  );

  // Fallback if all nodes fall in one bucket
  const hasMultipleCols =
    [leftNodes.length > 0, centerNodes.length > 0, rightNodes.length > 0].filter(Boolean)
      .length > 1;

  if (!hasMultipleCols) {
    return rawNodes.map((n, idx) =>
      buildStyledNode(n, 60 + (idx % 3) * 260, 40 + Math.floor(idx / 3) * 110),
    );
  }

  const positioned: Node<EntityFlowNodeData>[] = [];
  const rowGap = 96;

  const placeColumn = (items: EntityGraphNode[], x: number) => {
    const totalHeight = Math.max(0, (items.length - 1) * rowGap);
    const startY = Math.max(24, Math.round((300 - totalHeight) / 2));
    items.forEach((item, idx) => {
      positioned.push(buildStyledNode(item, x, startY + idx * rowGap));
    });
  };

  placeColumn(leftNodes, 24);
  placeColumn(centerNodes, 310);
  placeColumn(rightNodes, 596);

  return positioned;
}

const EDGE_RELATION_LABELS: Record<EntityGraphEdge['relation'], string> = {
  TRANSFERRED_TO: 'Chuyển tới',
  SHARED_DEVICE: 'Chung thiết bị',
  HOSTED_QR: 'Chuyển hướng QR',
  LINKED_CAMPAIGN: 'Chiến dịch chung',
};

export function isIsolatedEntityGraph(graph: EntityGraphPayload | null): boolean {
  if (!graph || graph.nodes.length === 0) return false;
  if (graph.edges.length === 0) return true;
  const victimCount = graph.nodes.filter((n) => n.type === 'VICTIM_SIM').length;
  return victimCount <= 1;
}

export function buildEntityGraphEdges(graph: EntityGraphPayload): Edge[] {
  const rawEdges = graph?.edges ?? [];
  return rawEdges.map((edge, idx) => {
    const amountText =
      edge.amountVnd !== undefined && edge.amountVnd > 0
        ? `${edge.amountVnd.toLocaleString('vi-VN')}đ`
        : EDGE_RELATION_LABELS[edge.relation];

    const isMoneyFlow = edge.relation === 'TRANSFERRED_TO';
    return {
      id: `edge-${idx}-${edge.source}-${edge.target}`,
      source: edge.source,
      target: edge.target,
      animated: isMoneyFlow,
      label: amountText,
      style: {
        stroke: isMoneyFlow ? '#F43F5E' : '#F59E0B',
        strokeWidth: isMoneyFlow ? 2 : 1.5,
      },
      labelStyle: {
        fill: '#E2E8F0',
        fontSize: 10,
        fontFamily: 'var(--font-mono), monospace',
      },
      labelBgStyle: {
        fill: '#0F172A',
        fillOpacity: 0.92,
      },
      labelBgPadding: [6, 3] as [number, number],
      labelBgBorderRadius: 6,
    };
  });
}
