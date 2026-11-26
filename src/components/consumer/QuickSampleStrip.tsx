'use client';

import React from 'react';
import { DEMO_PRESETS } from '@/shared/mocks';
import type { DemoPreset } from '@/shared/types';

interface QuickSampleStripProps {
  onSelectPreset: (preset: DemoPreset) => void;
  disabled?: boolean;
}

export function QuickSampleStrip({ onSelectPreset, disabled }: QuickSampleStripProps) {
  return (
    <section aria-label="Thử nhanh dữ liệu mẫu" className="mt-4">
      <p className="text-xs font-medium text-slate-500">
        Chưa có nội dung thật? Thử nhanh 4 tình huống phổ biến tại Việt Nam:
      </p>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {DEMO_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            disabled={disabled}
            onClick={() => onSelectPreset(preset)}
            className="group rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left transition hover:border-slate-300 hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span className="block text-sm font-semibold text-slate-800 group-hover:text-slate-950">
              {preset.label}
            </span>
            <span className="mt-0.5 block text-xs text-slate-500">{preset.subtitle}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
