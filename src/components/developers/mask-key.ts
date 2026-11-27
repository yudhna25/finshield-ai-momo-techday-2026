/** Che khoá khi hiển thị (giữ tiền tố + 4 ký tự cuối). Bản sao chép vẫn dùng khoá đầy đủ. */
export function maskSandboxKey(key: string): string {
  if (key.length <= 12) return key;
  return `${key.slice(0, 8)}••••••••${key.slice(-4)}`;
}
