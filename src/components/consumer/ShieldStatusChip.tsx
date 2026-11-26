'use client';

import React from 'react';

interface ShieldStatusChipProps {
  status: 'loading' | 'ready' | 'error';
  count: number;
}

/** Chip nhỏ dưới tiêu đề: "● Lá chắn trực tuyến · Đang áp dụng N luật phòng vệ". */
export function ShieldStatusChip({ status, count }: ShieldStatusChipProps) {
  if (status === 'error') return null; // lỗi tải danh sách không đáng làm phiền người dùng
  return (
    <p
      className="mt-3 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800"
      aria-live="polite"
    >
      <span className="relative flex h-2 w-2" aria-hidden="true">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60 motion-reduce:hidden" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
      </span>
      {status === 'loading' ? (
        'Lá chắn trực tuyến'
      ) : (
        <>
          Lá chắn trực tuyến · Đang áp dụng {count} luật phòng vệ
        </>
      )}
    </p>
  );
}
