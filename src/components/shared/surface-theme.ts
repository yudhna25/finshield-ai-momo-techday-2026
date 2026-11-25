export type SurfaceTheme = 'light' | 'dark';

export function resolveSurfaceTheme(pathname: string | null | undefined): SurfaceTheme {
  if (!pathname) return 'light';
  if (pathname === '/ops' || pathname.startsWith('/ops/')) return 'dark';
  if (pathname === '/developers' || pathname.startsWith('/developers/')) return 'dark';
  return 'light';
}
