'use client';

import React from 'react';
import {
  ArrowUpRight,
  FileWarning,
  PhoneCall,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import { DEMO_PRESETS } from '@/shared/mocks';
import type { DemoPreset } from '@/shared/types';

interface QuickSampleStripProps {
  onSelectPreset: (preset: DemoPreset) => void;
  disabled?: boolean;
  compact?: boolean;
}

const PRESET_VISUAL: Record<
  string,
  { icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>; tone: string; badgeTone: string }
> = {
  'shipper-4m-vneid': {
    icon: PhoneCall,
    tone: 'bg-[var(--fs-danger-soft)] text-[var(--fs-danger)]',
    badgeTone: 'bg-[var(--fs-danger-soft)] text-[var(--fs-danger-ink)]',
  },
  'quishing-qr': {
    icon: QrCode,
    tone: 'bg-[var(--fs-warn-soft)] text-[var(--fs-warn)]',
    badgeTone: 'bg-[var(--fs-warn-soft)] text-[var(--fs-warn-ink)]',
  },
  'fake-bill-8m5': {
    icon: FileWarning,
    tone: 'bg-[var(--fs-brand-soft)] text-[var(--fs-brand)]',
    badgeTone: 'bg-[var(--fs-brand-soft)] text-[var(--fs-brand-ink)]',
  },
  'clean-lunch-250k': {
    icon: ShieldCheck,
    tone: 'bg-[var(--fs-safe-soft)] text-[var(--fs-safe)]',
    badgeTone: 'bg-[var(--fs-safe-soft)] text-[var(--fs-safe-ink)]',
  },
};

export function QuickSampleStrip({ onSelectPreset, disabled, compact = false }: QuickSampleStripProps) {
  return (
    <section aria-label="Thử nhanh dữ liệu mẫu" className="mt-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-[var(--fs-ink-muted)]">
          Chưa sẵn ảnh thật? Chạm thử nhanh 4 kịch bản phổ biến tại Việt Nam:
        </p>
      </div>
      <div className={`mt-2.5 grid gap-2.5 ${compact ? 'grid-cols-1' : 'sm:grid-cols-2'}`}>
        {DEMO_PRESETS.map((preset) => {
          const visual = PRESET_VISUAL[preset.id] ?? PRESET_VISUAL['shipper-4m-vneid'];
          const Icon = visual.icon;
          return (
            <button
              key={preset.id}
              type="button"
              disabled={disabled}
              onClick={() => onSelectPreset(preset)}
              className="zen-card zen-card-interactive pressable zen-focus group flex items-start gap-3 p-3.5 text-left disabled:opacity-50"
            >
              <span
                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${visual.tone}`}
                aria-hidden="true"
              >
                <Icon className="h-4 w-4" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2">
                  <span className={`inline-block rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${visual.badgeTone}`}>
                    {preset.badge}
                  </span>
                  <ArrowUpRight
                    className="h-3.5 w-3.5 shrink-0 text-[var(--fs-ink-subtle)] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--fs-ink-strong)]"
                    aria-hidden="true"
                  />
                </span>
                <span className="mt-1.5 block text-[13.5px] font-semibold leading-snug tracking-[-0.015em] text-[var(--fs-ink-strong)]">
                  {preset.label}
                </span>
                <span className="mt-0.5 block text-xs leading-relaxed text-[var(--fs-ink-muted)]">
                  {preset.subtitle}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
