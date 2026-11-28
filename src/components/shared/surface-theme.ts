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
 * Dual-Surface default theme resolver (contract used by tests & SSR, ADR-010):
 * - Chế độ Người dùng (`/`, `/kiem-tra`, `/tu-ve`, `/toi`, …) & `/guardian/*` -> `light`
 * - Chế độ Chuyên viên (`/ops*`) & `/developers*` -> `dark`
 */
export function resolveSurfaceTheme(pathname: string | null | undefined): SurfaceTheme {
  if (!pathname) return 'light';
  if (pathname === '/ops' || pathname.startsWith('/ops/')) return 'dark';
  if (pathname === '/developers' || pathname.startsWith('/developers/')) return 'dark';
  return 'light';
}

/**
 * Adaptive Dual-Geometry & Theme-Lock configuration per surface (ADR-006).
 * - Consumer (`/`): Rounded Pill + Comfortable, Light default, toggleable.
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
    defaultTheme: 'light',
    radius: 'rounded',
    density: 'comfortable',
    allowThemeToggle: true,
  };
}
