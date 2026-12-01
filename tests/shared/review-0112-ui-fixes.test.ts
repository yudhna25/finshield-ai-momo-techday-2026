import React from 'react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BottomNav } from '@/components/shared/BottomNav';
import { COMMUNITY_IMAGES_MAX, COMMUNITY_IMAGES_TOTAL_CHARS } from '@/shared/constants';
import { CommunityPostSchema } from '@/shared/schemas';

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const base = { deviceId: 'dev-12345678-abcd', title: 'Tiêu đề', body: 'Nội dung', typology: 'FAKE_RECEIPT' };
const jpeg = (chars: number) => `data:image/jpeg;base64,${'A'.repeat(chars)}`;

describe('Sửa lỗi UI 01/12 chiều', () => {
  it('tour popover renders into body with fixed coordinates, not inside the clipped rail', () => {
    const src = read('src/components/shared/JudgeTourPopover.tsx');
    expect(src).toContain('createPortal(');
    expect(src).toContain('document.body');
    expect(src).not.toContain('sm:absolute');
  });

  it('navbar is flat edge to edge and inactive tabs use an opaque colour', () => {
    const html = renderToStaticMarkup(React.createElement(BottomNav, { mode: 'user', pathname: '/', onOpenQr: () => {} }));
    expect(html).not.toContain('rounded-t-');
    expect(html).toContain('text-[var(--fs-nav-dim)]');
    expect(read('src/app/globals.css')).toContain('--fs-nav-dim: color-mix(in srgb, var(--fs-ink-strong) 52%, var(--fs-surface))');
  });

  it('a post takes up to 30 images within the total request budget', () => {
    expect(COMMUNITY_IMAGES_MAX).toBe(30);
    const each = Math.floor(COMMUNITY_IMAGES_TOTAL_CHARS / 30) - 30;
    expect(CommunityPostSchema.safeParse({ ...base, images: Array(30).fill(jpeg(each)) }).success).toBe(true);
    expect(CommunityPostSchema.safeParse({ ...base, images: Array(31).fill(jpeg(100)) }).success).toBe(false);
    expect(CommunityPostSchema.safeParse({ ...base, images: Array(30).fill(jpeg(each + 4000)) }).success).toBe(false);
    expect(read('supabase/migrations/007_community_images_30.sql')).toContain('BETWEEN 0 AND 29');
  });

  it('post images are not cropped and the action row does not wrap', () => {
    const card = read('src/components/community/PostCard.tsx');
    expect(card).not.toContain('object-cover');
    expect(card).toContain('object-contain');
    expect(card).toContain('-ml-1.5 mt-2 flex items-center');
    expect(card).not.toContain('flex flex-wrap items-center gap-1">');
  });
});
