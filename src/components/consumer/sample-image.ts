import type { PreparedImage } from './ImageCompressor';

/**
 * Tải ảnh mẫu tổng hợp của một tình huống thử nhanh (vd /samples/sample-bill-tampered.jpg)
 * và cho chạy qua đúng đường xử lý như ảnh người dùng tải lên (EXIF, SHA-256, QR, nén).
 * Lỗi thì trả null: tình huống mẫu vẫn chạy được bằng chữ.
 */
export async function loadSampleImage(path: string): Promise<PreparedImage | null> {
  try {
    const res = await fetch(path);
    if (!res.ok) return null;
    const blob = await res.blob();
    const name = path.split('/').pop() ?? 'sample';
    const file = new File([blob], name, { type: blob.type || (name.endsWith('.png') ? 'image/png' : 'image/jpeg') });
    const { processUploadedImage } = await import('./ImageCompressor');
    return await processUploadedImage(file);
  } catch (err) {
    console.warn('[samples] could not load', path, err);
    return null;
  }
}
