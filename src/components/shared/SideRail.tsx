'use client';

import React from 'react';
import { NavPanel } from './NavPanel';
import type { AppMode } from './nav-config';

interface SideRailProps {
  mode: AppMode;
  pathname: string | null;
  onOpenQr: (event?: React.MouseEvent<HTMLButtonElement>) => void;
}

/**
 * Thanh bên trái cố định trên máy tính (≥ lg), cùng nội dung với ngăn kéo điện thoại (kiểu Threads):
 * logo · điều hướng · Đăng cảnh báo · Dễ đọc / Sáng-Tối · bộ lọc bảng tin · Hướng dẫn · công tắc chế độ.
 */
export function SideRail({ mode, pathname, onOpenQr }: SideRailProps) {
  return (
    <aside
      aria-label={mode === 'specialist' ? 'Điều hướng chuyên viên' : 'Điều hướng chính'}
      className="fixed inset-y-0 left-0 z-30 hidden w-[264px] overflow-y-auto border-r border-[var(--fs-border-pale)] bg-[var(--fs-canvas)] px-4 py-5 lg:block"
    >
      <NavPanel variant="rail" mode={mode} pathname={pathname} onOpenQr={onOpenQr} />
    </aside>
  );
}
