'use client';

import React, { memo } from 'react';
import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import {
  Clock,
  Flame,
  Globe,
  Landmark,
  Smartphone,
  UserRound,
} from 'lucide-react';
import type { EntityGraphNode } from '@/shared/types';
import type { EntityFlowNodeData } from './graph-layout';

const ENTITY_VISUAL: Record<
  EntityGraphNode['type'],
  {
    icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
    tag: string;
    borderVar: string;
    softVar: string;
    accentVar: string;
    inkVar: string;
  }
> = {
  MULE_ACCOUNT: {
    icon: Landmark,
    tag: 'TK MULE',
    borderVar: 'var(--fs-danger-border)',
    softVar: 'var(--fs-danger-soft)',
    accentVar: 'var(--fs-danger)',
    inkVar: 'var(--fs-danger-ink)',
  },
  CAMPAIGN: {
    icon: Flame,
    tag: 'CHIẾN DỊCH',
    borderVar: 'var(--fs-brand-border)',
    softVar: 'var(--fs-brand-soft)',
    accentVar: 'var(--fs-brand)',
    inkVar: 'var(--fs-brand-ink)',
  },
  PHISHING_DOMAIN: {
    icon: Globe,
    tag: 'PHISHING DOMAIN',
    borderVar: 'var(--fs-warn-border)',
    softVar: 'var(--fs-warn-soft)',
    accentVar: 'var(--fs-warn)',
    inkVar: 'var(--fs-warn-ink)',
  },
  DEVICE_FP: {
    icon: Smartphone,
    tag: 'THIẾT BỊ CHUNG',
    borderVar: 'var(--fs-brand-border)',
    softVar: 'var(--fs-brand-soft)',
    accentVar: 'var(--fs-brand)',
    inkVar: 'var(--fs-brand-ink)',
  },
  VICTIM_SIM: {
    icon: UserRound,
    tag: 'NẠN NHÂN',
    borderVar: 'var(--fs-info-border)',
    softVar: 'var(--fs-info-soft)',
    accentVar: 'var(--fs-info)',
    inkVar: 'var(--fs-info-ink)',
  },
};

function EntityNodeCardBase({ data, selected }: NodeProps<Node<EntityFlowNodeData>>) {
  const visual = ENTITY_VISUAL[data.nodeType] ?? ENTITY_VISUAL.CAMPAIGN;
  const Icon = visual.icon;
  const displayLabel = data.rawNode?.label ?? data.label;
  const ageDays =
    typeof data.meta?.accountAgeDays === 'number'
      ? data.meta.accountAgeDays
      : typeof data.meta?.dormantDays === 'number'
        ? data.meta.dormantDays
        : null;
  const linkedCount =
    typeof data.meta?.linkedAlerts === 'number' ? data.meta.linkedAlerts : null;

  return (
    <div
      className="w-[244px] rounded-[14px] border bg-[var(--fs-surface)] p-3 text-left transition-all duration-200"
      style={{
        borderColor: selected ? visual.accentVar : visual.borderVar,
        boxShadow: selected
          ? `0 0 0 2px ${visual.softVar}, var(--fs-shadow-2)`
          : 'var(--fs-shadow-1)',
      }}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2.5 !w-2.5 !border-2 !border-[var(--fs-surface)]"
        style={{ background: visual.accentVar }}
      />

      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <span
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg"
            style={{ background: visual.softVar, color: visual.accentVar }}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden />
          </span>
          <span
            className="truncate font-mono text-[10px] font-semibold uppercase tracking-[0.05em]"
            style={{ color: visual.inkVar }}
          >
            {visual.tag}
          </span>
        </div>

        <span
          className="shrink-0 rounded-full px-2 py-0.5 font-mono text-[10.5px] font-semibold tabular-nums"
          style={{ background: visual.softVar, color: visual.inkVar }}
        >
          {data.riskScore}/100
        </span>
      </div>

      <p className="mt-2 line-clamp-2 text-[12.5px] font-semibold leading-snug tracking-[-0.01em] text-[var(--fs-ink-strong)]">
        {displayLabel}
      </p>

      {(ageDays !== null || linkedCount !== null) && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-[var(--fs-ink-muted)]">
          {ageDays !== null && (
            <span className="inline-flex items-center gap-1 rounded-md border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] px-1.5 py-0.5 tabular-nums">
              <Clock className="h-2.5 w-2.5" aria-hidden="true" />
              Ngủ đông {ageDays} ngày
            </span>
          )}
          {linkedCount !== null && (
            <span className="rounded-md border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] px-1.5 py-0.5 tabular-nums">
              {linkedCount} ca liên kết
            </span>
          )}
        </div>
      )}

      <Handle
        type="source"
        position={Position.Right}
        className="!h-2.5 !w-2.5 !border-2 !border-[var(--fs-surface)]"
        style={{ background: visual.accentVar }}
      />
    </div>
  );
}

export const EntityNodeCard = memo(EntityNodeCardBase);
