import React from 'react';

interface BrandLogoProps {
  dark?: boolean;
}

export function BrandLogo({ dark = false }: BrandLogoProps) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className="relative flex h-8 w-8 items-center justify-center rounded-xl shadow-sm"
        style={{
          background: 'linear-gradient(135deg, #D82D8B 0%, #059669 100%)',
        }}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="h-4.5 w-4.5 text-white" fill="none" stroke="currentColor" strokeWidth="2.2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.5 12.2l2.3 2.3 4.7-4.8" />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span className={`text-sm font-bold tracking-tight ${dark ? 'text-slate-50' : 'text-slate-900'}`}>
          FinShield <span className="text-[#D82D8B]">AI</span>
        </span>
        <span className={`text-[10px] font-medium ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
          Lá chắn An toàn Số
        </span>
      </span>
    </span>
  );
}
