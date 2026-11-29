import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  AI_SUMMARY_LABEL,
  AGREE_LABEL,
  COMPOSER_PLACEHOLDER,
  EMPTY_FEED_TEXT,
  QUICK_REPLY_LABEL,
  REJECT_REASON_LABEL,
  SEED_LABEL,
  STATUS_LABEL,
} from '@/components/community/community-copy';
import { buildCommunityDraft } from '@/components/community/draft-from-verdict';
import { FeedList } from '@/components/community/FeedList';
import { PostCard } from '@/components/community/PostCard';
import { PostComposerSheet } from '@/components/community/PostComposerSheet';
import { QuickReplies } from '@/components/community/QuickReplies';
import type { CommunityFeedPost } from '@/components/community/community-client';
import { fetchFeed, fetchPost, reportPost, DuplicateReportError } from '@/components/community/community-client';
import { consumeComposerPrefill } from '@/components/community/composer-prefill';

const noop = () => undefined;

function seedPost(overrides: Partial<CommunityFeedPost> = {}): CommunityFeedPost {
  return {
    id: 'post-1',
    title: 'Cảnh báo bill giả',
    body: 'Shipper hỏi tiền cọc rồi biến mất.',
    typology: 'URGENCY_IMPERSONATION',
    status: 'UNVERIFIED',
    aiFlags: [],
    reportCount: 3,
    commentCount: 2,
    isSeed: true,
    createdAt: '2026-11-29T08:00:00.000Z',
    ...overrides,
  };
}

describe('community-copy: nhãn và câu chữ cố định của bảng tin', () => {
  it('maps status labels exactly', () => {
    expect(STATUS_LABEL).toEqual({
      UNVERIFIED: 'Chưa xác minh',
      VERIFIED: 'Đã xác minh',
      PENDING_REVIEW: 'Chờ duyệt',
      REJECTED: 'Bị từ chối',
      HIDDEN: 'Đã ẩn',
    });
  });

  it('maps quick reply labels exactly', () => {
    expect(QUICK_REPLY_LABEL).toEqual({
      SAME_CALL: 'Tôi cũng bị gọi y hệt',
      SAME_MESSAGE: 'Tôi cũng nhận tin nhắn này',
      ALMOST_LOST: 'Tôi suýt mất tiền',
      LOST_MONEY: 'Tôi đã mất tiền',
      THANKS: 'Cảm ơn đã cảnh báo',
    });
  });

  it('maps reject reason labels and fixed copy', () => {
    expect(REJECT_REASON_LABEL).toEqual({
      NO_EVIDENCE: 'Thiếu bằng chứng',
      PERSONAL_DATA: 'Còn thông tin cá nhân',
      NOT_SCAM: 'Không phải lừa đảo',
      DUPLICATE: 'Trùng với bài khác',
    });
    expect(SEED_LABEL).toBe('Bài mẫu');
    expect(COMPOSER_PLACEHOLDER).toBe('Bạn vừa gặp chiêu lừa nào? Đăng cảnh báo…');
    expect(EMPTY_FEED_TEXT).toBe('Chưa có cảnh báo nào. Hãy là người đầu tiên cảnh báo cộng đồng.');
  });

  it('keeps every user-facing label free of technical jargon', () => {
    const JARGON = /\b(ELA|EXIF|HMAC|PII|COERCION|URGENCY|ISOLATION|isOnSuspiciousCall|CRC|Typosquatting|BASE-[A-Z]+-\d+)\b/;
    const allText = [
      ...Object.values(STATUS_LABEL),
      ...Object.values(QUICK_REPLY_LABEL),
      ...Object.values(REJECT_REASON_LABEL),
      SEED_LABEL,
      COMPOSER_PLACEHOLDER,
      EMPTY_FEED_TEXT,
      AGREE_LABEL,
      AI_SUMMARY_LABEL,
    ];
    for (const text of allText) {
      expect(text).not.toMatch(JARGON);
    }
  });
});

describe('PostCard', () => {
  it('shows the complete body and a page heading in detail mode', () => {
    const body = 'Một lời cảnh báo. '.repeat(45) + 'Chi tiết cuối bài cần được đọc.';
    const html = renderToStaticMarkup(React.createElement(PostCard, {
      post: seedPost({ body }), agreed: false, detail: true,
    }));
    expect(html).toContain('Chi tiết cuối bài cần được đọc.');
    expect(html).toContain('<h1');
  });

  it('explains why the author’s post was rejected', () => {
    const html = renderToStaticMarkup(React.createElement(PostCard, {
      post: seedPost({ status: 'REJECTED', rejectReason: 'NO_EVIDENCE' }), agreed: false,
    }));
    expect(html).toContain(REJECT_REASON_LABEL.NO_EVIDENCE);
  });
  it('renders the seed label when the post is a seed sample', () => {
    const html = renderToStaticMarkup(
      React.createElement(PostCard, { post: seedPost(), agreed: false, onAgree: noop }),
    );
    expect(html).toContain(SEED_LABEL);
  });

  it('does not render the seed label for a real post and shows its status', () => {
    const html = renderToStaticMarkup(
      React.createElement(PostCard, {
        post: seedPost({ isSeed: false, status: 'VERIFIED' }),
        agreed: false,
        onAgree: noop,
      }),
    );
    expect(html).not.toContain(SEED_LABEL);
    expect(html).toContain('Đã xác minh');
  });
});

describe('PostComposerSheet', () => {
  it('enforces the 120/1000 character limits client-side', () => {
    const html = renderToStaticMarkup(
      React.createElement(PostComposerSheet, { open: true, onClose: noop }),
    );
    expect(html).toMatch(/maxlength="120"/i);
    expect(html).toMatch(/maxlength="1000"/i);
    expect(html).toContain(COMPOSER_PLACEHOLDER);
  });
});

it('disables quick replies when the post is not public', () => {
  const html = renderToStaticMarkup(React.createElement(QuickReplies, { postId: 'post-1', disabled: true }));
  expect((html.match(/disabled=""/g) ?? []).length).toBe(5);
});

describe('FeedList', () => {
  it('renders the empty-state text when there are no posts', () => {
    const html = renderToStaticMarkup(
      React.createElement(FeedList, { posts: [], loading: false, onCompose: noop }),
    );
    expect(html).toContain(EMPTY_FEED_TEXT);
  });
});

describe('buildCommunityDraft', () => {
  const verdict = {
    verdictId: 'vrd-abcd1234',
    riskScore: 82,
    riskLevel: 'HIGH' as const,
    typology: 'URGENCY_IMPERSONATION' as const,
    headline: 'Shipper hối chuyển khoản gấp',
    plainAdviceVi: 'Đừng chuyển tiền khi chưa tự kiểm tra.',
    recommendedAction: 'BLOCK_RECOMMENDED' as const,
    matchedPolicyIds: [],
    signals: [],
    piiRedactedPreview: 'Shipper gọi từ số 0912.345.678 và hối chuyển 2.000.000đ vào tài khoản 1903 6543 2109 88.',
    telemetry: {
      fastFilterMs: 12,
      totalMs: 3000,
      modelUsed: 'deepseek-flash',
      estimatedCostVnd: 11,
      fallbackUsed: false,
    },
  };

  it('drafts plain copy without full phone or account numbers', () => {
    const draft = buildCommunityDraft(verdict);
    expect(draft.title.length).toBeLessThanOrEqual(120);
    expect(draft.body.length).toBeLessThanOrEqual(1000);
    expect(draft.body).not.toMatch(/0912\.345\.678/);
    expect(draft.body).not.toMatch(/1903 6543 2109 88/);
    expect(draft.body).not.toMatch(/\d[\d .\-]{6,}\d/);
  });

  it('masks and simplifies every verdict field, including advice', () => {
    const draft = buildCommunityDraft({ ...verdict,
      headline: 'ELA phát hiện 0912.345.678',
      plainAdviceVi: 'Đừng gửi vào STK 1903 6543 2109 88. Gọi +84 (912) 345 678.',
    });
    expect(JSON.stringify(draft)).not.toMatch(/ELA|STK|1903 6543 2109 88|912\) 345 678/);
  });
});

describe('composer handoff', () => {
  function storage(value: string | null) {
    return { getItem: vi.fn(() => value), removeItem: vi.fn() };
  }

  it('consumes the recovery draft once and bounds its text', () => {
    const store = storage(JSON.stringify({ title: 'a'.repeat(130), body: 'b'.repeat(1100) }));
    expect(consumeComposerPrefill('?soan-canh-bao=1', store)).toEqual({ title: 'a'.repeat(120), body: 'b'.repeat(1000) });
    expect(store.getItem).toHaveBeenCalledWith('finshield:composer-prefill');
    expect(store.removeItem).toHaveBeenCalledWith('finshield:composer-prefill');
  });

  it('ignores absent query, corrupt drafts and unavailable storage', () => {
    const store = storage('{');
    expect(consumeComposerPrefill('', store)).toBeNull();
    expect(store.getItem).not.toHaveBeenCalled();
    expect(consumeComposerPrefill('?soan-canh-bao=1', store)).toBeNull();
    expect(consumeComposerPrefill('?soan-canh-bao=1', storage('{"title":1,"body":{}}'))).toBeNull();
    expect(consumeComposerPrefill('?soan-canh-bao=1', {
      getItem: () => { throw new Error('blocked'); }, removeItem: vi.fn(),
    })).toBeNull();
  });

  it('connects the home feed and result action to the draft handoff', () => {
    const home = readFileSync('src/app/(consumer)/page.tsx', 'utf8');
    const check = readFileSync('src/app/(consumer)/kiem-tra/page.tsx', 'utf8');
    expect(home).toContain('consumeComposerPrefill');
    expect(home).toContain('<FeedList');
    expect(home).toContain('<OnboardingGroupSheet');
    expect(check).toContain('Đăng cảnh báo cho cộng đồng');
    expect(check).toContain('buildCommunityDraft');
    expect(check).toContain('/?soan-canh-bao=1');
  });
});

describe('community API client contract', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('posts the profile to the feed and sends device identity in GET headers', async () => {
    const request = vi.fn().mockResolvedValueOnce(Response.json({ posts: [seedPost()] }))
      .mockResolvedValueOnce(Response.json({ post: seedPost() }));
    vi.stubGlobal('fetch', request);
    expect(await fetchFeed()).toHaveLength(1);
    const [url, init] = request.mock.calls[0];
    expect(url).toBe('/api/community/feed');
    expect(init.method).toBe('POST');
    const body = JSON.parse(init.body);
    expect(body).toMatchObject({ interests: [], seen: [] });
    await fetchPost('post-1');
    expect(request.mock.calls[1][1].headers['x-finshield-device']).toBe(body.deviceId);
  });

  it('propagates a duplicate agree so the UI can undo its optimistic increment', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ error: 'Déjà vu' }, { status: 409 })));
    await expect(reportPost('post-1')).rejects.toBeInstanceOf(DuplicateReportError);
  });
});
