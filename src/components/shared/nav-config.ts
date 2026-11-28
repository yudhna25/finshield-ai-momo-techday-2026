export type AppMode = 'user' | 'specialist';

export type NavIconName =
  | 'home'
  | 'scan-search'
  | 'qr-code'
  | 'shield-alert'
  | 'user'
  | 'clipboard-check'
  | 'bell-ring'
  | 'radar'
  | 'scale'
  | 'bar-chart-3';

export interface NavTab {
  href: string;
  label: string;
  icon: NavIconName;
  /** Nút trung tâm mở lớp phủ quét QR camera thay vì chuyển trang trực tiếp. */
  action?: 'qr';
  /** Tạm trỏ về đường dẫn sẵn có cho đến khi các trang chuyên viên con được tách (Task 9). */
  fallbackHref?: string;
}

export const MODE_LABELS: Record<AppMode, string> = {
  user: 'Người dùng',
  specialist: 'Chuyên viên',
};

export const USER_TABS: readonly NavTab[] = [
  { href: '/', label: 'Trang chủ', icon: 'home' },
  { href: '/kiem-tra', label: 'Kiểm tra', icon: 'scan-search' },
  { href: '#qr', label: 'Quét QR', icon: 'qr-code', action: 'qr' },
  { href: '/tu-ve', label: 'Tự vệ', icon: 'shield-alert' },
  { href: '/toi', label: 'Tôi', icon: 'user' },
];

export const SPECIALIST_TABS: readonly NavTab[] = [
  { href: '/ops', label: 'Duyệt bài', icon: 'clipboard-check' },
  { href: '/ops/canh-bao', label: 'Cảnh báo', icon: 'bell-ring', fallbackHref: '/ops' },
  { href: '/ops/dieu-tra', label: 'Điều tra', icon: 'radar', fallbackHref: '/ops' },
  { href: '/ops/luat', label: 'Luật', icon: 'scale', fallbackHref: '/ops' },
  { href: '/ops/thong-ke', label: 'Thống kê', icon: 'bar-chart-3', fallbackHref: '/ops' },
];

export function modeForPath(pathname: string | null | undefined): AppMode {
  if (!pathname) return 'user';
  if (pathname === '/ops' || pathname.startsWith('/ops/')) return 'specialist';
  return 'user';
}

export function shellHiddenFor(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return pathname === '/guardian' || pathname.startsWith('/guardian/');
}

export function tabsForMode(mode: AppMode): readonly NavTab[] {
  return mode === 'specialist' ? SPECIALIST_TABS : USER_TABS;
}

export function isTabActive(pathname: string | null | undefined, tab: NavTab): boolean {
  if (!pathname || tab.action === 'qr') return false;
  if (tab.href === '/') return pathname === '/' || pathname.startsWith('/bai/');
  if (tab.href === '/ops') return pathname === '/ops';
  return pathname === tab.href || pathname.startsWith(`${tab.href}/`);
}
