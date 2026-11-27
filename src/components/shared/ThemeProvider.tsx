'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';
import {
  resolveSurfaceConfig,
  type SurfaceConfig,
  type SurfaceRole,
  type SurfaceTheme,
} from './surface-theme';

export type JudgeTourStepId = 'scan_consumer' | 'guardian_or_brake' | 'ops_investigate_approve' | 'api_v1_test';

export const EASY_READ_STORAGE_KEY = 'finshield.easyRead.v1';
export const EASY_READ_CLASS_NAME = 'fs-easy-read';

const THEME_OVERRIDE_KEY = 'finshield.themeOverride.v1';
const TOUR_PROGRESS_KEY = 'finshield.judgeTour.v1';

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

function readTourSteps(): JudgeTourStepId[] {
  try {
    const raw = window.localStorage.getItem(TOUR_PROGRESS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as JudgeTourStepId[]) : [];
  } catch {
    return [];
  }
}

function writeTourSteps(steps: JudgeTourStepId[]) {
  try {
    window.localStorage.setItem(TOUR_PROGRESS_KEY, JSON.stringify(steps));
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

  useEffect(() => {
    setOverrides(readStoredOverrides());
    setCompletedTourSteps(readTourSteps());
    setEasyRead(readStoredEasyRead());
  }, []);

  // ADR-009: thế giới "Bằng chứng nổi khối" mặc định nền tối cho /, /ops, /developers;
  // /guardian vẫn khoá sáng (allowThemeToggle = false). Resolver gốc giữ nguyên hợp đồng.
  const designDefault: SurfaceTheme = config.role === 'guardian' ? config.defaultTheme : 'dark';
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
    setCompletedTourSteps((prev) => {
      if (prev.includes(step)) return prev;
      const next = [...prev, step];
      writeTourSteps(next);
      return next;
    });
  }, []);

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
