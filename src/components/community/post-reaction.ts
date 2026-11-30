'use client';

import { useEffect, useRef, useState } from 'react';
import { DuplicateReportError, reportPost, unreportPost } from './community-client';

/**
 * Đồng tình / Đăng lại (30/11): mỗi máy tối đa 1 lượt cho mỗi bài.
 * - Đồng tình: bật/tắt lượt đó.
 * - Đăng lại: cũng là lượt đó (chưa có thì cộng), kèm dòng "Bạn đã đăng lại"; bấm lại = huỷ và trừ lượt.
 * Trạng thái nhớ trên máy để tải lại trang vẫn đúng; máy chủ chỉ biết có lượt hay không.
 */
export type Reaction = 'none' | 'agreed' | 'reposted';

const KEY = 'finshield.reactions.v1';

function readAll(): Record<string, Reaction> {
  try { return JSON.parse(window.localStorage.getItem(KEY) ?? '{}') as Record<string, Reaction>; } catch { return {}; }
}
function save(postId: string, reaction: Reaction) {
  const all = readAll();
  if (reaction === 'none') delete all[postId]; else all[postId] = reaction;
  try { window.localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* bộ nhớ bị chặn */ }
}

const counted = (r: Reaction) => r !== 'none';

export function usePostReaction(postId: string, serverCount: number, onError?: (message: string) => void) {
  const [reaction, setReaction] = useState<Reaction>('none');
  const [count, setCount] = useState(serverCount);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  useEffect(() => { setReaction(readAll()[postId] ?? 'none'); }, [postId]);
  // Bài được tải lại từ máy chủ: lấy số mới.
  useEffect(() => { setCount(serverCount); }, [serverCount]);

  const change = (next: Reaction) => {
    if (busyRef.current || next === reaction) return;
    const prev = reaction;
    const delta = Number(counted(next)) - Number(counted(prev));
    setReaction(next);
    save(postId, next);
    if (delta === 0) return;
    const before = count;
    setCount(before + delta);
    busyRef.current = true;
    setBusy(true);
    (delta > 0 ? reportPost(postId) : unreportPost(postId))
      .then((fresh) => setCount(fresh))
      .catch((err: unknown) => {
        // 409: máy này đã có lượt từ trước (tab khác) — giữ trạng thái mới, bỏ +1 lạc quan.
        if (err instanceof DuplicateReportError) { setCount(before); return; }
        setCount(before);
        setReaction(prev);
        save(postId, prev);
        onError?.('Chưa lưu được. Bạn thử lại nhé.');
      })
      .finally(() => { busyRef.current = false; setBusy(false); });
  };

  return {
    reaction,
    count,
    busy,
    toggleAgree: () => change(reaction === 'none' ? 'agreed' : 'none'),
    toggleRepost: () => change(reaction === 'reposted' ? 'none' : 'reposted'),
  };
}
