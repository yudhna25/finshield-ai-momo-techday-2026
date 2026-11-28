'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';
import {
  resolveSurfaceConfig,
  type SurfaceConfig,
  type SurfaceRole,
  type SurfaceTheme,
} from './surface-theme';

export const ACTIVE_JUDGE_TOUR_STEP_IDS = [
  'scan_consumer',
  'community_feed',
  'ops_investigate_approve',
  'api_v1_test',
] as const;

export type JudgeTourStepId = (typeof ACTIVE_JUDGE_TOUR_STEP_IDS)[number];

const VALID_TOUR_STEP_SET = new Set<string>(ACTIVE_JUDGE_TOUR_STEP_IDS);

export const EASY_READ_STORAGE_KEY = 'finshield.easyRead.v1';
export const EASY_READ_CLASS_NAME = 'fs-easy-read';

const THEME_OVERRIDE_KEY = 'finshield.themeOverride.v1';
export const TOUR_PROGRESS_KEY = 'finshield.judgeTour.v1';

interface ThemeContextValue {
  theme: SurfaceTheme;
  config: SurfaceConfig;
  toggleTheme: () => void;
  easyRead: boolean;
  toggleEasyRead: () => void;
  livePolicyCount: number | null;
  setLivePolicyCount: (count: number) => void;
  completedTourSteps: JudgeTourStepId[];
  markTourStep: (step: JudgeTourStepId) => void;
  resetTourProgress: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readStoredOverrides(): Partial<Record<SurfaceRole, SurfaceTheme>> {
  try {
    const raw = window.sessionStorage.getItem(THEME_OVERRIDE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as Partial<Record<SurfaceRole, SurfaceTheme>>) : {};
  } catch {
    return {};
  }
}

function writeStoredOverrides(next: Partial<Record<SurfaceRole, SurfaceTheme>>) {
  try {
    window.sessionStorage.setItem(THEME_OVERRIDE_KEY, JSON.stringify(next));
  } catch {
    // Storage unavailable in restricted browser privacy modes.
  }
}

/**
 * Lọc và chuẩn hoá danh sách bước tour đã lưu: loại bỏ ID cũ (`guardian_or_brake`),
 * giá trị không hợp lệ và trùng lặp để tiến độ luôn khớp 4 bước hiện hành.
 */
export function normalizeTourSteps(raw: unknown): JudgeTourStepId[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<JudgeTourStepId>();
  const normalized: JudgeTourStepId[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && VALID_TOUR_STEP_SET.has(item)) {
      const id = item as JudgeTourStepId;
      if (!seen.has(id)) {
        seen.add(id);
        normalized.push(id);
      }
    }
  }
  return normalized;
}

export function readTourSteps(storage?: Pick<Storage, 'getItem' | 'setItem'>): JudgeTourStepId[] {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    const raw = store?.getItem(TOUR_PROGRESS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    const normalized = normalizeTourSteps(parsed);
    const needsCleanup =
      !Array.isArray(parsed) ||
      parsed.length !== normalized.length ||
      parsed.some((item, idx) => item !== normalized[idx]);
    if (needsCleanup) {
      store?.setItem(TOUR_PROGRESS_KEY, JSON.stringify(normalized));
    }
    return normalized;
  } catch {
    return [];
  }
}

function writeTourSteps(steps: JudgeTourStepId[], storage?: Pick<Storage, 'setItem'>) {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    store?.setItem(TOUR_PROGRESS_KEY, JSON.stringify(steps));
  } catch {
    // Ignore storage restriction.
  }
}

export function readStoredEasyRead(storage?: Pick<Storage, 'getItem'>): boolean {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    return store?.getItem(EASY_READ_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function writeStoredEasyRead(enabled: boolean, storage?: Pick<Storage, 'setItem'>) {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    store?.setItem(EASY_READ_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage restriction.
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const config = useMemo(() => resolveSurfaceConfig(pathname), [pathname]);
  const [overrides, setOverrides] = useState<Partial<Record<SurfaceRole, SurfaceTheme>>>({});
  const [easyRead, setEasyRead] = useState(false);
  const [livePolicyCount, setLivePolicyCount] = useState<number | null>(null);
  const [completedTourSteps, setCompletedTourSteps] = useState<JudgeTourStepId[]>([]);
  const [tourHydrated, setTourHydrated] = useState(false);

  useEffect(() => {
    setOverrides(readStoredOverrides());
    setCompletedTourSteps(readTourSteps());
    setEasyRead(readStoredEasyRead());
    setTourHydrated(true);
  }, []);

  // ADR-010 (spec §2.19): chế độ Người dùng mặc định sáng (bàn soi sứ), Chuyên viên (/ops) & /developers mặc định tối;
  // /guardian luôn khoá sáng (allowThemeToggle = false).
  const designDefault: SurfaceTheme = config.defaultTheme;
  const theme: SurfaceTheme = config.allowThemeToggle
    ? (overrides[config.role] ?? designDefault)
    : config.defaultTheme;

  // Sync ZEN Kaiz semantic attributes onto <html> so CSS variables switch atomically.
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.dataset.surface = config.role;
    root.dataset.radius = config.radius;
    root.dataset.density = config.density;
  }, [theme, config]);

  // Sync A6 Easy-Read mode class onto <html> for larger typography and higher contrast.
  useEffect(() => {
    document.documentElement.classList.toggle(EASY_READ_CLASS_NAME, easyRead);
  }, [easyRead]);

  // Hydrate initial live active policy count once for the Top Bar telemetry pill.
  useEffect(() => {
    let alive = true;
    fetch('/api/shield/policies/active', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { rules?: unknown[] } | null) => {
        if (alive && Array.isArray(data?.rules)) {
          setLivePolicyCount(data.rules.length);
        }
      })
      .catch(() => {
        // Non-blocking badge hydration
      });
    return () => {
      alive = false;
    };
  }, [pathname]);

  const toggleTheme = useCallback(() => {
    if (!config.allowThemeToggle) return;
    setOverrides((prev) => {
      const current = prev[config.role] ?? designDefault;
      const nextTheme: SurfaceTheme = current === 'dark' ? 'light' : 'dark';
      const updated = { ...prev, [config.role]: nextTheme };
      writeStoredOverrides(updated);
      return updated;
    });
  }, [config.allowThemeToggle, designDefault, config.role]);

  const toggleEasyRead = useCallback(() => {
    setEasyRead((prev) => {
      const next = !prev;
      writeStoredEasyRead(next);
      return next;
    });
  }, []);

  const markTourStep = useCallback((step: JudgeTourStepId) => {
    if (!VALID_TOUR_STEP_SET.has(step)) return;
    setCompletedTourSteps((prev) => {
      if (prev.includes(step)) return prev;
      const next = [...prev, step];
      writeTourSteps(next);
      return next;
    });
  }, []);

  // Đánh dấu bước "Xem bảng tin cộng đồng" khi mở Trang chủ (`/`) — áp dụng cả cho trang tạm lẫn bảng tin chính thức.
  useEffect(() => {
    if (!tourHydrated) return;
    if (pathname === '/') {
      markTourStep('community_feed');
    }
  }, [tourHydrated, pathname, markTourStep]);

  const resetTourProgress = useCallback(() => {
    setCompletedTourSteps([]);
    writeTourSteps([]);
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      config,
      toggleTheme,
      easyRead,
      toggleEasyRead,
      livePolicyCount,
      setLivePolicyCount,
      completedTourSteps,
      markTourStep,
      resetTourProgress,
    }),
    [theme, config, toggleTheme, easyRead, toggleEasyRead, livePolicyCount, completedTourSteps, markTourStep, resetTourProgress],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useFinShieldTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    return {
      theme: 'light',
      config: resolveSurfaceConfig('/'),
      toggleTheme: () => {},
      easyRead: false,
      toggleEasyRead: () => {},
      livePolicyCount: null,
      setLivePolicyCount: () => {},
      completedTourSteps: [],
      markTourStep: () => {},
      resetTourProgress: () => {},
    };
  }
  return ctx;
}
