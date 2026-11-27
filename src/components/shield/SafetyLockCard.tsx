'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Lock, PhoneOff, ShieldAlert, ShieldCheck, Timer, Unlock } from 'lucide-react';
import type { RiskVerdict } from '@/shared/types';
import {
  SAFETY_LOCK_DISCLOSURE_VI,
  SAFETY_LOCK_DURATION_MS,
  clearStoredSafetyLock,
  createSafetyLockState,
  formatSafetyLockCountdown,
  getSafetyLockRemainingMs,
  isSafetyLockActive,
  readStoredSafetyLock,
  shouldOfferSafetyLock,
  writeStoredSafetyLock,
  type SafetyLockState,
} from './safety-lock';

/**
 * Shared hook managing simulated 30-minute safety lock state persisted in `localStorage`.
 */
export function useSafetyLock() {
  const [lockState, setLockState] = useState<SafetyLockState | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const stored = readStoredSafetyLock();
    if (stored) {
      setLockState(stored);
      setNow(Date.now());
    }
  }, []);

  const active = isSafetyLockActive(lockState, now);
  const remainingMs = getSafetyLockRemainingMs(lockState, now);

  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (lockState && !isSafetyLockActive(lockState, current)) {
        clearStoredSafetyLock();
        setLockState(null);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [active, lockState]);

  const activate = useCallback((verdictId: string) => {
    const next = createSafetyLockState(verdictId);
    writeStoredSafetyLock(next);
    setLockState(next);
    setNow(next.activatedAt);
  }, []);

  const releaseDemoLock = useCallback(() => {
    clearStoredSafetyLock();
    setLockState(null);
  }, []);

  return {
    lockState,
    active,
    remainingMs,
    countdownText: formatSafetyLockCountdown(remainingMs),
    progressPercent: active ? Math.min(100, Math.round((remainingMs / SAFETY_LOCK_DURATION_MS) * 100)) : 0,
    activate,
    releaseDemoLock,
  };
}

interface SafetyLockCardProps {
  verdict: RiskVerdict;
  isOnSuspiciousCall: boolean;
  lock: ReturnType<typeof useSafetyLock>;
  onActivated?: () => void;
}

/**
 * B5 — Khoá an toàn 30 phút (mô phỏng, ADR-008 Tier B):
 * Chỉ hiện khi verdict CRITICAL VÀ người dùng đang nghe điện thoại lạ.
 */
export function SafetyLockCard({ verdict, isOnSuspiciousCall, lock, onActivated }: SafetyLockCardProps) {
  if (!shouldOfferSafetyLock(verdict, isOnSuspiciousCall) && !lock.active) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="Khoá an toàn 30 phút (mô phỏng)"
      className={`rounded-2xl border p-4 shadow-[var(--fs-shadow-1)] ${
        lock.active
          ? 'border-[var(--fs-danger-border)] bg-[var(--fs-danger-soft)]'
          : 'border-[var(--fs-danger-border)] bg-[var(--fs-surface-subtle)]'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[12.5px] font-semibold uppercase tracking-[0.04em] text-[var(--fs-danger-ink)]">
          <Lock className="h-4 w-4 shrink-0 text-[var(--fs-danger)]" aria-hidden="true" />
          Khoá an toàn khẩn cấp 30 phút
        </div>
        <span className="rounded-full border border-[var(--fs-warn-border)] bg-[var(--fs-warn-soft)] px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-[var(--fs-warn-ink)]">
          Mô phỏng
        </span>
      </div>

      {lock.active ? (
        <div className="mt-3 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--fs-danger-border)] bg-[var(--fs-surface)] p-3.5">
            <div>
              <p className="text-xs font-medium text-[var(--fs-ink-muted)]">Thời gian khoá còn lại</p>
              <p className="mt-0.5 flex items-center gap-1.5 font-mono text-2xl font-semibold tabular-nums text-[var(--fs-danger)]">
                <Timer className="h-5 w-5" aria-hidden="true" />
                {lock.countdownText}
              </p>
            </div>
            <div className="min-w-[140px] flex-1 sm:max-w-[200px]">
              <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--fs-surface-subtle)]">
                <div
                  className="h-full rounded-full bg-[var(--fs-danger)] transition-[width] duration-700 ease-linear motion-reduce:transition-none"
                  style={{ width: `${lock.progressPercent}%` }}
                />
              </div>
              <p className="mt-1 text-right font-mono text-[11px] text-[var(--fs-ink-muted)]">
                Đã lưu trạng thái cục bộ
              </p>
            </div>
          </div>

          <div className="space-y-1.5 text-[13px] leading-relaxed text-[var(--fs-ink-strong)]">
            <p className="font-semibold text-[var(--fs-danger-ink)]">3 bước cần làm ngay trong lúc tạm khoá:</p>
            <ol className="list-decimal space-y-1 pl-5 text-[var(--fs-ink-base)]">
              <li>
                <strong className="text-[var(--fs-ink-strong)]">Cúp máy ngay</strong> cuộc gọi đang diễn ra — không đọc
                OTP và không cài bất kỳ ứng dụng nào.
              </li>
              <li>
                <strong className="text-[var(--fs-ink-strong)]">Gọi trực tiếp người thân</strong> hoặc{' '}
                <strong className="text-[var(--fs-ink-strong)]">tổng đài chính thức in mặt sau thẻ / trong app ngân hàng</strong>{' '}
                để kiểm chứng lại thông tin.
              </li>
              <li>
                <strong className="text-[var(--fs-ink-strong)]">Giữ khoảng nghỉ 30 phút</strong> để bình tĩnh trước khi
                thực hiện lại giao dịch.
              </li>
            </ol>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--fs-danger-border)] pt-2.5">
            <p className="text-[11.5px] font-medium text-[var(--fs-danger-ink)]">{SAFETY_LOCK_DISCLOSURE_VI}.</p>
            <button
              type="button"
              onClick={lock.releaseDemoLock}
              className="pressable zen-focus inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--fs-border-subtle)] bg-[var(--fs-surface)] px-3 py-1 text-xs font-medium text-[var(--fs-ink-base)] hover:border-[var(--fs-border-strong)] hover:text-[var(--fs-ink-strong)]"
            >
              <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
              Mở khoá sớm (demo)
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-2.5 space-y-3">
          <p className="flex items-start gap-2 text-[13.5px] leading-relaxed text-[var(--fs-ink-base)]">
            <PhoneOff className="mt-0.5 h-4 w-4 shrink-0 text-[var(--fs-danger)]" aria-hidden="true" />
            <span>
              Phát hiện rủi ro <strong className="text-[var(--fs-danger-ink)]">NGUY HIỂM</strong> ngay trong lúc bạn
              đang nghe cuộc gọi lạ. Kích hoạt tạm khoá 30 phút để cắt áp lực gấp gáp và có thời gian gọi kiểm chứng với
              người thân hoặc ngân hàng.
            </span>
          </p>

          <button
            type="button"
            onClick={() => {
              lock.activate(verdict.verdictId);
              onActivated?.();
            }}
            className="pressable zen-focus inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[var(--fs-radius-control)] bg-[var(--fs-danger)] px-5 py-3 text-[14.5px] font-semibold text-[var(--fs-on-danger)] shadow-[var(--fs-shadow-2)] hover:bg-[var(--fs-danger-hover)]"
          >
            <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
            Khoá chuyển tiền 30 phút
          </button>

          <p className="flex items-center gap-1.5 text-[11.5px] text-[var(--fs-ink-muted)]">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[var(--fs-warn)]" aria-hidden="true" />
            <span>{SAFETY_LOCK_DISCLOSURE_VI}.</span>
          </p>
        </div>
      )}
    </div>
  );
}

/**
 * Persistent top banner shown on `/` when the user previously activated the simulated 30-min safety lock
 * and reloaded or returned to the idle screen.
 */
export function ActiveSafetyLockBanner({ lock }: { lock: ReturnType<typeof useSafetyLock> }) {
  if (!lock.active) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--fs-danger-border)] bg-[var(--fs-danger-soft)] px-4 py-3 text-xs text-[var(--fs-danger-ink)] shadow-[var(--fs-shadow-1)]"
    >
      <div className="flex min-w-0 flex-1 items-start gap-2.5 sm:items-center">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--fs-danger)] sm:mt-0" aria-hidden="true" />
        <div className="min-w-0">
          <p className="font-semibold text-[var(--fs-ink-strong)]">
            Đang bật Khoá an toàn 30 phút · Còn{' '}
            <span className="font-mono tabular-nums text-[var(--fs-danger)]">{lock.countdownText}</span>
          </p>
          <p className="mt-0.5 text-[11.5px] text-[var(--fs-danger-ink)]">
            {SAFETY_LOCK_DISCLOSURE_VI}. Hãy gọi người thân hoặc tổng đài chính thức ngân hàng để kiểm chứng.
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={lock.releaseDemoLock}
        className="pressable zen-focus inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full border border-[var(--fs-danger-border)] bg-[var(--fs-surface)] px-3 py-1 text-xs font-semibold text-[var(--fs-ink-strong)] hover:border-[var(--fs-border-strong)]"
      >
        <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
        Mở khoá (demo)
      </button>
    </div>
  );
}
