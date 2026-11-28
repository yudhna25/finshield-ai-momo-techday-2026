import { FEED_SEEN_MAX } from '@/shared/constants';
import type { ScamTypology, UserGroup } from '@/shared/types';

const DEVICE_ID_KEY = 'finshield.deviceId.v1';
const PROFILE_KEY = 'finshield.profile.v1';
/** Khoá cũ của trang /toi (giá trị student/worker/older/seller). */
const LEGACY_GROUP_KEY = 'finshield.userGroup.v1';
const INTEREST_MAX = 10;

export interface DeviceProfile {
  group?: UserGroup;
  interests: ScamTypology[];
  seen: string[];
  onboarded: boolean;
}

export const USER_GROUP_LABELS: Record<UserGroup, string> = {
  STUDENT: 'Sinh viên',
  WORKER: 'Đi làm',
  SENIOR: 'Người lớn tuổi',
  ONLINE_SELLER: 'Bán hàng online',
};
export const SKIP_GROUP_LABEL = 'Bỏ qua';

const GROUP_VALUES = Object.keys(USER_GROUP_LABELS) as UserGroup[];
const LEGACY_GROUPS: Record<string, UserGroup> = {
  student: 'STUDENT',
  worker: 'WORKER',
  older: 'SENIOR',
  seller: 'ONLINE_SELLER',
};

let memoryId: string | null = null;
let memoryProfile: DeviceProfile | null = null;
const failedWriteProfiles = new WeakMap<Storage, DeviceProfile>();

function defaultStorage(): Storage | undefined {
  try {
    return typeof window !== 'undefined' ? window.localStorage : undefined;
  } catch {
    return undefined;
  }
}

function freshProfile(): DeviceProfile {
  return { group: undefined, interests: [], seen: [], onboarded: false };
}

function asGroup(value: unknown): UserGroup | undefined {
  if (typeof value !== 'string') return undefined;
  if ((GROUP_VALUES as string[]).includes(value)) return value as UserGroup;
  return LEGACY_GROUPS[value];
}

function parseJson(raw: string | null): Record<string, unknown> | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as unknown;
    return value && typeof value === 'object' ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function uuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const h = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export function getOrCreateDeviceId(storage: Storage | undefined = defaultStorage()): string {
  try {
    const existing = storage?.getItem(DEVICE_ID_KEY);
    if (existing) return existing;
    const created = uuid();
    storage?.setItem(DEVICE_ID_KEY, created);
    if (storage) return created;
  } catch {
    // Trình duyệt chặn lưu trữ: dùng id trong bộ nhớ.
  }
  memoryId ??= uuid();
  return memoryId;
}

export function readProfile(storage: Storage | undefined = defaultStorage()): DeviceProfile {
  try {
    if (!storage) return memoryProfile ? { ...memoryProfile } : freshProfile();
    const snapshot = failedWriteProfiles.get(storage);
    if (snapshot) return { ...snapshot };
    const profile = freshProfile();
    const raw = storage.getItem(PROFILE_KEY);
    const parsed = parseJson(raw);
    if (parsed) {
      profile.group = asGroup(parsed.group);
      if (Array.isArray(parsed.interests)) {
        profile.interests = parsed.interests.filter((x): x is ScamTypology => typeof x === 'string');
      }
      if (Array.isArray(parsed.seen)) profile.seen = parsed.seen.filter((x): x is string => typeof x === 'string');
      profile.onboarded = parsed.onboarded === true;
    }
    if (!profile.group) {
      const legacy = asGroup(storage.getItem(LEGACY_GROUP_KEY));
      if (legacy) {
        profile.group = legacy;
        profile.onboarded = true;
      }
    }
    return profile;
  } catch {
    return memoryProfile ? { ...memoryProfile } : freshProfile();
  }
}

function writeProfile(profile: DeviceProfile, storage: Storage | undefined): void {
  memoryProfile = profile;
  try {
    storage?.setItem(PROFILE_KEY, JSON.stringify(profile));
    if (storage) failedWriteProfiles.delete(storage);
  } catch {
    // Chỉ giữ trong bộ nhớ.
    if (storage) failedWriteProfiles.set(storage, profile);
  }
}

export function recordInterest(t: ScamTypology, storage: Storage | undefined = defaultStorage()): void {
  const profile = readProfile(storage);
  profile.interests = [...profile.interests.filter((x) => x !== t), t].slice(-INTEREST_MAX);
  writeProfile(profile, storage);
}

export function markSeen(id: string, storage: Storage | undefined = defaultStorage()): void {
  const profile = readProfile(storage);
  profile.seen = [...profile.seen.filter((x) => x !== id), id].slice(-FEED_SEEN_MAX);
  writeProfile(profile, storage);
}

/** `undefined` = bỏ chọn / bỏ qua; luôn đánh dấu đã hỏi. */
export function setGroup(g?: UserGroup, storage: Storage | undefined = defaultStorage()): void {
  const profile = readProfile(storage);
  profile.group = g;
  profile.onboarded = true;
  writeProfile(profile, storage);
  try {
    storage?.removeItem(LEGACY_GROUP_KEY);
  } catch {
    // Bỏ qua.
  }
}
