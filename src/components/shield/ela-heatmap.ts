export const CLIENT_ELA_JPEG_QUALITY = 0.9;
export const CLIENT_ELA_GRID_COLS = 16;
export const CLIENT_ELA_GRID_ROWS = 12;
/** Preserve native pixels up to 1280px so JPEG 8x8 DCT tampering noise is not blurred away by downscaling. */
export const CLIENT_ELA_MAX_DIM = 1280;

export interface ElaHeatmapCell {
  row: number;
  col: number;
  rawDiff: number;
  deviation: number;
  /** Normalized anomaly intensity in [0, 1] relative to the image median error level. */
  intensity: number;
}

export interface ElaHeatmapResult {
  cols: number;
  rows: number;
  cells: ElaHeatmapCell[];
  peakRow: number;
  peakCol: number;
  medianDiff: number;
  peakDiff: number;
  elaScore: number;
  hasAnomaly: boolean;
}

function computeMedian(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

/**
 * Pure client-side ELA (Error Level Analysis) grid calculation over two RGBA pixel buffers
 * (original decoded pixels vs. canvas JPEG Q≈90 re-encoded pixels).
 */
export function computeElaHeatmapGrid(
  origRgba: Uint8ClampedArray,
  reencodedRgba: Uint8ClampedArray,
  width: number,
  height: number,
  cols = CLIENT_ELA_GRID_COLS,
  rows = CLIENT_ELA_GRID_ROWS,
): ElaHeatmapResult | null {
  if (width < cols || height < rows || cols < 1 || rows < 1) return null;
  const expectedLen = width * height * 4;
  if (origRgba.length < expectedLen || reencodedRgba.length < expectedLen) return null;

  const totalCells = cols * rows;
  const cellSums = new Float64Array(totalCells);
  const cellCounts = new Uint32Array(totalCells);

  for (let y = 0; y < height; y++) {
    const row = Math.min(rows - 1, Math.floor((y * rows) / height));
    for (let x = 0; x < width; x++) {
      const col = Math.min(cols - 1, Math.floor((x * cols) / width));
      const idx = (y * width + x) * 4;
      const diff =
        (Math.abs(origRgba[idx] - reencodedRgba[idx]) +
          Math.abs(origRgba[idx + 1] - reencodedRgba[idx + 1]) +
          Math.abs(origRgba[idx + 2] - reencodedRgba[idx + 2])) /
        3;
      const cellIdx = row * cols + col;
      cellSums[cellIdx] += diff;
      cellCounts[cellIdx] += 1;
    }
  }

  const rawMeans: number[] = [];
  let peakDiff = -1;
  let peakIdx = 0;
  for (let i = 0; i < totalCells; i++) {
    const mean = cellCounts[i] > 0 ? cellSums[i] / cellCounts[i] : 0;
    rawMeans.push(mean);
    if (mean > peakDiff) {
      peakDiff = mean;
      peakIdx = i;
    }
  }

  const medianDiff = computeMedian(rawMeans);
  const maxDeviation = Math.max(0, peakDiff - medianDiff);
  // Floor denominator prevents uniform/clean images from amplifying tiny 1-2 LSB JPEG noise into false red blocks.
  const normSpan = Math.max(maxDeviation, 6);
  const elaScore = Math.min(100, Math.round(maxDeviation * 4));

  const cells: ElaHeatmapCell[] = rawMeans.map((rawDiff, idx) => {
    const deviation = Math.max(0, rawDiff - medianDiff);
    const intensity = Math.max(0, Math.min(1, deviation / normSpan));
    return {
      row: Math.floor(idx / cols),
      col: idx % cols,
      rawDiff,
      deviation,
      intensity,
    };
  });

  return {
    cols,
    rows,
    cells,
    peakRow: Math.floor(peakIdx / cols),
    peakCol: peakIdx % cols,
    medianDiff,
    peakDiff,
    elaScore,
    hasAnomaly: elaScore >= 24,
  };
}

export function elaIntensityToVisual(intensity: number): {
  fill: string;
  stroke: string;
  tier: 'low' | 'mid' | 'high' | 'hot';
} {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(intensity) ? intensity : 0));
  if (clamped >= 0.68) {
    return {
      fill: `rgba(255, 90, 90, ${(0.42 + clamped * 0.34).toFixed(2)})`,
      stroke: 'rgba(255, 196, 181, 0.72)',
      tier: 'hot',
    };
  }
  if (clamped >= 0.42) {
    return {
      fill: `rgba(255, 178, 63, ${(0.28 + clamped * 0.3).toFixed(2)})`,
      stroke: 'rgba(255, 223, 158, 0.44)',
      tier: 'high',
    };
  }
  if (clamped >= 0.18) {
    return {
      fill: `rgba(245, 245, 245, ${(0.12 + clamped * 0.28).toFixed(2)})`,
      stroke: 'rgba(245, 245, 245, 0.22)',
      tier: 'mid',
    };
  }
  return {
    fill: 'rgba(14, 14, 16, 0.04)',
    stroke: 'rgba(255, 255, 255, 0.06)',
    tier: 'low',
  };
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Không thể tải ảnh vào canvas ELA'));
    img.src = src;
  });
}

/**
 * Browser-only runner: decodes the uploaded data URL onto an offscreen canvas,
 * re-encodes to JPEG at quality ≈ 0.90, and computes the multi-cell ELA heatmap grid.
 * Does not touch the server or modify the upload contract.
 */
export async function computeClientElaFromDataUrl(
  imageDataUrl: string,
  options?: { maxDim?: number; quality?: number; cols?: number; rows?: number },
): Promise<ElaHeatmapResult | null> {
  if (typeof document === 'undefined' || !imageDataUrl) return null;

  const maxDim = options?.maxDim ?? CLIENT_ELA_MAX_DIM;
  const quality = options?.quality ?? CLIENT_ELA_JPEG_QUALITY;
  const cols = options?.cols ?? CLIENT_ELA_GRID_COLS;
  const rows = options?.rows ?? CLIENT_ELA_GRID_ROWS;

  try {
    const origImg = await loadImageElement(imageDataUrl);
    const natW = origImg.naturalWidth || origImg.width;
    const natH = origImg.naturalHeight || origImg.height;
    if (natW < cols || natH < rows) return null;

    const scale = Math.min(1, maxDim / Math.max(natW, natH));
    const width = Math.max(cols, Math.round(natW * scale));
    const height = Math.max(rows, Math.round(natH * scale));

    const origCanvas = document.createElement('canvas');
    origCanvas.width = width;
    origCanvas.height = height;
    const origCtx = origCanvas.getContext('2d', { willReadFrequently: true });
    if (!origCtx) return null;

    origCtx.fillStyle = '#ffffff';
    origCtx.fillRect(0, 0, width, height);
    origCtx.drawImage(origImg, 0, 0, width, height);
    const origRgba = origCtx.getImageData(0, 0, width, height).data;

    const reencodedUrl = origCanvas.toDataURL('image/jpeg', quality);
    if (!reencodedUrl.startsWith('data:image/jpeg')) return null;

    const reImg = await loadImageElement(reencodedUrl);
    const reCanvas = document.createElement('canvas');
    reCanvas.width = width;
    reCanvas.height = height;
    const reCtx = reCanvas.getContext('2d', { willReadFrequently: true });
    if (!reCtx) return null;

    reCtx.drawImage(reImg, 0, 0, width, height);
    const reRgba = reCtx.getImageData(0, 0, width, height).data;

    return computeElaHeatmapGrid(origRgba, reRgba, width, height, cols, rows);
  } catch {
    return null;
  }
}
