'use client';

import React, { Suspense, createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Menu, Sparkles } from 'lucide-react';
import { BottomNav } from './BottomNav';
import { BrandLogo } from './BrandLogo';
import { haptic, prefersReducedMotion } from './motion';
import { NavPanel } from './NavPanel';
import { SideRail } from './SideRail';
import { SpecialistFx } from './SpecialistFx';
import { Toaster } from './Toaster';
import { modeForPath, shellHiddenFor } from './nav-config';

const QrScannerSheet = dynamic(
  () => import('@/components/consumer/QrScannerSheet').then((m) => m.QrScannerSheet),
  { ssr: false },
);

/** Sự kiện mở Trợ lý AI từ thanh trên; trang có trợ lý gọi `preventDefault()` để báo đã nhận. */
export const ASSISTANT_OPEN_EVENT = 'finshield:assistant-open';

export interface LogoState {
  /** 0..1 — độ kéo để làm mới. */
  pull: number;
  loading: boolean;
}

interface AppShellContextValue {
  openQrScanner: (trigger?: React.SyntheticEvent | HTMLElement | null) => void;
  closeQrScanner: () => void;
  qrScannerOpen: boolean;
  setLogoState: (state: LogoState) => void;
}

const AppShellContext = createContext<AppShellContextValue | null>(null);

export function useAppShell(): AppShellContextValue {
  const ctx = useContext(AppShellContext);
  if (!ctx) {
    return {
      openQrScanner: () => {},
      closeQrScanner: () => {},
      qrScannerOpen: false,
      setLogoState: () => {},
    };
  }
  return ctx;
}

const DRAWER_MS = 480;

/**
 * Khung ứng dụng 2 chế độ (redesign 30/11, docs/design/REDESIGN_STEP1_2_SPEC.md — kiểu Threads):
 * - Điện thoại (< lg): thanh trên ☰ · logo · Trợ lý AI (ẩn khi cuộn xuống); ☰ mở ngăn kéo — cả app trượt phải,
 *   thu nhỏ, bo góc; thanh đáy 5 tab liền mép.
 * - Máy tính (≥ lg): thanh bên trái cố định cùng nội dung ngăn kéo.
 * - `/guardian/*`: ẩn hoàn toàn khung app.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [qrScannerOpen, setQrScannerOpen] = useState(false);
  const lastQrTriggerRef = useRef<HTMLElement | null>(null);
  const [logo, setLogo] = useState<LogoState>({ pull: 0, loading: false });
  const [phase, setPhase] = useState<'closed' | 'locked' | 'open'>('closed');
  const [barHidden, setBarHidden] = useState(false);
  const scrollYRef = useRef(0);
  const closeTimer = useRef<number | undefined>(undefined);
  const drawerRef = useRef<HTMLDivElement>(null);

  const openQrScanner = useCallback((trigger?: React.SyntheticEvent | HTMLElement | null) => {
    const fromArg =
      trigger instanceof HTMLElement
        ? trigger
        : trigger &&
            typeof trigger === 'object' &&
            'currentTarget' in trigger &&
            trigger.currentTarget instanceof HTMLElement
          ? trigger.currentTarget
          : null;
    if (fromArg) {
      lastQrTriggerRef.current = fromArg;
    } else if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
      lastQrTriggerRef.current = document.activeElement;
    } else {
      lastQrTriggerRef.current = null;
    }
    setQrScannerOpen(true);
  }, []);
  const closeQrScanner = useCallback(() => setQrScannerOpen(false), []);
  const setLogoState = useCallback((state: LogoState) => setLogo(state), []);

  const shellValue = useMemo<AppShellContextValue>(
    () => ({ openQrScanner, closeQrScanner, qrScannerOpen, setLogoState }),
    [openQrScanner, closeQrScanner, qrScannerOpen, setLogoState],
  );

  // Ngăn kéo: khoá vị trí cuộn (app thành lớp cố định) rồi mới biến đổi; đóng xong trả lại đúng chỗ cuộn.
  const openDrawer = useCallback(() => {
    window.clearTimeout(closeTimer.current);
    scrollYRef.current = window.scrollY;
    haptic(8);
    setPhase('locked');
    // Hẹn giờ ngắn thay cho rAF: lớp cố định đã được vẽ trước khi bắt đầu biến đổi (rAF không chạy khi tab ở nền).
    window.setTimeout(() => setPhase('open'), 32);
  }, []);
  const closeDrawer = useCallback(() => {
    setPhase((current) => (current === 'closed' ? current : 'locked'));
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setPhase('closed'), DRAWER_MS);
  }, []);

  // Trả lại chỗ cuộn trước khi trình duyệt vẽ, không thì trang nháy lên đầu 1 khung hình rồi mới nhảy về (01/12).
  const wasLockedRef = useRef(false);
  useLayoutEffect(() => {
    if (phase === 'closed' && wasLockedRef.current) window.scrollTo(0, scrollYRef.current);
    wasLockedRef.current = phase !== 'closed';
  }, [phase]);

  useEffect(() => {
    if (phase !== 'open') return;
    drawerRef.current?.querySelector<HTMLElement>('a, button')?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeDrawer(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, closeDrawer]);

  // Đổi trang: hiện lại thanh trên; nội dung hiện lên (Chuyên viên: mở từ trên xuống như được quét).
  // Chạy bằng Web Animations, không gắn key, để layout /ops (OpsWorkspace) không bị dựng lại.
  const pageRef = useRef<HTMLDivElement>(null);
  const firstPaintRef = useRef(true);
  useEffect(() => {
    setBarHidden(false);
    // Lần tải đầu không chạy: nội dung chính phải hiện ngay (đo 01/12: hiệu ứng này đẩy LCP /story lên 2,1s).
    if (firstPaintRef.current) { firstPaintRef.current = false; return; }
    const el = pageRef.current;
    if (!el || prefersReducedMotion() || typeof el.animate !== 'function') return;
    const ops = pathname?.startsWith('/ops');
    // Chỉ opacity/transform (chạy trên GPU); bỏ blur vì nặng trên máy yếu.
    const anim = el.animate(
      ops
        ? [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)' }]
        : [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }],
      { duration: ops ? 720 : 420, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
    );
    return () => anim.cancel();
  }, [pathname]);

  // Thanh trên ẩn khi cuộn xuống, hiện khi cuộn lên (như Threads).
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 6) return;
      setBarHidden(y > last && y > 64);
      last = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  // Tải sẵn khung quét QR khi rảnh: bấm nút Quét QR là khung quét trượt lên ngay, không chờ tải.
  useEffect(() => {
    const t = window.setTimeout(() => { void import('@/components/consumer/QrScannerSheet'); }, 2500);
    return () => window.clearTimeout(t);
  }, []);

  const openAssistant = () => {
    haptic(10);
    const handled = !window.dispatchEvent(new CustomEvent(ASSISTANT_OPEN_EVENT, { cancelable: true }));
    if (!handled) router.push('/?tro-ly=1');
  };

  if (shellHiddenFor(pathname)) {
    return <AppShellContext.Provider value={shellValue}>{children}</AppShellContext.Provider>;
  }

  const mode = modeForPath(pathname);
  const locked = phase !== 'closed';
  const iconBtn =
    'pressable zen-focus flex h-12 w-12 items-center justify-center rounded-full text-[var(--fs-ink-strong)] hover:bg-[var(--fs-neutral-soft)]';

  return (
    <AppShellContext.Provider value={shellValue}>
      {/* Ngăn kéo nằm dưới lớp app; lộ ra khi app trượt sang phải. */}
      <div
        ref={drawerRef}
        id="app-drawer"
        aria-hidden={phase !== 'open'}
        inert={phase !== 'open' ? true : undefined}
        // Đóng xong thì ẩn ngay, không mờ dần: lúc đó app đã hết là lớp cố định nên ngăn kéo sẽ hiện đè lên trang (video 01/12).
        className={`fixed inset-y-0 left-0 z-0 w-[min(82vw,340px)] overflow-y-auto bg-[var(--fs-canvas-alt)] px-4 pb-[calc(20px+env(safe-area-inset-bottom))] pt-[calc(18px+env(safe-area-inset-top))] lg:hidden ${
          locked ? 'opacity-100 transition-opacity duration-300' : 'pointer-events-none invisible opacity-0'
        }`}
      >
        <Suspense fallback={null}>
          <NavPanel variant="drawer" mode={mode} pathname={pathname} onNavigate={closeDrawer} onOpenQr={(e) => { closeDrawer(); openQrScanner(e); }} />
        </Suspense>
      </div>

      <div className="fs-app-stage" data-locked={locked ? 'true' : undefined} data-drawer={phase === 'open' ? 'open' : undefined}>
        <header
          className={`fixed inset-x-0 top-0 z-40 border-b border-[var(--fs-border-pale)] bg-[var(--fs-canvas)]/90 backdrop-blur-md transition-transform duration-300 lg:hidden ${
            barHidden && !locked ? '-translate-y-full' : 'translate-y-0'
          }`}
          style={{ paddingTop: 'env(safe-area-inset-top)' }}
        >
          <div className="mx-auto grid h-14 max-w-[640px] grid-cols-[48px_1fr_48px] items-center px-2">
            <button type="button" onClick={phase === 'open' ? closeDrawer : openDrawer} aria-label="Mở menu" aria-expanded={phase === 'open'} aria-controls="app-drawer" className={iconBtn}>
              <Menu className="h-6 w-6" aria-hidden="true" />
            </button>
            <Link href={mode === 'specialist' ? '/ops' : '/'} aria-label="FinShield AI, về trang chủ" className="zen-focus mx-auto inline-flex min-h-[44px] items-center rounded-lg">
              <BrandLogo className="h-[22px] w-auto" pull={logo.pull} loading={logo.loading} />
            </Link>
            <button type="button" onClick={openAssistant} aria-label="Mở Trợ lý AI" className={iconBtn}>
              <Sparkles className="h-[22px] w-[22px]" aria-hidden="true" />
            </button>
          </div>
        </header>

        <Suspense fallback={null}>
          <SideRail mode={mode} pathname={pathname} onOpenQr={openQrScanner} />
        </Suspense>

        <div
          className="min-h-dvh min-w-0 pb-[calc(76px+env(safe-area-inset-bottom))] [.fs-easy-read_&]:pb-[calc(88px+env(safe-area-inset-bottom))] pt-[calc(56px+env(safe-area-inset-top))] lg:pb-0 lg:pl-[264px] lg:pt-0"
          style={locked ? { transform: `translateY(-${scrollYRef.current}px)` } : undefined}
        >
          <div ref={pageRef}>{children}</div>
        </div>

        <BottomNav mode={mode} pathname={pathname} onOpenQr={openQrScanner} />
        {mode === 'specialist' && <SpecialistFx />}

        {locked && (
          <button
            type="button"
            aria-label="Đóng menu"
            onClick={closeDrawer}
            className={`absolute inset-0 z-[70] bg-black transition-opacity duration-500 ${phase === 'open' ? 'opacity-40' : 'opacity-0'}`}
          />
        )}
      </div>

      <Toaster />

      {qrScannerOpen && (
        <QrScannerSheet
          open={qrScannerOpen}
          onClose={closeQrScanner}
          returnFocusRef={lastQrTriggerRef}
        />
      )}
    </AppShellContext.Provider>
  );
}
