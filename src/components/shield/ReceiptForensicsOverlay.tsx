'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Eye,
  EyeOff,
  FileSearch2,
  Flame,
  QrCode,
  ScanLine,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { PreparedImage } from '@/components/consumer/ImageCompressor';
import type { ForensicsSignal } from '@/shared/types';
import {
  computeClientElaFromDataUrl,
  elaIntensityToVisual,
  type ElaHeatmapResult,
} from './ela-heatmap';

export interface ReceiptForensicsOverlayProps {
  image: PreparedImage;
  isScanning: boolean;
  signals?: ForensicsSignal[];
}

type OverlayViewMode = 'ela' | 'boxes' | 'raw';

function formatBboxBadge(sig: ForensicsSignal): string {
  if (sig.id.includes('ela')) return 'ELA 8×8';
  if (sig.layer === 'VISION_AI') return 'ELA / Vision';
  return 'EXIF';
}

export function normalizeBboxStyle(bbox: NonNullable<ForensicsSignal['bboxZone']>) {
  const clamp = (n: number) => Math.max(0, Math.min(1, Number.isFinite(n) ? n : 0));
  const x = clamp(bbox.x);
  const y = clamp(bbox.y);
  const w = Math.max(0.06, Math.min(1 - x, clamp(bbox.w)));
  const h = Math.max(0.05, Math.min(1 - y, clamp(bbox.h)));
  return {
    left: `${(x * 100).toFixed(1)}%`,
    top: `${(y * 100).toFixed(1)}%`,
    width: `${(w * 100).toFixed(1)}%`,
    height: `${(h * 100).toFixed(1)}%`,
  };
}

function formatBytes(bytes: number) {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/**
 * ZEN Kaiz ScannerViewport × Evidence Noir Forensic X-Ray (ADR-006 + ADR-008 A5):
 * - While scanning: animated `zen-scan` laser beam + viewfinder corners.
 * - Client-side ELA Heatmap (JPEG Q≈90 canvas re-encode): multi-cell error-level grid + X-Ray scanline,
 *   without modifying the server upload contract.
 * - Server-verified `bboxZone` interactive callout boxes layered cleanly on top.
 */
export function ReceiptForensicsOverlay({
  image,
  isScanning,
  signals = [],
}: ReceiptForensicsOverlayProps) {
  const [viewMode, setViewMode] = useState<OverlayViewMode>('ela');
  const [activeSignalId, setActiveSignalId] = useState<string | null>(null);
  const [heatmap, setHeatmap] = useState<ElaHeatmapResult | null>(null);

  useEffect(() => {
    let alive = true;
    setHeatmap(null);
    void computeClientElaFromDataUrl(image.imageBase64).then((result) => {
      if (alive) setHeatmap(result);
    });
    return () => {
      alive = false;
    };
  }, [image.imageBase64]);

  const boxedSignals = useMemo(
    () =>
      signals.filter(
        (s): s is ForensicsSignal & { bboxZone: NonNullable<ForensicsSignal['bboxZone']> } =>
          Boolean(s.bboxZone),
      ),
    [signals],
  );

  const selectedSignal = useMemo(() => {
    if (boxedSignals.length === 0) return null;
    return boxedSignals.find((s) => s.id === activeSignalId) ?? boxedSignals[0];
  }, [boxedSignals, activeSignalId]);

  const meta = image.clientImageMeta;
  const hasTamperSignals = boxedSignals.length > 0 || Boolean(meta.softwareTag);
  const showHeatmap = !isScanning && viewMode === 'ela' && heatmap !== null;
  const showBoxes = !isScanning && viewMode !== 'raw' && boxedSignals.length > 0;
  const showToggle = !isScanning && (boxedSignals.length > 0 || heatmap !== null);

  return (
    <section
      aria-label="Khung soi pháp y hình ảnh (Forensic X-Ray)"
      className="zen-card animate-zen-fade-up overflow-hidden"
    >
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--fs-border-pale)] px-4 py-3">
        <div className="flex items-center gap-2">
          <span
            className={`flex h-7 w-7 items-center justify-center rounded-lg ${
              isScanning
                ? 'bg-[var(--fs-brand-soft)] text-[var(--fs-brand)]'
                : hasTamperSignals
                  ? 'bg-[var(--fs-danger-soft)] text-[var(--fs-danger)]'
                  : 'bg-[var(--fs-safe-soft)] text-[var(--fs-safe)]'
            }`}
          >
            {isScanning ? (
              <ScanLine className="h-4 w-4" aria-hidden="true" />
            ) : (
              <FileSearch2 className="h-4 w-4" aria-hidden="true" />
            )}
          </span>
          <div>
            <h2 className="text-[13px] font-semibold tracking-[-0.015em] text-[var(--fs-ink-strong)]">
              Soi pháp y hình ảnh (X-Ray)
            </h2>
            <p className="font-mono text-[10.5px] text-[var(--fs-ink-muted)]">
              {meta.width}×{meta.height}px · {formatBytes(meta.originalBytes)} ·{' '}
              {meta.wasReencoded ? 'Tối ưu nén' : 'Nguyên byte ELA'}
            </p>
          </div>
        </div>

        {showToggle && (
          <div
            role="tablist"
            aria-label="Chế độ xem pháp y ảnh"
            className="inline-flex flex-wrap items-center rounded-full border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] p-0.5 text-[11px]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'ela'}
              onClick={() => setViewMode('ela')}
              className={`pressable inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-medium ${
                viewMode === 'ela'
                  ? 'bg-[var(--fs-neutral-solid)] text-[var(--fs-on-neutral)]'
                  : 'text-[var(--fs-ink-muted)] hover:text-[var(--fs-ink-strong)]'
              }`}
            >
              <Flame className="h-3 w-3" aria-hidden="true" />
              Heatmap ELA
            </button>
            {boxedSignals.length > 0 && (
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'boxes'}
                onClick={() => setViewMode('boxes')}
                className={`pressable inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-medium ${
                  viewMode === 'boxes'
                    ? 'bg-[var(--fs-neutral-solid)] text-[var(--fs-on-neutral)]'
                    : 'text-[var(--fs-ink-muted)] hover:text-[var(--fs-ink-strong)]'
                }`}
              >
                <Eye className="h-3 w-3" aria-hidden="true" />
                Vùng ({boxedSignals.length})
              </button>
            )}
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'raw'}
              onClick={() => setViewMode('raw')}
              className={`pressable inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-medium ${
                viewMode === 'raw'
                  ? 'bg-[var(--fs-neutral-solid)] text-[var(--fs-on-neutral)]'
                  : 'text-[var(--fs-ink-muted)] hover:text-[var(--fs-ink-strong)]'
              }`}
            >
              <EyeOff className="h-3 w-3" aria-hidden="true" />
              Ảnh gốc
            </button>
          </div>
        )}
      </div>

      {/* Scanner Viewport */}
      <div className="relative flex min-h-[240px] items-center justify-center overflow-hidden bg-[#0E0E10] p-4">
        <div className="relative inline-block max-w-full overflow-hidden rounded-xl ring-1 ring-white/10">
          <img
            src={image.imageBase64}
            alt="Ảnh đang được soi pháp y"
            className="block max-h-[380px] w-auto max-w-full object-contain"
          />

          {/* A5: Client-side Multi-Cell ELA Heatmap Grid + Subtle X-Ray Scanline */}
          {showHeatmap && heatmap && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
              <svg
                viewBox={`0 0 ${heatmap.cols} ${heatmap.rows}`}
                preserveAspectRatio="none"
                className="h-full w-full"
              >
                {heatmap.cells.map((cell) => {
                  const visual = elaIntensityToVisual(cell.intensity);
                  return (
                    <rect
                      key={`${cell.row}-${cell.col}`}
                      x={cell.col}
                      y={cell.row}
                      width={1}
                      height={1}
                      fill={visual.fill}
                      stroke={visual.stroke}
                      strokeWidth={0.04}
                    />
                  );
                })}
                {heatmap.hasAnomaly && (
                  <rect
                    x={heatmap.peakCol}
                    y={heatmap.peakRow}
                    width={1}
                    height={1}
                    fill="none"
                    stroke="#FFC4B5"
                    strokeWidth={0.12}
                  />
                )}
              </svg>

              {/* Evidence Noir X-Ray Scanline Sweep */}
              <div className="animate-zen-scan absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-transparent via-[rgba(73,155,255,0.22)] to-transparent">
                <div className="absolute inset-x-0 top-1/2 h-[1.5px] bg-[#499BFF]/80 shadow-[0_0_10px_rgba(73,155,255,0.75)]" />
              </div>
            </div>
          )}

          {/* Live Laser Sweep while analyzing */}
          {isScanning && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
              <div className="animate-zen-scan absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-transparent via-[rgba(242,99,202,0.38)] to-transparent">
                <div className="absolute inset-x-0 top-1/2 h-[2px] bg-[#F263CA] shadow-[0_0_14px_#F263CA]" />
              </div>
              {/* Viewfinder corner brackets */}
              <span className="absolute left-2.5 top-2.5 h-4 w-4 border-l-2 border-t-2 border-[#F263CA]" />
              <span className="absolute right-2.5 top-2.5 h-4 w-4 border-r-2 border-t-2 border-[#F263CA]" />
              <span className="absolute bottom-2.5 left-2.5 h-4 w-4 border-b-2 border-l-2 border-[#3FAB53]" />
              <span className="absolute bottom-2.5 right-2.5 h-4 w-4 border-b-2 border-r-2 border-[#3FAB53]" />
            </div>
          )}

          {/* Interactive Forensic Bounding Boxes (Server-verified) */}
          {showBoxes && (
            <div className="absolute inset-0 z-10">
              {boxedSignals.map((sig, idx) => {
                const isSelected = selectedSignal?.id === sig.id;
                const style = normalizeBboxStyle(sig.bboxZone);
                const isHigh = sig.severity === 'CRITICAL' || sig.severity === 'HIGH';
                return (
                  <button
                    key={sig.id}
                    type="button"
                    data-fs-overlay="true"
                    onClick={() => setActiveSignalId(sig.id)}
                    style={style}
                    aria-label={`Vùng nghi vấn ${idx + 1}: ${sig.title}`}
                    className={`zen-focus group absolute rounded-md border-2 transition-all ${
                      isHigh
                        ? isSelected
                          ? 'border-[#FB6743] bg-[#FB6743]/22 shadow-[0_0_0_2px_rgba(251,103,67,0.35)]'
                          : 'border-[#FB6743]/80 bg-[#FB6743]/12 hover:bg-[#FB6743]/20'
                        : isSelected
                          ? 'border-[#FFC759] bg-[#FFC759]/22 shadow-[0_0_0_2px_rgba(255,199,89,0.35)]'
                          : 'border-[#FFC759]/80 bg-[#FFC759]/12 hover:bg-[#FFC759]/20'
                    }`}
                  >
                    <span
                      className={`absolute -top-6 left-0 inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold text-white shadow-sm ${
                        isHigh ? 'bg-[#D9381E]' : 'bg-[#C26D00]'
                      }`}
                    >
                      #{idx + 1} {formatBboxBadge(sig)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {isScanning && (
          <div className="zen-glass absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-white/15 px-3.5 py-1.5 font-mono text-[11px] font-medium text-white">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#F263CA]" aria-hidden="true" />
              Đang kiểm định EXIF · ELA 8×8 · Vision AI...
            </span>
          </div>
        )}
      </div>

      {/* Client ELA Heatmap Legend Bar */}
      {showHeatmap && heatmap && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] px-3.5 py-2 font-mono text-[10.5px] text-[var(--fs-ink-muted)]">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-[var(--fs-ink-strong)]">
              ELA Client ({heatmap.cols}×{heatmap.rows} · JPEG Q90)
            </span>
            {meta.wasReencoded ? (
              <span>Ảnh đã nén trước · chỉ tham khảo</span>
            ) : (
              <span className="tabular-nums">Độ lệch cục bộ {heatmap.elaScore}/100</span>
            )}
          </div>
          <div className="flex items-center gap-1.5" aria-label="Thang màu sai khác ELA">
            <span>Thấp</span>
            <span
              className="inline-block h-2 w-16 rounded-full"
              style={{
                background: 'linear-gradient(90deg, rgba(73,155,255,0.45), rgba(255,199,89,0.75), rgba(251,103,67,0.9))',
              }}
              aria-hidden="true"
            />
            <span>Cao</span>
          </div>
        </div>
      )}

      {/* Forensic Metadata & Selected Anomaly Callout */}
      <div className="space-y-2.5 p-3.5">
        {boxedSignals.length > 1 && !isScanning && (
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Chọn vùng nghi vấn trên ảnh">
            {boxedSignals.map((sig, idx) => {
              const active = selectedSignal?.id === sig.id;
              return (
                <button
                  key={sig.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveSignalId(sig.id)}
                  className={`pressable zen-focus inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[10.5px] font-semibold ${
                    active
                      ? 'border-[var(--fs-danger-border)] bg-[var(--fs-danger)] text-[var(--fs-on-danger)]'
                      : 'border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] text-[var(--fs-ink-muted)] hover:text-[var(--fs-ink-strong)]'
                  }`}
                >
                  <span>#{idx + 1}</span>
                  <span>{formatBboxBadge(sig)}</span>
                </button>
              );
            })}
          </div>
        )}

        {selectedSignal && !isScanning && (
          <div className="rounded-xl border border-[var(--fs-danger-border)] bg-[var(--fs-danger-soft)] p-3">
            <div className="flex items-start justify-between gap-2">
              <p className="flex items-start gap-1.5 text-xs font-semibold text-[var(--fs-danger-ink)]">
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--fs-danger)]" aria-hidden="true" />
                {selectedSignal.title}
              </p>
              <span className="shrink-0 rounded-full bg-[var(--fs-surface)] px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-[var(--fs-danger)]">
                +{selectedSignal.scoreDelta} điểm
              </span>
            </div>
            <p className="mt-1 text-[12px] leading-relaxed text-[var(--fs-ink-base)]">
              {selectedSignal.evidence}
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10.5px]">
          {meta.softwareTag ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--fs-danger-border)] bg-[var(--fs-danger-soft)] px-2.5 py-1 text-[var(--fs-danger-ink)]">
              <ShieldAlert className="h-3 w-3" aria-hidden="true" />
              EXIF: {meta.softwareTag}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] px-2.5 py-1 text-[var(--fs-ink-muted)]">
              <ShieldCheck className="h-3 w-3 text-[var(--fs-safe)]" aria-hidden="true" />
              Không có chữ ký phần mềm sửa ảnh
            </span>
          )}

          {meta.imageSha256 && (
            <span className="rounded-full border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] px-2.5 py-1 text-[var(--fs-ink-muted)]">
              SHA-256: {meta.imageSha256.slice(0, 12)}…
            </span>
          )}

          {image.decodedQrPayload && (
            <span className="inline-flex max-w-full items-center gap-1 rounded-full border border-[var(--fs-info-border)] bg-[var(--fs-info-soft)] px-2.5 py-1 text-[var(--fs-info-ink)]">
              <QrCode className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="truncate">QR: {image.decodedQrPayload.slice(0, 48)}</span>
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
