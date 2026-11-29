import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { CommunityPost } from '@/shared/types';
import { getAwarenessQuiz } from '@/lib/awareness';
import { pickTrendingPost, TRENDING_WINDOW_DAYS } from '@/lib/community/trending';

const makePost = (overrides: Partial<CommunityPost>): CommunityPost => ({
  id: 'post-1',
  title: 'Cảnh báo giả danh công an',
  body: 'Nội dung cảnh báo đã che thông tin.',
  typology: 'AUTHORITY_IMPERSONATION',
  clusterKey: 'cluster-secret',
  sourceVerdictId: 'vrd-secret',
  authorDeviceHash: 'device-secret',
  status: 'VERIFIED',
  aiFlags: [],
  reportCount: 0,
  commentCount: 0,
  isSeed: false,
  createdAt: '2026-11-28T00:00:00.000Z',
  ...overrides,
});

describe('pickTrendingPost — "Chiêu mới tuần này" cho trang Tự vệ', () => {
  it('uses a 7-day window', () => {
    expect(TRENDING_WINDOW_DAYS).toBe(7);
  });

  it('returns null when there is no candidate or no VERIFIED post', () => {
    expect(pickTrendingPost([])).toBeNull();
    expect(pickTrendingPost([makePost({ status: 'UNVERIFIED', reportCount: 40 })])).toBeNull();
    expect(pickTrendingPost([makePost({ status: 'PENDING_REVIEW', reportCount: 40 })])).toBeNull();
  });

  it('picks the VERIFIED post with the highest reportCount', () => {
    const low = makePost({ id: 'low', reportCount: 3 });
    const high = makePost({ id: 'high', reportCount: 12 });
    const unverified = makePost({ id: 'unverified', status: 'UNVERIFIED', reportCount: 99 });

    const picked = pickTrendingPost([low, unverified, high]);
    expect(picked?.id).toBe('high');
    expect(picked?.reportCount).toBe(12);
  });

  it('breaks reportCount ties by the newest createdAt', () => {
    const older = makePost({ id: 'older', reportCount: 5, createdAt: '2026-11-25T00:00:00.000Z' });
    const newer = makePost({ id: 'newer', reportCount: 5, createdAt: '2026-11-27T00:00:00.000Z' });

    expect(pickTrendingPost([older, newer])?.id).toBe('newer');
    expect(pickTrendingPost([newer, older])?.id).toBe('newer');
  });

  it('exposes only public fields (no clusterKey, sourceVerdictId, authorDeviceHash)', () => {
    const picked = pickTrendingPost([
      makePost({ id: 'pub', reportCount: 9, maskedAccount: '****1234', isSeed: true }),
    ]);

    expect(picked).not.toBeNull();
    expect(picked).toEqual({
      id: 'pub',
      title: 'Cảnh báo giả danh công an',
      body: 'Nội dung cảnh báo đã che thông tin.',
      typology: 'AUTHORITY_IMPERSONATION',
      maskedAccount: '****1234',
      reportCount: 9,
      commentCount: 0,
      isSeed: true,
      createdAt: '2026-11-28T00:00:00.000Z',
    });
    expect(picked).not.toHaveProperty('clusterKey');
    expect(picked).not.toHaveProperty('sourceVerdictId');
    expect(picked).not.toHaveProperty('authorDeviceHash');
  });
});

describe('Trang /tu-ve (Task 14A)', () => {
  const src = readFileSync(join(process.cwd(), 'src/app/(consumer)/tu-ve/page.tsx'), 'utf8');

  it('renders the RecoveryPlan card first, before the "Nhận biết" section', () => {
    const recoveryIdx = src.indexOf('<RecoveryPlan');
    // Chỉ xét phần JSX của TuVePage (return cuối cùng trong file).
    const awarenessIdx = src.indexOf('Nhận biết', src.lastIndexOf('return ('));
    expect(recoveryIdx).toBeGreaterThan(-1);
    expect(awarenessIdx).toBeGreaterThan(-1);
    expect(recoveryIdx).toBeLessThan(awarenessIdx);
  });

  it('has the "Nhận biết" area with weekly scam, safe charity, lessons and the 5-question quiz', () => {
    expect(src).toContain('Nhận biết');
    expect(src).toContain('Chiêu mới tuần này');
    expect(src).toContain('Quyên góp an toàn');
    expect(src).toContain('Thử sức: 5 câu hỏi');
    expect(src).toContain('<AwarenessQuiz');
  });

  it('reads trending posts server-side from listCandidates and keeps only public fields', () => {
    expect(src).toContain('getServerRepos');
    expect(src).toContain('listCandidates');
    expect(src).toContain('pickTrendingPost');
  });

  it('links the weekly scam card to the post detail page and the charity card to the check flow', () => {
    expect(src).toMatch(/href=\{`\/bai\/\$\{[^}]+\}`\}|href="\/bai\//);
    expect(src).toContain('href="/kiem-tra"');
  });

  it('keeps tap targets and body text at accessible sizes', () => {
    expect(src).toContain('min-h-[48px]');
    expect(src).not.toMatch(/text-(xs|sm)\b/);
  });
});

describe('AwarenessQuiz — quiz tương tác 5 câu', () => {
  const src = readFileSync(join(process.cwd(), 'src/components/community/AwarenessQuiz.tsx'), 'utf8');

  it('is a client component with per-question answer state', () => {
    expect(src).toContain("'use client'");
    expect(src).toContain('useState');
  });

  it('shows right/wrong feedback and the explanation after picking an answer', () => {
    expect(src).toContain('Đúng');
    expect(src).toContain('Chưa đúng');
    expect(src).toContain('explain');
  });

  it('keeps tap targets at least 48px', () => {
    expect(src).toContain('min-h-[48px]');
  });
});

describe('data/awareness.json quiz (phục vụ "Thử sức: 5 câu hỏi")', () => {
  it('has exactly 5 questions, each with one valid correct answer', () => {
    const quiz = getAwarenessQuiz();
    expect(quiz).toHaveLength(5);
    for (const question of quiz) {
      expect(Number.isInteger(question.correctIndex)).toBe(true);
      expect(question.correctIndex).toBeGreaterThanOrEqual(0);
      expect(question.correctIndex).toBeLessThan(question.options.length);
    }
  });
});
