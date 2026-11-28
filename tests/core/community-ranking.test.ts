import { describe, expect, it } from 'vitest';
import { rankFeed } from '@/lib/community/ranking';
import type { CommunityPost } from '@/shared/types';

const now = new Date('2026-11-28T00:00:00.000Z');
const viewer = { interests: [], seen: new Set<string>(), deviceHash: 'viewer' };
const post = (id: string, fields: Partial<CommunityPost> = {}): CommunityPost => ({
  id, title: 'Cảnh báo', body: 'Mình nhận tin nhắn lạ.', typology: 'PHISHING_QR_URL',
  status: 'UNVERIFIED', aiFlags: [], authorDeviceHash: 'author', reportCount: 10,
  commentCount: 0, isSeed: false, createdAt: now.toISOString(), ...fields,
});

describe('community feed ranking', () => {
  it('verified beats unverified at equal reports', () => {
    const unverified = post('u');
    const verified = post('v', { status: 'VERIFIED' });
    const candidates = [unverified, verified];
    expect(rankFeed(candidates, viewer, now)).toEqual([verified, unverified]);
    expect(candidates).toEqual([unverified, verified]);
  });

  it('more reports rank higher but logarithmically', () => {
    const fewer = post('fewer', { reportCount: 100 });
    const more = post('more', { reportCount: 1000 });
    const older = { ...more, createdAt: new Date(now.getTime() - 20 * 86_400_000).toISOString() };
    expect(rankFeed([fewer, more], viewer, now)[0]).toBe(more);
    expect(rankFeed([older, fewer], viewer, now)[0]).toBe(fewer);
  });

  it('seen posts drop below unseen peers', () => {
    const seen = post('a');
    const unseen = post('b');
    expect(rankFeed([seen, unseen], { ...viewer, seen: new Set(['a']) }, now)).toEqual([unseen, seen]);
  });

  it('a senior sees authority impersonation first', () => {
    const other = post('a', { typology: 'FAKE_RECEIPT' });
    const authority = post('z', { typology: 'AUTHORITY_IMPERSONATION' });
    expect(rankFeed([other, authority], { ...viewer, group: 'SENIOR' }, now)).toEqual([authority, other]);
  });

  it('combines interests and group affinity', () => {
    const other = post('a', { typology: 'FAKE_RECEIPT' });
    const authority = post('z', { typology: 'AUTHORITY_IMPERSONATION' });
    expect(rankFeed([authority, other], { ...viewer, group: 'SENIOR', interests: ['FAKE_RECEIPT'] }, now)[0]).toBe(other);
    expect(rankFeed([other, authority], { ...viewer, group: 'SENIOR', interests: ['FAKE_RECEIPT', 'AUTHORITY_IMPERSONATION'] }, now)[0])
      .toBe(authority);
  });

  it('pending posts appear only to their author', () => {
    const personal = post('personal', { authorDeviceHash: 'viewer', status: 'PENDING_REVIEW' });
    const another = post('another', { status: 'PENDING_REVIEW' });
    const hidden = post('hidden', { authorDeviceHash: 'viewer', status: 'HIDDEN' });
    const rejected = post('rejected', { authorDeviceHash: 'viewer', status: 'REJECTED' });
    expect(rankFeed([hidden, rejected, another, personal], viewer, now)).toEqual([personal]);
  });

  it('returns an empty list for no candidates', () => {
    expect(rankFeed([], viewer, now)).toEqual([]);
  });
});
