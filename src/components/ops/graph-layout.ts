import type { Edge, Node } from '@xyflow/react';
import type { EntityGraphEdge, EntityGraphNode, EntityGraphPayload } from '@/shared/types';

export interface EntityFlowNodeData extends Record<string, unknown> {
  label: string;
  nodeType: EntityGraphNode['type'];
  riskScore: number;
  meta?: Record<string, string | number | boolean>;
  rawNode: EntityGraphNode;
}

const NODE_TAGS: Record<EntityGraphNode['type'], string> = {
  MULE_ACCOUNT: 'TK MULE',
  CAMPAIGN: 'CHIẾN DỊCH',
  PHISHING_DOMAIN: 'DOMAIN PHISHING',
  DEVICE_FP: 'THIẾT BỊ CHUNG',
  VICTIM_SIM: 'NẠN NHÂN',
};

function buildStyledNode(
  node: EntityGraphNode,
  x: number,
  y: number,
): Node<EntityFlowNodeData> {
  const tag = NODE_TAGS[node.type] ?? NODE_TAGS.CAMPAIGN;
  const safeX = Number.isFinite(x) ? Math.round(x) : 280;
  const safeY = Number.isFinite(y) ? Math.round(y) : 140;

  return {
    id: node.id,
    type: 'entityCard',
    position: { x: safeX, y: safeY },
    data: {
      label: `[${tag}] ${node.label} (${node.riskScore}/100)`,
      nodeType: node.type,
      riskScore: node.riskScore,
      meta: node.meta,
      rawNode: node,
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

  const hasMultipleCols =
    [leftNodes.length > 0, centerNodes.length > 0, rightNodes.length > 0].filter(Boolean)
      .length > 1;

  if (!hasMultipleCols) {
    return rawNodes.map((n, idx) =>
      buildStyledNode(n, 48 + (idx % 3) * 280, 40 + Math.floor(idx / 3) * 124),
    );
  }

  const positioned: Node<EntityFlowNodeData>[] = [];
  const rowGap = 114;

  const placeColumn = (items: EntityGraphNode[], x: number) => {
    const totalHeight = Math.max(0, (items.length - 1) * rowGap);
    const startY = Math.max(24, Math.round((320 - totalHeight) / 2));
    items.forEach((item, idx) => {
      positioned.push(buildStyledNode(item, x, startY + idx * rowGap));
    });
  };

  placeColumn(leftNodes, 20);
  placeColumn(centerNodes, 336);
  placeColumn(rightNodes, 652);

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
        stroke: isMoneyFlow ? '#FB6743' : '#FFC759',
        strokeWidth: isMoneyFlow ? 2 : 1.5,
      },
      labelStyle: {
        fill: '#F5F5F5',
        fontSize: 10.5,
        fontWeight: 600,
        fontFamily: 'var(--font-mono), monospace',
      },
      labelBgStyle: {
        fill: '#191919',
        fillOpacity: 0.94,
        stroke: isMoneyFlow ? 'rgba(251, 103, 67, 0.45)' : 'rgba(255, 199, 89, 0.4)',
        strokeWidth: 1,
      },
      labelBgPadding: [8, 4] as [number, number],
      labelBgBorderRadius: 999,
    };
  });
}
