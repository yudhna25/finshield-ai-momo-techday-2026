import React from 'react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { OnboardingGroupSheet } from '@/components/community/OnboardingGroupSheet';
import { CoolingOffStatus } from '@/components/shield/CognitiveCoolingOffModal';

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('Bước 3 (review 01/12): flow lần đầu và màn kết quả', () => {
  it('first run asks the group, then whether the user needs urgent help; Có goes to Kiểm tra', () => {
    const html = renderToStaticMarkup(React.createElement(OnboardingGroupSheet, { open: true, onPick: () => {} }));
    expect(html).toContain('Bạn thuộc nhóm nào?');
    const sheet = read('src/components/community/OnboardingGroupSheet.tsx');
    expect(sheet).toContain('Bạn đang cần giúp gấp?');
    expect(sheet).toContain('Có, kiểm tra ngay');
    expect(sheet).toContain('Không, xem bảng tin');
    const home = read('src/app/(consumer)/page.tsx');
    expect(home).toContain("if (urgent) router.push('/kiem-tra')");
  });

  it('the sticky result bar offers only Stop and Continue; after Stop it shows next steps with the sourced 113', () => {
    const bar = renderToStaticMarkup(React.createElement(CoolingOffStatus, { onOpen: () => {}, onStop: () => {} }));
    expect(bar).toContain('Dừng chuyển');
    expect(bar).toContain('Tiếp tục chuyển');
    expect(bar).not.toContain('Nhờ người thân xem giúp');
    expect(bar).not.toContain('Báo cáo lừa đảo');
    const stopped = renderToStaticMarkup(React.createElement(CoolingOffStatus, { outcome: 'stopped', onOpen: () => {} }));
    expect(stopped).toContain('href="tel:113"');
    expect(stopped).toContain('href="/tu-ve"');
  });

  it('bottom nav always shows text labels and the brake copy scales with Dễ đọc (rem, 48px answers)', () => {
    expect(read('src/components/shared/BottomNav.tsx')).not.toContain("'hidden whitespace-nowrap");
    const brake = read('src/components/shield/CognitiveCoolingOffModal.tsx');
    expect(brake).not.toMatch(/text-\[1[3-6](\.5)?px\]/);
    expect(brake).toContain('min-h-[48px] rounded-full');
  });

  it('prevents Array.map index bug in PostComposerSheet image compression and black-on-black active Easy-Read button', () => {
    const composer = read('src/components/community/PostComposerSheet.tsx');
    expect(composer).not.toContain('picked.map(toJpegDataUrl)');
    expect(composer).toContain('picked.map((file) => toJpegDataUrl(file))');
    const navPanel = read('src/components/shared/NavPanel.tsx');
    expect(navPanel).toContain("easyRead ? 'border-transparent bg-[var(--fs-ink-strong)] text-[var(--fs-canvas)]");
    expect(navPanel).not.toContain('${square} ${easyRead');
  });
});
