import { describe, it, expect } from 'vitest';
import {
  getOrCreateDeviceId,
  markSeen,
  readProfile,
  recordInterest,
  setGroup,
} from '@/components/community/device-profile';
import { FEED_SEEN_MAX } from '@/shared/constants';

function fakeStorage(initial: Record<string, string> = {}): Storage {
  const map = new Map(Object.entries(initial));
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (k: string) => (map.has(k) ? (map.get(k) as string) : null),
    key: (i: number) => Array.from(map.keys())[i] ?? null,
    removeItem: (k: string) => void map.delete(k),
    setItem: (k: string, v: string) => void map.set(k, String(v)),
  };
}

const throwingStorage = {
  get length(): number {
    throw new Error('blocked');
  },
  clear() {
    throw new Error('blocked');
  },
  getItem() {
    throw new Error('blocked');
  },
  key() {
    throw new Error('blocked');
  },
  removeItem() {
    throw new Error('blocked');
  },
  setItem() {
    throw new Error('blocked');
  },
} as unknown as Storage;

describe('device profile', () => {
  it('keeps the device id stable across calls with the same storage', () => {
    const s = fakeStorage();
    const a = getOrCreateDeviceId(s);
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(getOrCreateDeviceId(s)).toBe(a);
    expect(getOrCreateDeviceId(fakeStorage())).not.toBe(a);
  });

  it('still returns an id and a default profile when storage throws', () => {
    expect(getOrCreateDeviceId(throwingStorage)).toMatch(/^[0-9a-f-]{36}$/);
    expect(readProfile(throwingStorage)).toEqual({ group: undefined, interests: [], seen: [], onboarded: false });
    expect(() => markSeen('p1', throwingStorage)).not.toThrow();
    expect(() => recordInterest('FAKE_RECEIPT', throwingStorage)).not.toThrow();
    expect(() => setGroup('STUDENT', throwingStorage)).not.toThrow();
  });

  describe.each([
    { name: 'empty storage', raw: null, interests: ['CHARITY_SCAM', 'FAKE_RECEIPT'], seen: ['post-2', 'post-1'] },
    {
      name: 'an existing profile',
      raw: JSON.stringify({
        group: 'WORKER',
        interests: ['PHISHING_QR_URL'],
        seen: ['old-post'],
        onboarded: false,
      }),
      interests: ['PHISHING_QR_URL', 'CHARITY_SCAM', 'FAKE_RECEIPT'],
      seen: ['old-post', 'post-2', 'post-1'],
    },
  ])('when writes fail with $name', ({ raw, interests, seen }) => {
    it.each(['SENIOR', undefined] as const)('retains group %s and sequential profile updates', (group) => {
      const s = fakeStorage();
      if (raw !== null) s.setItem('finshield.profile.v1', raw);
      s.setItem = () => { throw new DOMException('Storage is full', 'QuotaExceededError'); };

      setGroup(group, s);
      expect(readProfile(s)).toMatchObject({ group, onboarded: true });

      recordInterest('FAKE_RECEIPT', s);
      markSeen('post-1', s);
      recordInterest('CHARITY_SCAM', s);
      markSeen('post-2', s);
      recordInterest('FAKE_RECEIPT', s);
      markSeen('post-1', s);
      expect(readProfile(s)).toEqual({ group, interests, seen, onboarded: true });
    });
  });

  it('keeps failed-write snapshots separate from other storage', () => {
    const first = fakeStorage();
    const second = fakeStorage();
    const healthy = fakeStorage();
    first.setItem = second.setItem = () => { throw new DOMException('Storage is full', 'QuotaExceededError'); };

    setGroup('SENIOR', first);
    setGroup('WORKER', second);
    recordInterest('CHARITY_SCAM', first);
    markSeen('second-post', second);
    expect(readProfile(first)).toEqual({ group: 'SENIOR', interests: ['CHARITY_SCAM'], seen: [], onboarded: true });
    expect(readProfile(second)).toEqual({ group: 'WORKER', interests: [], seen: ['second-post'], onboarded: true });
    expect(readProfile(healthy)).toEqual({ group: undefined, interests: [], seen: [], onboarded: false });
    setGroup('STUDENT', healthy);
    expect(readProfile(first).group).toBe('SENIOR');
    expect(readProfile(second).group).toBe('WORKER');
  });

  it('uses stored data again after a write succeeds', () => {
    const s = fakeStorage();
    const save = s.setItem;
    s.setItem = () => { throw new DOMException('Storage is full', 'QuotaExceededError'); };
    setGroup('SENIOR', s);

    s.setItem = save;
    recordInterest('FAKE_RECEIPT', s);
    expect(JSON.parse(s.getItem('finshield.profile.v1')!)).toEqual({
      group: 'SENIOR', interests: ['FAKE_RECEIPT'], seen: [], onboarded: true,
    });
    s.clear();
    expect(readProfile(s)).toEqual({ group: undefined, interests: [], seen: [], onboarded: false });
  });

  it('caps seen posts at FEED_SEEN_MAX, keeping the latest', () => {
    const s = fakeStorage();
    for (let i = 0; i < FEED_SEEN_MAX + 5; i += 1) markSeen(`p${i}`, s);
    const seen = readProfile(s).seen;
    expect(seen).toHaveLength(FEED_SEEN_MAX);
    expect(seen[seen.length - 1]).toBe(`p${FEED_SEEN_MAX + 4}`);
    expect(seen).not.toContain('p0');
    markSeen(`p${FEED_SEEN_MAX + 4}`, s);
    expect(readProfile(s).seen).toHaveLength(FEED_SEEN_MAX);
  });

  it('dedupes interests and keeps the last 10 unique', () => {
    const s = fakeStorage();
    recordInterest('FAKE_RECEIPT', s);
    recordInterest('CHARITY_SCAM', s);
    recordInterest('FAKE_RECEIPT', s);
    expect(readProfile(s).interests).toEqual(['CHARITY_SCAM', 'FAKE_RECEIPT']);
    const many = [
      'AUTHORITY_IMPERSONATION',
      'INVESTMENT_TASK_SCAM',
      'PHISHING_QR_URL',
      'URGENCY_IMPERSONATION',
      'MONEY_MULE_RING',
    ] as const;
    // only 8 typologies exist, so build cap check through the stored list directly
    const s2 = fakeStorage({
      'finshield.profile.v1': JSON.stringify({
        interests: Array.from({ length: 12 }, (_, i) => `T${i}`),
        seen: [],
        onboarded: false,
      }),
    });
    recordInterest(many[0], s2);
    const list = readProfile(s2).interests;
    expect(list).toHaveLength(10);
    expect(list[list.length - 1]).toBe(many[0]);
  });

  it('records the group, marks onboarded, and allows skipping', () => {
    const s = fakeStorage();
    expect(readProfile(s).onboarded).toBe(false);
    setGroup('SENIOR', s);
    expect(readProfile(s)).toMatchObject({ group: 'SENIOR', onboarded: true });
    setGroup(undefined, s);
    expect(readProfile(s)).toMatchObject({ group: undefined, onboarded: true });
  });

  it('reads the legacy /toi group value so old users keep their choice', () => {
    const s = fakeStorage({ 'finshield.userGroup.v1': 'older' });
    expect(readProfile(s)).toMatchObject({ group: 'SENIOR', onboarded: true });
    setGroup('WORKER', s);
    expect(readProfile(s).group).toBe('WORKER');
    expect(s.getItem('finshield.userGroup.v1')).toBeNull();
  });

  it('ignores corrupt stored data', () => {
    const s = fakeStorage({ 'finshield.profile.v1': '{not json' });
    expect(readProfile(s)).toEqual({ group: undefined, interests: [], seen: [], onboarded: false });
  });
});
