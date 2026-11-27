'use client';

import React from 'react';
import type { DemoPreset } from '@/shared/types';
import { CONSUMER_DEMO_PRESETS } from './extra-presets';

interface QuickSampleStripProps {
  onSelectPreset: (preset: DemoPreset) => void;
  disabled?: boolean;
  compact?: boolean;
}

/** Mức dự kiến của từng vật chứng mẫu (chỉ để gợi ý trước khi soi; kết quả thật do 4 tầng quyết định). */
const EXPECTED: Record<string, { label: string; tone: string }> = {
  'shipper-4m-vneid': { label: 'Nguy hiểm', tone: 'bg-[var(--fs-danger-soft)] text-[var(--fs-danger-ink)]' },
  'quishing-qr': { label: 'Nguy hiểm', tone: 'bg-[var(--fs-danger-soft)] text-[var(--fs-danger-ink)]' },
  'fake-bill-8m5': { label: 'Rủi ro cao', tone: 'bg-[var(--fs-danger-soft)] text-[var(--fs-danger-ink)]' },
  'marketplace-cheap-deposit': { label: 'Cảnh giác', tone: 'bg-[var(--fs-warn-soft)] text-[var(--fs-warn-ink)]' },
  'clean-lunch-250k': { label: 'An toàn', tone: 'bg-[var(--fs-safe-soft)] text-[var(--fs-safe-ink)]' },
};

/** Sổ ghi vật chứng mẫu (dữ liệu hư cấu): bấm một dòng để soi ngay. */
export function QuickSampleStrip({ onSelectPreset, disabled, compact = false }: QuickSampleStripProps) {
  const presets = CONSUMER_DEMO_PRESETS;
  return (
    <section aria-labelledby="samples-h" className={compact ? '' : 'mt-4'}>
      <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[var(--fs-border-strong)] pb-3">
        <h2 id="samples-h" className="fs-heading text-[clamp(19px,1.7vw,24px)] text-[var(--fs-ink-strong)]">
          {compact ? 'Hoặc soi một vật chứng mẫu' : `Chưa có ảnh thật? Soi thử ${presets.length} vật chứng mẫu`}
        </h2>
        <span className="text-[13.5px] text-[var(--fs-ink-muted)]">Kịch bản phổ biến tại Việt Nam · dữ liệu hư cấu</span>
      </div>
      <ul>
        {presets.map((preset, index) => {
          const expected = EXPECTED[preset.id];
          return (
            <li key={preset.id}>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onSelectPreset(preset)}
                className="zen-focus group grid w-full grid-cols-[34px_1fr_auto] items-center gap-4 border-b border-[var(--fs-border-pale)] py-4 text-left hover:bg-[var(--fs-uv-soft)] disabled:opacity-50 sm:grid-cols-[40px_1fr_auto_auto]"
              >
                <span className="fs-num text-[14px] font-bold text-[var(--fs-ink-muted)]">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="min-w-0">
                  <span className="block text-[16.5px] font-semibold leading-snug text-[var(--fs-ink-strong)]">{preset.label}</span>
                  <span className="mt-0.5 block text-[14.5px] leading-relaxed text-[var(--fs-ink-muted)]">{preset.subtitle}</span>
                </span>
                {expected && (
                  <span className={`inline-flex h-7 items-center whitespace-nowrap rounded-full px-3 text-[12.5px] font-bold ${expected.tone}`}>
                    {expected.label}
                  </span>
                )}
                <span className="hidden whitespace-nowrap text-[14.5px] font-semibold text-[var(--fs-brand-ink)] sm:inline">
                  Soi mẫu →
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
