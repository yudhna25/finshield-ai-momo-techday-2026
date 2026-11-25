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
import { Info, Network, ShieldAlert } from 'lucide-react';
import type { EntityGraphNode, EntityGraphPayload } from '@/shared/types';
import {
  buildEntityGraphEdges,
  isIsolatedEntityGraph,
  layoutEntityGraphNodes,
  type EntityFlowNodeData,
} from './graph-layout';

export { layoutEntityGraphNodes, buildEntityGraphEdges, isIsolatedEntityGraph };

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
  const [selectedNode, setSelectedNode] = useState<EntityGraphNode | null>(null);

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
    <section className="rounded-2xl border border-slate-800/90 bg-[#0F172A]/85 p-4 shadow-xl backdrop-blur">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Network className="h-4 w-4 text-rose-400" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-white">
            Đồ thị Thực thể &amp; Tài khoản Mule (Entity Graph)
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] text-slate-400">
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-rose-500" />
            TK Mule
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-sky-400" />
            Nạn nhân
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            Domain
          </span>
        </div>
      </div>

      {!graph || flowNodes.length === 0 ? (
        <div className="flex h-[320px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-[#090D16] px-6 text-center">
          <Network className="h-8 w-8 text-slate-700" aria-hidden="true" />
          <p className="mt-2 text-xs font-medium text-slate-400">
            Chạy điều tra 3-Agent để vẽ đồ thị liên kết tài khoản mule, thiết bị &amp; tên miền.
          </p>
        </div>
      ) : (
        <div className="relative h-[340px] w-full overflow-hidden rounded-xl border border-slate-800 bg-[#090D16]">
          <ReactFlow
            key={graph.caseId}
            colorMode="dark"
            nodes={flowNodes}
            edges={flowEdges}
            fitView
            fitViewOptions={{ padding: 0.25 }}
            onNodeClick={(_event, node: Node<EntityFlowNodeData>) => {
              if (node.data?.rawNode) setSelectedNode(node.data.rawNode);
            }}
            proOptions={{ hideAttribution: true }}
          >
            <Background color="#1E293B" gap={20} size={1} />
            <Controls className="!border-slate-700 !bg-slate-900 !text-slate-200" />
            <MiniMap
              nodeColor={(n) => {
                const t = (n.data as EntityFlowNodeData | undefined)?.nodeType;
                if (t === 'MULE_ACCOUNT') return '#F43F5E';
                if (t === 'PHISHING_DOMAIN') return '#F59E0B';
                if (t === 'VICTIM_SIM') return '#38BDF8';
                return '#A855F7';
              }}
              maskColor="rgba(9, 13, 22, 0.78)"
              className="!border-slate-800 !bg-[#0F172A]"
            />
          </ReactFlow>

          {isIsolatedAlert && (
            <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2 rounded-lg border border-sky-500/40 bg-[#0F172A]/95 px-3 py-1.5 text-xs text-sky-200 shadow-lg">
              <Info className="h-3.5 w-3.5 shrink-0 text-sky-400" aria-hidden="true" />
              Chưa phát hiện liên kết chéo với tài khoản mule khác (Ca đơn lẻ đã được cô lập)
            </div>
          )}
        </div>
      )}

      {selectedNode && (
        <div className="mt-3 rounded-xl border border-slate-700/80 bg-[#090D16] p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-rose-400" aria-hidden="true" />
              <span className="text-xs font-semibold text-white">{selectedNode.label}</span>
            </div>
            <span className="rounded bg-rose-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-rose-300">
              Risk {selectedNode.riskScore}/100
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            Loại thực thể: <strong className="text-slate-200">{NODE_TYPE_LABELS[selectedNode.type]}</strong>
          </p>
          {selectedNode.meta && Object.keys(selectedNode.meta).length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2 font-mono text-[11px] text-slate-300">
              {Object.entries(selectedNode.meta).map(([k, v]) => (
                <span key={k} className="rounded border border-slate-800 bg-slate-900 px-2 py-0.5">
                  {k}: <strong className="text-cyan-300">{String(v)}</strong>
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
