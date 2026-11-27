import type { RiskVerdict } from '@/shared/types';

export const SAFETY_LOCK_DURATION_MS = 30 * 60 * 1000;
export const SAFETY_LOCK_STORAGE_KEY = 'finshield.safetyLock30m.v1';
export const SAFETY_LOCK_DISCLOSURE_VI = 'Mô phỏng — trong ứng dụng thật sẽ khoá ở tầng ví';

export interface SafetyLockState {
  activatedAt: number;
  expiresAt: number;
  verdictId: string;
}

/**
 * B5 (ADR-008 Tier B): Chỉ gợi ý nút "Khoá chuyển tiền 30 phút" khi:
 * verdict ở mức CRITICAL VÀ người dùng đang trong cuộc gọi đáng ngờ.
 */
export function shouldOfferSafetyLock(
  verdict: Pick<RiskVerdict, 'riskLevel'> | null | undefined,
  isOnSuspiciousCall?: boolean,
): boolean {
  return Boolean(verdict && verdict.riskLevel === 'CRITICAL' && isOnSuspiciousCall);
}

export function getSafetyLockRemainingMs(state: SafetyLockState | null, now = Date.now()): number {
  if (!state || !Number.isFinite(state.expiresAt)) return 0;
  return Math.max(0, state.expiresAt - now);
}

export function isSafetyLockActive(state: SafetyLockState | null, now = Date.now()): boolean {
  return getSafetyLockRemainingMs(state, now) > 0;
}

export function formatSafetyLockCountdown(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function createSafetyLockState(verdictId: string, now = Date.now()): SafetyLockState {
  return {
    activatedAt: now,
    expiresAt: now + SAFETY_LOCK_DURATION_MS,
    verdictId,
  };
}

export function readStoredSafetyLock(
  storage?: Pick<Storage, 'getItem' | 'removeItem'>,
  now = Date.now(),
): SafetyLockState | null {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    const raw = store?.getItem(SAFETY_LOCK_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SafetyLockState> | null;
    if (
      !parsed ||
      typeof parsed.activatedAt !== 'number' ||
      typeof parsed.expiresAt !== 'number' ||
      typeof parsed.verdictId !== 'string'
    ) {
      store?.removeItem(SAFETY_LOCK_STORAGE_KEY);
      return null;
    }
    const state: SafetyLockState = {
      activatedAt: parsed.activatedAt,
      expiresAt: parsed.expiresAt,
      verdictId: parsed.verdictId,
    };
    if (!isSafetyLockActive(state, now)) {
      store?.removeItem(SAFETY_LOCK_STORAGE_KEY);
      return null;
    }
    return state;
  } catch {
    return null;
  }
}

export function writeStoredSafetyLock(
  state: SafetyLockState,
  storage?: Pick<Storage, 'setItem'>,
): void {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    store?.setItem(SAFETY_LOCK_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Restricted storage mode: keep in-memory state working smoothly.
  }
}

export function clearStoredSafetyLock(storage?: Pick<Storage, 'removeItem'>): void {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    store?.removeItem(SAFETY_LOCK_STORAGE_KEY);
  } catch {
    // Ignore storage restriction.
  }
}
