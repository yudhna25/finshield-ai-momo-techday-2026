import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { AISummarySlot } from '@/components/community/AISummarySlot';
import { fetchComments, fetchPostSummary } from '@/components/community/community-client';

afterEach(() => vi.unstubAllGlobals());

it('renders nothing for an unavailable summary', () => {
  expect(renderToStaticMarkup(<AISummarySlot />)).toBe('');
  expect(renderToStaticMarkup(<AISummarySlot summary="" />)).toBe('');
});

it('labels static summary copy at readable sizes and rejects arbitrary text', () => {
  const html = renderToStaticMarkup(<AISummarySlot summary="Thảo luận nhắc đến những trải nghiệm tương tự." />);
  expect(html).toContain('AI tóm tắt');
  expect(html).toContain('Mọi người đang nói gì');
  expect(html).not.toContain('<a ');
  expect(html.match(/text-base/g)).toHaveLength(2);
  expect(html).not.toMatch(/text-\[(?:12|13|14|15)px\]/);
  expect(renderToStaticMarkup(<AISummarySlot summary={'Nguyễn Văn Mẫu: gọi 4321 <a href="//[2001:db8::1]">giúp</a>'} />)).toBe('');
});

it('fetches comments and summary through separate endpoints', async () => {
  const fetch = vi.fn(async (url: string) => Response.json(url.endsWith('/summary') ? { summary: 'Thảo luận nhắc đến những trải nghiệm tương tự.' } : {
    comments: [{ id: 'comment', postId: 'post', body: 'Hãy kiểm tra.', status: 'VISIBLE', createdAt: '2026-11-29' }],
  }));
  vi.stubGlobal('fetch', fetch);
  expect(await fetchPostSummary('post')).toBe('Thảo luận nhắc đến những trải nghiệm tương tự.');
  expect(await fetchComments('post')).toHaveLength(1);
  expect(fetch.mock.calls.map(([url]) => url)).toEqual(['/api/community/posts/post/summary', '/api/community/posts/post/comments']);
});

it('omits missing or malformed summaries so the slot can stay hidden', async () => {
  for (const summary of [undefined, null, {}, '', '   ', 'Nguyễn Văn Mẫu gọi 4321']) {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ comments: [], summary })));
    expect(await fetchPostSummary('post')).toBeUndefined();
  }
});
