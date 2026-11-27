interface BrandLogoProps {
  /** Ẩn dòng phụ (dùng ở /guardian và màn hẹp). */
  compact?: boolean;
}

/** Ô voxel 3×3: các ô sáng là "vết bị lộ" dưới đèn soi — dấu hiệu của thế giới "Bằng chứng nổi khối". */
const LIT = new Set([1, 3, 4, 7]);

export function BrandLogo({ compact = false }: BrandLogoProps) {
  return (
    <span className="inline-flex select-none items-center gap-2.5">
      <span className="grid h-[22px] w-[22px] shrink-0 grid-cols-3 grid-rows-3 gap-[2px]" aria-hidden="true">
        {Array.from({ length: 9 }, (_, i) => (
          <span
            key={i}
            className={`rounded-[1px] ${LIT.has(i) ? 'bg-[var(--fs-brand)]' : 'bg-[var(--fs-border-strong)]'}`}
          />
        ))}
      </span>
      <span className="flex flex-col leading-none">
        <span className="font-display text-[18px] font-bold tracking-[-0.01em] text-[var(--fs-ink-strong)]">
          FinShield AI
        </span>
        {!compact && (
          <span className="mt-1 hidden text-[11px] font-medium text-[var(--fs-ink-muted)] xl:block">
            Soi bằng chứng trước khi tiền rời ví
          </span>
        )}
      </span>
    </span>
  );
}
