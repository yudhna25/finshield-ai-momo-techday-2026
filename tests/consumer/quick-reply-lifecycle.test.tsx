import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { QuickReplies } from '@/components/community/QuickReplies';
import { addComment, CommunityApiError } from '@/components/community/community-client';

const lifecycle = vi.hoisted(() => ({ cleanup: undefined as undefined | (() => void) }));
vi.mock('react', async (original) => {
  const actual = await original<typeof import('react')>();
  return { ...actual, useRef: (value: unknown) => ({ current: value }),
    useState: (value: unknown) => [value, () => {}],
    useEffect: (effect: () => (() => void) | undefined) => { lifecycle.cleanup = effect(); } };
});
vi.mock('@/components/community/community-client', async (original) => ({
  ...await original<typeof import('@/components/community/community-client')>(), addComment: vi.fn(),
}));
function clickFirst(node: unknown): boolean {
  if (Array.isArray(node)) return node.some(clickFirst);
  if (!node || typeof node !== 'object' || !('props' in node)) return false;
  const { props } = node as React.ReactElement<{ onClick?: () => void; children?: unknown }>;
  if (props.onClick) { props.onClick(); return true; }
  return clickFirst(props.children);
}
const settle = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };
afterEach(() => { lifecycle.cleanup?.(); lifecycle.cleanup = undefined; vi.clearAllMocks(); });

it('notifies the active page about quick-reply moderation 404 only', async () => {
  const onUnavailable = vi.fn(); const onSent = vi.fn(); const onError = vi.fn();
  vi.mocked(addComment).mockRejectedValueOnce(new CommunityApiError(404, 'Hidden'));
  clickFirst(QuickReplies({ postId: 'post', onUnavailable, onSent }));
  await settle();
  expect(onUnavailable).toHaveBeenCalledTimes(1);
  expect(onSent).not.toHaveBeenCalled();
  vi.mocked(addComment).mockRejectedValueOnce(new Error('offline'));
  clickFirst(QuickReplies({ postId: 'post', onUnavailable, onSent, onError })); await settle();
  expect(onUnavailable).toHaveBeenCalledTimes(1);
  expect(onError).toHaveBeenCalledTimes(1);
});

it('ignores quick-reply callbacks after the component unmounts', async () => {
  const onSent = vi.fn(); const onUnavailable = vi.fn();
  let resolve!: (value: Awaited<ReturnType<typeof addComment>>) => void;
  vi.mocked(addComment).mockImplementationOnce(() => new Promise((yes) => { resolve = yes; }));
  clickFirst(QuickReplies({ postId: 'old-post', onSent, onUnavailable }));
  lifecycle.cleanup?.();
  resolve({ id: 'comment', postId: 'old-post', quickReply: 'THANKS', status: 'VISIBLE', createdAt: '2026-11-29' });
  await settle();
  expect(onSent).not.toHaveBeenCalled();
  expect(onUnavailable).not.toHaveBeenCalled();
});
