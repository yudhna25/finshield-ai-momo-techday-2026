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
  'fake-bill-8m5': { label: 'Nguy hiểm', tone: 'bg-[var(--fs-danger-soft)] text-[var(--fs-danger-ink)]' },
  'marketplace-cheap-deposit': { label: 'Cảnh giác', tone: 'bg-[var(--fs-warn-soft)] text-[var(--fs-warn-ink)]' },
  'clean-lunch-250k': { label: 'Bình thường', tone: 'bg-[var(--fs-safe-soft)] text-[var(--fs-safe-ink)]' },
};

/**
 * Cột "độ nổi" minh hoạ cho từng vật chứng mẫu (cố định theo mockup home.html, chỉ trang trí — aria-hidden).
 * Mỗi cột: [chiều cao %, tông] với tông d = nguy hiểm, l = chanh (vết lộ), u = tím UV, '' = nền.
 */
const RELIEF_BARS: Record<string, Array<[number, '' | 'd' | 'l' | 'u']>> = {
  'shipper-4m-vneid': [[20, ''], [35, ''], [90, 'd'], [100, 'd'], [70, 'l'], [40, 'u'], [25, ''], [60, 'l']],
  'quishing-qr': [[30, ''], [85, 'd'], [95, 'd'], [45, 'u'], [20, ''], [15, ''], [55, 'l'], [20, '']],
  'fake-bill-8m5': [[15, ''], [20, ''], [70, 'l'], [100, 'd'], [75, 'l'], [15, ''], [35, 'u'], [15, '']],
  'marketplace-cheap-deposit': [[25, ''], [45, 'u'], [65, 'l'], [40, 'u'], [20, ''], [55, 'l'], [15, ''], [20, '']],
  'clean-lunch-250k': [[12, ''], [15, ''], [10, ''], [14, ''], [12, ''], [10, ''], [13, ''], [11, '']],
};

const BAR_TONE: Record<string, string> = {
  '': 'bg-[var(--fs-border-strong)]',
  d: 'bg-[var(--fs-danger)]',
  l: 'bg-[var(--fs-brand)]',
  u: 'bg-[var(--fs-uv)]',
};

/** Tên & mô tả mẫu bằng lời thường (dữ liệu gốc trong extra-presets / shared giữ nguyên). */
const PLAIN_SAMPLE: Record<string, { label: string; subtitle: string }> = {
  'shipper-4m-vneid': { label: 'Giả shipper / tổng đài: “hủy gói 4 triệu”', subtitle: 'Ép chuyển tiền gấp trong lúc bạn đang nghe máy người lạ' },
  'quishing-qr': { label: 'Mã QR giả dán đè, dẫn tới app VNeID giả', subtitle: 'Quét mã là bị dẫn đi tải file cài đặt giả mạo dịch vụ công' },
  'fake-bill-8m5': { label: 'Bill chuyển khoản 8,5 triệu bị chỉnh sửa', subtitle: 'Số tiền trên ảnh bill đã bị sửa bằng Photoshop' },
  'clean-lunch-250k': { label: 'Chuyển 250.000đ tiền ăn trưa', subtitle: 'Ví dụ một giao dịch bình thường hằng ngày' },
  'marketplace-cheap-deposit': { label: 'Rao bán điện thoại rẻ bất thường, ép đặt cọc', subtitle: 'Giảm 75%, không cho kiểm hàng, ép nhắn Zalo riêng để chuyển cọc trước' },
};

/** Danh sách tình huống mẫu (dữ liệu giả lập): bấm một dòng để kiểm tra ngay. */
export function QuickSampleStrip({ onSelectPreset, disabled, compact = false }: QuickSampleStripProps) {
  const presets = CONSUMER_DEMO_PRESETS;
  return (
    <section aria-labelledby="samples-h" className={compact ? '' : 'mt-4'}>
      <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[var(--fs-border-strong)] pb-3">
        <h2 id="samples-h" className="fs-heading text-[clamp(19px,1.7vw,24px)] text-[var(--fs-ink-strong)]">
          {compact ? 'Hoặc thử một tình huống mẫu' : `Chưa có gì để kiểm tra? Thử ${presets.length} tình huống mẫu`}
        </h2>
        <span className="text-[13.5px] text-[var(--fs-ink-muted)]">Tình huống lừa đảo hay gặp ở Việt Nam · dữ liệu giả lập</span>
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
                className={`zen-focus group grid w-full grid-cols-[34px_1fr_auto] items-center gap-4 border-b border-[var(--fs-border-pale)] py-4 text-left hover:bg-[var(--fs-uv-soft)] disabled:opacity-50 sm:grid-cols-[40px_1fr_auto_auto] ${
                  compact ? '' : 'lg:grid-cols-[56px_1fr_180px_130px_110px]'
                }`}
              >
                <span className="fs-num text-[14px] font-bold text-[var(--fs-ink-muted)]">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="min-w-0">
                  <span className="block text-[16.5px] font-semibold leading-snug text-[var(--fs-ink-strong)]">{PLAIN_SAMPLE[preset.id]?.label ?? preset.label}</span>
                  <span className="mt-0.5 block text-[14.5px] leading-relaxed text-[var(--fs-ink-muted)]">{PLAIN_SAMPLE[preset.id]?.subtitle ?? preset.subtitle}</span>
                </span>
                {!compact && RELIEF_BARS[preset.id] && (
                  <span className="hidden h-9 items-end gap-[4px] lg:flex" aria-hidden="true">
                    {RELIEF_BARS[preset.id].map(([h, tone], i) => (
                      <i key={i} className={`w-3 rounded-[2px] ${BAR_TONE[tone]}`} style={{ height: `${h}%` }} />
                    ))}
                  </span>
                )}
                {expected && (
                  <span className={`inline-flex h-7 items-center justify-self-start whitespace-nowrap rounded-full px-3 text-[12.5px] font-bold ${expected.tone}`}>
                    {expected.label}
                  </span>
                )}
                <span className="hidden justify-self-end whitespace-nowrap text-[14.5px] font-semibold text-[var(--fs-brand-ink)] sm:inline">
                  Thử ngay →
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
