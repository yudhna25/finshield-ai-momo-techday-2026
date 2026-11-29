import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { AISummarySlot } from '@/components/community/AISummarySlot';
import { fetchComments, fetchCommentsWithSummary } from '@/components/community/community-client';

afterEach(() => vi.unstubAllGlobals());

it('renders nothing for an unavailable summary', () => {
  expect(renderToStaticMarkup(<AISummarySlot />)).toBe('');
  expect(renderToStaticMarkup(<AISummarySlot summary="" />)).toBe('');
});

it('labels the summary and renders untrusted content as plain text at readable sizes', () => {
  const html = renderToStaticMarkup(<AISummarySlot summary={'Cẩn thận <a href="https://evil.example">trước khi chuyển tiền</a>.'} />);
  expect(html).toContain('AI tóm tắt');
  expect(html).toContain('Mọi người đang nói gì');
  expect(html).toContain('&lt;a');
  expect(html).not.toContain('<a ');
  expect(html.match(/text-base/g)).toHaveLength(2);
  expect(html).not.toMatch(/text-\[(?:12|13|14|15)px\]/);
});

it('carries the optional API summary while retaining the comments-only client contract', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({
    comments: [{ id: 'comment', postId: 'post', body: 'Hãy kiểm tra.', status: 'VISIBLE', createdAt: '2026-11-29' }],
    summary: 'Mọi người nhắc kiểm tra trước.',
  })));
  const result = await fetchCommentsWithSummary('post');
  expect(result.summary).toBe('Mọi người nhắc kiểm tra trước.');
  expect(result.comments).toHaveLength(1);
  expect(await fetchComments('post')).toEqual(result.comments);
});

it('omits missing or malformed summaries so the slot can stay hidden', async () => {
  for (const summary of [undefined, null, {}, '', '   ']) {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ comments: [], summary })));
    const result = await fetchCommentsWithSummary('post');
    expect(result.summary).toBeUndefined();
  }
});
