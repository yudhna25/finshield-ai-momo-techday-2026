export type SurfaceTheme = 'light' | 'dark';
export type SurfaceRole = 'consumer' | 'guardian' | 'ops' | 'developers';
export type SurfaceRadiusMode = 'rounded' | 'standard';
export type SurfaceDensityMode = 'comfortable' | 'compact';

export interface SurfaceConfig {
  role: SurfaceRole;
  defaultTheme: SurfaceTheme;
  radius: SurfaceRadiusMode;
  density: SurfaceDensityMode;
  allowThemeToggle: boolean;
}

/**
 * Default theme resolver (contract used by tests & SSR; redesign 30/11/2026):
 * mọi chế độ mặc định nền đen; chỉ `/guardian/*` (trang cho người thân) luôn sáng.
 */
export function resolveSurfaceTheme(pathname: string | null | undefined): SurfaceTheme {
  if (pathname && (pathname === '/guardian' || pathname.startsWith('/guardian/'))) return 'light';
  return 'dark';
}

/**
 * Adaptive Dual-Geometry & Theme-Lock configuration per surface (ADR-006).
 * - Consumer (`/`): Rounded + Comfortable, Dark default (redesign 30/11), toggleable.
 * - Guardian (`/guardian/*`): Rounded Pill + Comfortable, PERMANENT Light AAA lock.
 * - Ops (`/ops`) & Developers (`/developers`): Standard Precision + Compact, Dark default, toggleable.
 */
export function resolveSurfaceConfig(pathname: string | null | undefined): SurfaceConfig {
  if (pathname && (pathname === '/guardian' || pathname.startsWith('/guardian/'))) {
    return {
      role: 'guardian',
      defaultTheme: 'light',
      radius: 'rounded',
      density: 'comfortable',
      allowThemeToggle: false,
    };
  }
  if (pathname && (pathname === '/ops' || pathname.startsWith('/ops/'))) {
    return {
      role: 'ops',
      defaultTheme: 'dark',
      radius: 'standard',
      density: 'compact',
      allowThemeToggle: true,
    };
  }
  if (pathname && (pathname === '/developers' || pathname.startsWith('/developers/'))) {
    return {
      role: 'developers',
      defaultTheme: 'dark',
      radius: 'standard',
      density: 'compact',
      allowThemeToggle: true,
    };
  }
  return {
    role: 'consumer',
    defaultTheme: 'dark',
    radius: 'rounded',
    density: 'comfortable',
    allowThemeToggle: true,
  };
}
