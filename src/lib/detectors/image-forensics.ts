import sharp from 'sharp';
import { MAX_CLIENT_IMAGE_BYTES } from '@/shared/constants';
import type { BoundingZone, ClientImageMeta, ForensicsSignal } from '@/shared/types';

const MAX_IMAGE_PIXELS = 4_000_000;
const GRID_SIZE = 8;
const unreadableImage: ForensicsSignal = {
  id: 'img-unreadable', layer: 'DETERMINISTIC', category: 'IMAGE_FORENSICS', severity: 'CAUTION',
  title: 'Chưa thể kiểm tra ảnh',
  evidence: 'Ảnh không đọc được hoặc vượt giới hạn xử lý. Vui lòng tải lại ảnh rõ nét.',
  scoreDelta: 0,
};

const EDITING_SOFTWARE_KEYWORDS = [
  'photoshop',
  'adobe',
  'gimp',
  'canva',
  'picsart',
  'snapseed',
  'lightroom',
  'pixelmator',
  'corel',
  'figma',
  'paint.net',
  'meitu',
  'beautyplus',
  'fotor',
  'affinity',
];

function computeMedian(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

async function computeGridEla(
  origBuffer: Buffer,
): Promise<{ elaScore: number; bboxZone: BoundingZone } | null> {
  const { data: origData, info } = await sharp(origBuffer, { limitInputPixels: MAX_IMAGE_PIXELS })
    .removeAlpha()
    .toColourspace('srgb')
    .raw()
    .toBuffer({ resolveWithObject: true });

  const reencodedJpeg = await sharp(origBuffer, { limitInputPixels: MAX_IMAGE_PIXELS })
    .jpeg({ quality: 90 })
    .toBuffer();

  const { data: reData } = await sharp(reencodedJpeg, { limitInputPixels: MAX_IMAGE_PIXELS })
    .removeAlpha()
    .toColourspace('srgb')
    .raw()
    .toBuffer({ resolveWithObject: true });

  if (origData.length !== reData.length || info.width < GRID_SIZE || info.height < GRID_SIZE) {
    return null;
  }

  const cellSums = new Float64Array(GRID_SIZE * GRID_SIZE);
  const cellCounts = new Uint32Array(GRID_SIZE * GRID_SIZE);
  const channels = info.channels;

  for (let y = 0; y < info.height; y++) {
    const row = Math.min(GRID_SIZE - 1, Math.floor((y * GRID_SIZE) / info.height));
    for (let x = 0; x < info.width; x++) {
      const col = Math.min(GRID_SIZE - 1, Math.floor((x * GRID_SIZE) / info.width));
      const idx = (y * info.width + x) * channels;
      let diff = 0;
      for (let c = 0; c < channels; c++) {
        diff += Math.abs(origData[idx + c] - reData[idx + c]);
      }
      const cellIdx = row * GRID_SIZE + col;
      cellSums[cellIdx] += diff / channels;
      cellCounts[cellIdx] += 1;
    }
  }

  const cellMeans: number[] = [];
  let peakDiff = -1;
  let peakCellIdx = 0;

  for (let i = 0; i < cellSums.length; i++) {
    const mean = cellCounts[i] > 0 ? cellSums[i] / cellCounts[i] : 0;
    cellMeans.push(mean);
    if (mean > peakDiff) {
      peakDiff = mean;
      peakCellIdx = i;
    }
  }

  const medianDiff = computeMedian(cellMeans);
  const deviation = Math.max(0, peakDiff - medianDiff);
  const elaScore = Math.min(100, Math.round(deviation * 4));
  const peakRow = Math.floor(peakCellIdx / GRID_SIZE);
  const peakCol = peakCellIdx % GRID_SIZE;

  return {
    elaScore,
    bboxZone: {
      x: peakCol / GRID_SIZE,
      y: peakRow / GRID_SIZE,
      w: 1 / GRID_SIZE,
      h: 1 / GRID_SIZE,
    },
  };
}

/**
 * Analyzes image EXIF software metadata and 8x8 Error Level Analysis (ELA).
 * Down-weights ELA when the client already re-encoded the image.
 */
export async function analyzeImageForensics(
  imageBase64: string,
  meta?: ClientImageMeta,
): Promise<{ elaScore: number; signals: ForensicsSignal[] }> {
  const signals: ForensicsSignal[] = [];

  if (meta?.softwareTag) {
    const tagLower = meta.softwareTag.toLowerCase();
    const matchedSoftware = EDITING_SOFTWARE_KEYWORDS.find((kw) => tagLower.includes(kw));
    if (matchedSoftware) {
      signals.push({
        id: 'img-software-tag',
        layer: 'DETERMINISTIC',
        category: 'IMAGE_FORENSICS',
        severity: 'HIGH',
        title: 'Ảnh có dấu hiệu chỉnh sửa',
        evidence: `Phần mềm chỉnh sửa trong metadata: ${matchedSoftware}`,
        scoreDelta: 35,
      });
    }
  }

  const cleanB64 = imageBase64.replace(/^data:image\/[\w.+-]+;base64,/i, '');
  if (!cleanB64 || cleanB64.length > Math.ceil(MAX_CLIENT_IMAGE_BYTES / 3) * 4) {
    return { elaScore: 0, signals: [...signals, unreadableImage] };
  }

  try {
    const buffer = Buffer.from(cleanB64, 'base64');
    if (meta?.wasReencoded) {
      // Decode the pixels even when ELA is skipped; headers alone can survive truncation.
      await sharp(buffer, { limitInputPixels: MAX_IMAGE_PIXELS }).resize(1, 1).raw().toBuffer();
      signals.push({
        id: 'img-ela-reencoded', layer: 'DETERMINISTIC', category: 'IMAGE_FORENSICS', severity: 'SAFE',
        title: 'Ảnh đã nén lại tại trình duyệt', evidence: 'Bỏ qua ELA trên ảnh đã nén lại.', scoreDelta: 0,
      });
      return { elaScore: 0, signals };
    }
    const ela = await computeGridEla(buffer);
    if (!ela) return { elaScore: 0, signals };

    if (ela.elaScore >= 65) {
      signals.push({
        id: 'img-ela-anomaly',
        layer: 'DETERMINISTIC',
        category: 'IMAGE_FORENSICS',
        severity: 'CRITICAL',
        title: 'Phát hiện bất thường nhiễu nén ELA cục bộ',
        evidence: `Điểm lệch ELA 8x8 đạt ${ela.elaScore}/100 tại vùng nghi ngờ chỉnh sửa.`,
        scoreDelta: 45,
        bboxZone: ela.bboxZone,
      });
    } else if (ela.elaScore >= 40) {
      signals.push({
        id: 'img-ela-caution',
        layer: 'DETERMINISTIC',
        category: 'IMAGE_FORENSICS',
        severity: 'HIGH',
        title: 'Vùng ảnh có chênh lệch nén ELA đáng chú ý',
        evidence: `Điểm lệch ELA 8x8 đạt ${ela.elaScore}/100.`,
        scoreDelta: 25,
        bboxZone: ela.bboxZone,
      });
    }

    return { elaScore: ela.elaScore, signals };
  } catch {
    return { elaScore: 0, signals: [...signals, unreadableImage] };
  }
}
