'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  type Node,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Info, Maximize2, Minimize2, Network, ShieldAlert, X } from 'lucide-react';
import type { EntityGraphNode, EntityGraphPayload } from '@/shared/types';
import { useFinShieldTheme } from '@/components/shared/ThemeProvider';
import { EntityNodeCard } from './EntityNodeCard';
import {
  buildEntityGraphEdges,
  isIsolatedEntityGraph,
  layoutEntityGraphNodes,
  type EntityFlowNodeData,
} from './graph-layout';

export { layoutEntityGraphNodes, buildEntityGraphEdges, isIsolatedEntityGraph };

const NODE_TYPES = {
  entityCard: EntityNodeCard,
} as const;

interface EntityMuleGraphProps {
  graph: EntityGraphPayload | null;
}

const NODE_TYPE_LABELS: Record<EntityGraphNode['type'], string> = {
  MULE_ACCOUNT: 'Tài khoản Mule / Thụ hưởng',
  PHISHING_DOMAIN: 'Tên miền Phishing / Quishing',
  DEVICE_FP: 'Dấu vân tay Thiết bị dùng chung',
  VICTIM_SIM: 'Nạn nhân / Phiên cảnh báo',
  CAMPAIGN: 'Chiến dịch lừa đảo mục tiêu',
};

export function EntityMuleGraph({ graph }: EntityMuleGraphProps) {
  const { theme } = useFinShieldTheme();
  const [selectedNode, setSelectedNode] = useState<EntityGraphNode | null>(null);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    setSelectedNode(null);
  }, [graph?.caseId]);

  const flowNodes = useMemo(
    () => (graph ? layoutEntityGraphNodes(graph) : []),
    [graph],
  );
  const flowEdges = useMemo(
    () => (graph ? buildEntityGraphEdges(graph) : []),
    [graph],
  );

  const isIsolatedAlert = isIsolatedEntityGraph(graph);

  return (
    <section className="zen-card p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--fs-danger-soft)] text-[var(--fs-danger)]">
            <Network className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-[13.5px] font-semibold tracking-[-0.015em] text-[var(--fs-ink-strong)]">
              Đồ thị Thực thể &amp; Tài khoản Mule (Entity Graph)
            </h2>
            <p className="text-[0.75rem] text-[var(--fs-ink-muted)]">
              Chạm vào từng nút thực thể để soi lịch sử ngủ đông &amp; liên kết chéo
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-2.5 font-mono text-[0.75rem] text-[var(--fs-ink-muted)]">
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-[var(--fs-danger)]" />
              TK Mule
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-[var(--fs-info)]" />
              Nạn nhân
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-[var(--fs-warn)]" />
              Domain
            </span>
          </div>

          {graph && flowNodes.length > 0 && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-label={expanded ? 'Thu gọn đồ thị' : 'Mở rộng đồ thị'}
              className="pressable zen-focus inline-flex h-7 items-center gap-1 rounded-[var(--fs-radius-control)] border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] px-2 text-[0.75rem] font-medium text-[var(--fs-ink-base)] hover:border-[var(--fs-border-subtle)] hover:text-[var(--fs-ink-strong)]"
            >
              {expanded ? (
                <>
                  <Minimize2 className="h-3 w-3" aria-hidden="true" />
                  Thu gọn
                </>
              ) : (
                <>
                  <Maximize2 className="h-3 w-3" aria-hidden="true" />
                  Phóng to
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {!graph || flowNodes.length === 0 ? (
        <div className="flex h-[320px] flex-col items-center justify-center rounded-[14px] border border-dashed border-[var(--fs-border-subtle)] bg-[var(--fs-surface-subtle)] px-6 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--fs-surface)] text-[var(--fs-ink-muted)] shadow-[var(--fs-shadow-1)]">
            <Network className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="mt-3 text-[13px] font-semibold text-[var(--fs-ink-strong)]">
            Chưa có đồ thị thực thể cho hồ sơ này
          </p>
          <p className="mt-1 max-w-sm text-xs text-[var(--fs-ink-muted)]">
            Bấm &ldquo;Điều tra bằng 3 AI Agents&rdquo; bên trên để Agent 2 truy vết 2-hop tài khoản mule, thiết bị dùng
            chung và tên miền phishing.
          </p>
        </div>
      ) : (
        <div
          className={`relative w-full overflow-hidden rounded-[14px] border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] transition-[height] duration-300 ${
            expanded ? 'h-[540px]' : 'h-[370px]'
          }`}
        >
          <ReactFlow
            key={`${graph.caseId}-${expanded ? 'lg' : 'sm'}`}
            colorMode={theme}
            nodeTypes={NODE_TYPES}
            nodes={flowNodes}
            edges={flowEdges}
            fitView
            fitViewOptions={{ padding: 0.22 }}
            onNodeClick={(_event, node: Node<EntityFlowNodeData>) => {
              if (node.data?.rawNode) setSelectedNode(node.data.rawNode);
            }}
            proOptions={{ hideAttribution: true }}
          >
            <Background
              color={theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(13,13,13,0.09)'}
              gap={22}
              size={1}
            />
            <Controls />
            {expanded && (
              <MiniMap
                style={{ width: 120, height: 78 }}
                nodeColor={(n) => {
                  const t = (n.data as EntityFlowNodeData | undefined)?.nodeType;
                  if (t === 'MULE_ACCOUNT') return '#FB6743';
                  if (t === 'PHISHING_DOMAIN') return '#FFC759';
                  if (t === 'VICTIM_SIM') return '#499BFF';
                  return '#F263CA';
                }}
                maskColor={theme === 'dark' ? 'rgba(17, 17, 17, 0.78)' : 'rgba(247, 247, 247, 0.76)'}
              />
            )}
          </ReactFlow>

          {isIsolatedAlert && (
            <div className="zen-glass pointer-events-none absolute left-3 top-3 flex items-center gap-2 rounded-xl border border-[var(--fs-info-border)] px-3 py-1.5 text-xs text-[var(--fs-info-ink)] shadow-[var(--fs-shadow-2)]">
              <Info className="h-3.5 w-3.5 shrink-0 text-[var(--fs-info)]" aria-hidden="true" />
              Chưa phát hiện liên kết chéo với tài khoản mule khác (Ca đơn lẻ đã được cô lập)
            </div>
          )}
        </div>
      )}

      {selectedNode && (
        <div className="animate-zen-fade-up mt-3 rounded-[14px] border border-[var(--fs-border-subtle)] bg-[var(--fs-surface-subtle)] p-3.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--fs-danger-soft)] text-[var(--fs-danger)]">
                <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-[13px] font-semibold text-[var(--fs-ink-strong)]">{selectedNode.label}</p>
                <p className="text-[0.75rem] text-[var(--fs-ink-muted)]">
                  Loại thực thể: <strong className="font-medium text-[var(--fs-ink-base)]">{NODE_TYPE_LABELS[selectedNode.type]}</strong>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[var(--fs-danger-soft)] px-2.5 py-0.5 font-mono text-[0.75rem] font-semibold tabular-nums text-[var(--fs-danger-ink)]">
                Risk {selectedNode.riskScore}/100
              </span>
              <button
                type="button"
                onClick={() => setSelectedNode(null)}
                aria-label="Đóng chi tiết thực thể"
                className="pressable flex h-6 w-6 items-center justify-center rounded-md text-[var(--fs-ink-muted)] hover:bg-[var(--fs-neutral-soft)] hover:text-[var(--fs-ink-strong)]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {selectedNode.meta && Object.keys(selectedNode.meta).length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5 font-mono text-[0.75rem]">
              {Object.entries(selectedNode.meta).map(([k, v]) => (
                <span
                  key={k}
                  className="rounded-lg border border-[var(--fs-border-pale)] bg-[var(--fs-surface)] px-2 py-0.5 text-[var(--fs-ink-muted)]"
                >
                  {k}: <strong className="text-[var(--fs-info-ink)]">{String(v)}</strong>
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
