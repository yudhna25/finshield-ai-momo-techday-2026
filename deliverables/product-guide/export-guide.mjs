// Xuất hướng dẫn 1 trang A4: mẫu HTML -> HTML đã điền -> PDF bằng Microsoft Edge chạy ẩn.
//
//   node deliverables/product-guide/export-guide.mjs "https://link-live.vercel.app" "MA-OPS"
//
// Tham số 1 là link sản phẩm (mặc định link production), tham số 2 là mã /ops (hoặc OPS_DEMO_PASSCODE).
// Mã /ops chỉ nằm trong file .html/.pdf sinh ra, không commit vào mẫu.
import { readFileSync, writeFileSync, existsSync, rmSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import QRCode from 'qrcode';
import sharp from 'sharp';

const here = dirname(fileURLToPath(import.meta.url));
const base = join(here, 'FinShield_AI_Huong_Dan_Su_Dung');
const link = process.argv[2] ?? process.env.FINSHIELD_LIVE_URL ?? 'https://finshield-ai-phi.vercel.app';
const passcode = process.argv[3] ?? process.env.OPS_DEMO_PASSCODE;
if (!passcode) {
  console.error('Thiếu mã /ops: truyền tham số 2 hoặc đặt OPS_DEMO_PASSCODE.');
  process.exit(1);
}

const qr = await QRCode.toString(link, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#0b0b0d', light: '#ffffff' } });
let html = readFileSync(`${base}.template.html`, 'utf8')
  .replaceAll('{{QR_SVG}}', qr)
  .replaceAll('{{LINK_HOST}}', link.replace(/^https?:\/\//, '').replace(/\/$/, ''))
  .replaceAll('{{LINK}}', link.replace(/\/$/, ''))
  .replaceAll('{{OPS_PASSCODE}}', passcode);

// Ảnh gốc là PNG 3x (vài trăm KB mỗi ảnh): nén thành JPEG ~2x độ phân giải in rồi nhúng thẳng,
// để PDF dưới 1 MB. data-crop="x,y,w,h" (toạ độ ảnh gốc) cắt trước khi thu nhỏ.
const imgTags = [...html.matchAll(/<img src="([^"]+)"(?: data-crop="([\d,]+)")?/g)];
for (const [tag, src, crop] of imgTags) {
  let img = sharp(join(here, src));
  if (crop) {
    const [left, top, width, height] = crop.split(',').map(Number);
    img = img.extract({ left, top, width, height });
  }
  const jpg = await img.resize({ width: crop ? 900 : 420, withoutEnlargement: true }).jpeg({ quality: 78, mozjpeg: true }).toBuffer();
  html = html.replace(tag, `<img src="data:image/jpeg;base64,${jpg.toString('base64')}"`);
}
writeFileSync(`${base}.html`, html);
console.log(`HTML: ${base}.html`);

const edge = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
].find((p) => existsSync(p));
if (!edge) {
  console.log('Không thấy Microsoft Edge: mở file HTML và in ra PDF (A4, lề 0) bằng tay.');
  process.exit(0);
}
rmSync(`${base}.pdf`, { force: true });
execFileSync(edge, [
  '--headless=new',
  '--disable-gpu',
  '--no-pdf-header-footer',
  '--virtual-time-budget=5000',
  `--print-to-pdf=${base}.pdf`,
  pathToFileURL(`${base}.html`).href,
]);
// Edge có thể trả về trước khi ghi xong file: chờ tới khi kích thước file đứng yên.
const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
for (let last = -1, i = 0; i < 40; i += 1, sleep(250)) {
  const size = existsSync(`${base}.pdf`) ? statSync(`${base}.pdf`).size : 0;
  if (size > 0 && size === last) break;
  last = size;
}
const pdf = readFileSync(`${base}.pdf`, 'latin1');
const pages = (pdf.match(/\/Type\s*\/Page(?!s)/g) ?? []).length;
const kb = Math.round(statSync(`${base}.pdf`).size / 1024);
const links = (pdf.match(/\/URI\s*\(/g) ?? []).length;
console.log(`PDF: ${base}.pdf — ${pages} trang, ${kb} KB, ${links} link`);
if (pages !== 1 || kb >= 1000 || links === 0) process.exitCode = 2;
