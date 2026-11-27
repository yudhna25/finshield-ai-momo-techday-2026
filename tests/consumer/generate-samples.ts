/**
 * Sinh 4 ảnh mẫu TỔNG HỢP (100% hư cấu, không dùng ảnh thật của ai) vào public/samples/:
 *   - sample-chat-shipper-4m.png      : đoạn chat giả danh tổng đài giao hàng dọa trừ gói 4 triệu
 *   - sample-bill-tampered.jpg        : biên lai DEMO Bank, JPEG đa thế hệ (nền Q45 -> Q60 4:2:0 -> dán số tiền chưa nén -> Q94 4:4:4)
 *                                       + EXIF Software "Adobe Photoshop 2026 (Synthetic Sample)"
 *   - sample-quishing-qr.png          : tờ rơi "hoàn tiền / cập nhật định danh" có mã QR thật trỏ tới link .example
 *   - sample-marketplace-listing.png  : tin rao bán điện thoại giá rẻ bất thường, ép cọc trước, không COD (B2)
 *
 * Chạy: npx tsx tests/consumer/generate-samples.ts
 * Mọi tên ngân hàng, cửa hàng, số tài khoản, tên miền đều là giả (.example, DEMO) và mỗi ảnh có nhãn
 * "Ảnh mẫu tổng hợp" để không thể bị dùng như chứng từ thật.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import QRCode from 'qrcode';

const OUT_DIR = join(process.cwd(), 'public', 'samples');
const FONT = "Arial, 'Segoe UI', Helvetica, sans-serif";
export const SYNTHETIC_SOFTWARE_TAG = 'Adobe Photoshop 2026 (Synthetic Sample)';
export const QUISHING_URL = 'https://bcavneid-capnhat.example/download/vneid-v3.apk';
export const MARKETPLACE_SAMPLE_FILE = 'sample-marketplace-listing.png';

/** Vùng số tiền trên bill (tỉ lệ 0–1), căn khớp hàng lưới ELA 8×8 để X-Ray khoanh trúng số tiền. */
export const BILL_AMOUNT_ZONE = { x: 0.18, y: 0.34, w: 0.64, h: 0.15 };
const BILL_W = 720;
const BILL_H = 1280;

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function text(x: number, y: number, s: string, size: number, fill = '#0f172a', weight = 400, anchor = 'start') {
  return `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}">${esc(s)}</text>`;
}

// ---------------------------------------------------------------------------
// EXIF: ghi tay khối APP1 (sharp/libvips tự cắt phần "(...)" ở cuối chuỗi EXIF).
// ---------------------------------------------------------------------------
export function buildExifApp1(software: string): Buffer {
  const value = Buffer.from(`${software}\0`, 'ascii');
  const tiff = Buffer.alloc(8 + 2 + 12 + 4);
  tiff.write('II', 0, 'ascii');
  tiff.writeUInt16LE(42, 2);
  tiff.writeUInt32LE(8, 4); // IFD0 ngay sau header
  tiff.writeUInt16LE(1, 8); // 1 thẻ
  tiff.writeUInt16LE(0x0131, 10); // Software
  tiff.writeUInt16LE(2, 12); // ASCII
  tiff.writeUInt32LE(value.length, 14);
  tiff.writeUInt32LE(tiff.length, 18); // chuỗi nằm ngay sau IFD
  tiff.writeUInt32LE(0, 22); // không có IFD tiếp theo
  const payload = Buffer.concat([Buffer.from('Exif\0\0', 'binary'), tiff, value]);
  const header = Buffer.from([0xff, 0xe1, 0, 0]);
  header.writeUInt16BE(payload.length + 2, 2);
  return Buffer.concat([header, payload]);
}

/** Chèn APP1 Exif ngay sau APP0/JFIF (hoặc sau SOI nếu không có JFIF). */
export function insertExif(jpeg: Buffer, app1: Buffer): Buffer {
  if (jpeg[0] !== 0xff || jpeg[1] !== 0xd8) throw new Error('not a JPEG');
  let at = 2;
  if (jpeg[2] === 0xff && jpeg[3] === 0xe0) at = 4 + jpeg.readUInt16BE(4);
  return Buffer.concat([jpeg.subarray(0, at), app1, jpeg.subarray(at)]);
}

// ---------------------------------------------------------------------------
// 1. Bill chuyển khoản DEMO Bank, số tiền bị "chỉnh" 850.000 -> 8.500.000
// ---------------------------------------------------------------------------
function billSvg(amount: string | null, tamperedPatch = false): string {
  const zone = {
    x: BILL_AMOUNT_ZONE.x * BILL_W,
    y: BILL_AMOUNT_ZONE.y * BILL_H,
    w: BILL_AMOUNT_ZONE.w * BILL_W,
    h: BILL_AMOUNT_ZONE.h * BILL_H,
  };
  const rows: [string, string][] = [
    ['Người nhận', 'SHOP AN TAM DEMO'],
    ['Tài khoản nhận', '***9911 · DEMO Bank'],
    ['Nội dung', 'TT don hang 2611'],
    ['Thời gian', '14:32 · 26/11/2026'],
    ['Mã giao dịch', 'DEMO0000123456'],
  ];
  // Khi dán đè lớp số tiền mới từ nguồn chưa nén (4:4:4), micro-chroma trung tính độ sáng
  // nhìn mịn gần như nền trắng với mắt thường nhưng tạo lệch nén ELA cục bộ rõ khi tái nén 4:2:0 Q90.
  const patchDefs = tamperedPatch
    ? `<pattern id="tamperWeave" width="2" height="2" patternUnits="userSpaceOnUse">
        <rect x="0" y="0" width="1" height="1" fill="#affff4"/>
        <rect x="1" y="0" width="1" height="1" fill="#ffd4e2"/>
        <rect x="0" y="1" width="1" height="1" fill="#ffd4e2"/>
        <rect x="1" y="1" width="1" height="1" fill="#affff4"/>
      </pattern>`
    : '';
  const patchFill = tamperedPatch ? 'url(#tamperWeave)' : '#ffffff';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${BILL_W}" height="${BILL_H}">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0f2fe"/><stop offset="1" stop-color="#f8fafc"/></linearGradient>
      ${patchDefs}
    </defs>
    <rect width="100%" height="100%" fill="url(#g)"/>
    <rect x="0" y="0" width="${BILL_W}" height="120" fill="#0e7490"/>
    ${text(40, 76, 'DEMO Bank', 40, '#ffffff', 700)}
    ${text(BILL_W - 40, 76, 'Ảnh mẫu tổng hợp', 20, '#cffafe', 400, 'end')}
    <circle cx="${BILL_W / 2}" cy="240" r="56" fill="#10b981"/>
    <path d="M ${BILL_W / 2 - 26} 240 l 18 18 l 34 -38" stroke="#fff" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    ${text(BILL_W / 2, 352, 'Chuyển tiền thành công', 34, '#0f172a', 700, 'middle')}
    <rect x="${zone.x}" y="${zone.y}" width="${zone.w}" height="${zone.h}" rx="18" fill="${patchFill}"/>
    ${amount ? text(BILL_W / 2, zone.y + zone.h / 2 + 24, amount, 64, '#0f766e', 700, 'middle') : ''}
    <rect x="40" y="660" width="${BILL_W - 80}" height="${rows.length * 74 + 30}" rx="18" fill="#ffffff"/>
    ${rows
      .map(([k, v], i) => `${text(70, 720 + i * 74, k, 24, '#64748b')}${text(BILL_W - 70, 720 + i * 74, v, 24, '#0f172a', 600, 'end')}`)
      .join('')}
    ${text(BILL_W / 2, BILL_H - 55, 'Ảnh mẫu tổng hợp cho FinShield AI — không phải biên lai thật', 20, '#94a3b8', 400, 'middle')}
  </svg>`;
}

async function makeBill(): Promise<Buffer> {
  // Thế hệ 1 & 2: biên lai "gốc" 850.000 đ bị nén nhiều lần ở chất lượng thấp (4:2:0),
  // mô phỏng ảnh chụp màn hình gửi qua chat trước khi kẻ gian mở ra chỉnh sửa.
  const gen1 = await sharp(Buffer.from(billSvg('850.000 đ', false)))
    .jpeg({ quality: 45, chromaSubsampling: '4:2:0' })
    .toBuffer();
  const gen1Recompressed = await sharp(gen1)
    .jpeg({ quality: 60, chromaSubsampling: '4:2:0' })
    .toBuffer();

  // Vùng số tiền bị dán đè: vẽ mới hoàn toàn từ nguồn chưa nén (PNG, không qua 4:2:0).
  const zone = {
    left: Math.round(BILL_AMOUNT_ZONE.x * BILL_W),
    top: Math.round(BILL_AMOUNT_ZONE.y * BILL_H),
    width: Math.round(BILL_AMOUNT_ZONE.w * BILL_W),
    height: Math.round(BILL_AMOUNT_ZONE.h * BILL_H),
  };
  const patch = await sharp(Buffer.from(billSvg('8.500.000 đ', true)))
    .extract(zone)
    .png()
    .toBuffer();

  // Lưu lần cuối ở Q94 (4:4:4) — không phủ Q98 4:2:0 toàn ảnh để bảo toàn chênh lệch nén cục bộ tại vùng số tiền.
  const gen2 = await sharp(gen1Recompressed)
    .composite([{ input: patch, left: zone.left, top: zone.top }])
    .jpeg({ quality: 94, chromaSubsampling: '4:4:4' })
    .toBuffer();
  return insertExif(gen2, buildExifApp1(SYNTHETIC_SOFTWARE_TAG));
}

// ---------------------------------------------------------------------------
// 2. Ảnh chụp đoạn chat giả danh tổng đài giao hàng
// ---------------------------------------------------------------------------
function bubble(y: number, lines: string[], mine: boolean): { svg: string; bottom: number } {
  const lineH = 34;
  const h = lines.length * lineH + 28;
  const w = 520;
  const x = mine ? 720 - 24 - w : 24;
  const fill = mine ? '#0e7490' : '#ffffff';
  const color = mine ? '#ffffff' : '#0f172a';
  const body = lines.map((l, i) => text(x + 20, y + 40 + i * lineH, l, 24, color)).join('');
  return { svg: `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="22" fill="${fill}"/>${body}`, bottom: y + h + 18 };
}

function chatSvg(): string {
  const messages: [string[], boolean][] = [
    [['Chào anh, em gọi từ tổng đài', 'chăm sóc khách hàng giao hàng ạ.'], false],
    [['Anh vừa bấm nhầm đăng ký gói', 'hội viên 4.000.000đ/tháng. Hệ thống', 'sẽ tự trừ tiền nếu không hủy', 'trong 15 phút.'], false],
    [['Hủy thế nào em?'], true],
    [['Anh vào link', 'tongdai-huygoi.example/xac-minh-huy', 'rồi chuyển 15.000.000đ vào tài khoản', 'xác minh, 30 phút sau hoàn lại ạ.'], false],
    [['Tuyệt đối giữ bí mật, không nói', 'với ai kẻo lỗi hệ thống anh nhé.'], false],
  ];
  let y = 200;
  const parts: string[] = [];
  for (const [lines, mine] of messages) {
    const b = bubble(y, lines, mine);
    parts.push(b.svg);
    y = b.bottom;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="1280">
    <rect width="100%" height="100%" fill="#e2e8f0"/>
    <rect width="720" height="150" fill="#ffffff"/>
    <circle cx="80" cy="85" r="38" fill="#f97316"/>
    ${text(80, 97, 'GH', 28, '#ffffff', 700, 'middle')}
    ${text(140, 78, 'Tổng đài CSKH Giao Hàng', 30, '#0f172a', 700)}
    ${text(140, 114, 'Đang gọi thoại · 03:42', 22, '#16a34a')}
    ${parts.join('')}
    <rect x="0" y="1180" width="720" height="100" fill="#ffffff"/>
    ${text(40, 1240, 'Nhập tin nhắn…', 24, '#94a3b8')}
    ${text(680, 1160, 'Ảnh mẫu tổng hợp — FinShield AI', 18, '#64748b', 400, 'end')}
  </svg>`;
}

// ---------------------------------------------------------------------------
// 3. Tờ rơi quishing có mã QR thật
// ---------------------------------------------------------------------------
async function makeQuishingFlyer(): Promise<Buffer> {
  const W = 900;
  const H = 1200;
  const qrSize = 440;
  const qr = await QRCode.toBuffer(QUISHING_URL, { margin: 2, width: qrSize, errorCorrectionLevel: 'M' });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <rect width="100%" height="100%" fill="#fff7ed"/>
    <rect x="0" y="0" width="${W}" height="190" fill="#b91c1c"/>
    ${text(W / 2, 90, 'THÔNG BÁO HOÀN TIỀN', 52, '#ffffff', 700, 'middle')}
    ${text(W / 2, 150, '& CẬP NHẬT ĐỊNH DANH MỨC 2', 36, '#fde68a', 700, 'middle')}
    ${text(W / 2, 260, 'Quý khách được hoàn 2.500.000đ phí dịch vụ công.', 28, '#0f172a', 400, 'middle')}
    ${text(W / 2, 305, 'Quét mã QR và cài ứng dụng VNeID bản mới nhất', 28, '#0f172a', 400, 'middle')}
    ${text(W / 2, 350, 'trước 17:00 hôm nay để không bị khóa tài khoản.', 28, '#b91c1c', 700, 'middle')}
    <rect x="${(W - qrSize) / 2 - 20}" y="400" width="${qrSize + 40}" height="${qrSize + 40}" rx="24" fill="#ffffff" stroke="#fdba74" stroke-width="4"/>
    ${text(W / 2, 940, 'Quét mã để cài đặt ngay', 32, '#0f172a', 700, 'middle')}
    ${text(W / 2, 990, 'Hotline hỗ trợ: 1900 0000 (giả)', 24, '#64748b', 400, 'middle')}
    ${text(W / 2, H - 50, 'Ảnh mẫu tổng hợp — nội dung lừa đảo hư cấu dùng để thử FinShield AI', 20, '#94a3b8', 400, 'middle')}
  </svg>`;
  return sharp(Buffer.from(svg))
    .composite([{ input: qr, left: (W - qrSize) / 2, top: 420 }])
    .png()
    .toBuffer();
}

// ---------------------------------------------------------------------------
// 4. Ảnh chụp tin rao bán hàng giá rẻ bất thường, ép cọc trước, không COD (B2)
// ---------------------------------------------------------------------------
export function marketplaceListingSvg(): string {
  const W = 720;
  const H = 1280;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <defs>
      <linearGradient id="phoneBg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#1e293b"/>
        <stop offset="1" stop-color="#0f172a"/>
      </linearGradient>
    </defs>
    <rect width="100%" height="100%" fill="#f1f5f9"/>

    <!-- Top marketplace bar -->
    <rect x="0" y="0" width="${W}" height="104" fill="#ffffff"/>
    ${text(36, 64, 'Chợ Đồ Cũ 24h · Demo', 30, '#0f172a', 700)}
    <rect x="${W - 220}" y="28" width="184" height="48" rx="24" fill="#fee2e2"/>
    ${text(W - 128, 59, 'Tin rao mẫu', 20, '#b91c1c', 700, 'middle')}

    <!-- Product hero photo mockup -->
    <rect x="28" y="126" width="${W - 56}" height="340" rx="24" fill="url(#phoneBg)"/>
    <!-- Stylized smartphone silhouette -->
    <rect x="262" y="160" width="196" height="272" rx="28" fill="#334155" stroke="#94a3b8" stroke-width="4"/>
    <rect x="278" y="182" width="164" height="228" rx="18" fill="#0f172a"/>
    <circle cx="316" cy="216" r="14" fill="#475569"/>
    <circle cx="352" cy="216" r="14" fill="#475569"/>
    <circle cx="334" cy="248" r="14" fill="#475569"/>
    ${text(360, 355, 'DEMO PHONE', 18, '#cbd5e1', 700, 'middle')}
    ${text(360, 384, '256GB · Fullbox', 16, '#94a3b8', 400, 'middle')}

    <!-- Urgency ribbon on photo -->
    <rect x="48" y="148" width="212" height="44" rx="12" fill="#dc2626"/>
    ${text(154, 177, 'GIẢM 75% · CHỈ CÒN 1', 18, '#ffffff', 700, 'middle')}
    <rect x="48" y="406" width="268" height="40" rx="10" fill="rgba(15,23,42,0.84)"/>
    ${text(64, 432, 'Ảnh sản phẩm tổng hợp (Demo)', 16, '#e2e8f0', 400)}

    <!-- Listing title & abnormally cheap price -->
    <rect x="28" y="486" width="${W - 56}" height="220" rx="22" fill="#ffffff"/>
    ${text(54, 536, 'Thanh lý gấp Smartphone Pro Max 256GB', 28, '#0f172a', 700)}
    ${text(54, 574, 'nguyên seal — xả kho giá sốc hôm nay!', 26, '#0f172a', 600)}
    ${text(54, 640, '4.900.000 đ', 50, '#dc2626', 700)}
    ${text(350, 636, 'Giá gốc ~24.000.000 đ', 22, '#94a3b8', 400)}
    <line x1="348" y1="629" x2="578" y2="629" stroke="#94a3b8" stroke-width="2.5"/>
    <rect x="54" y="658" width="214" height="32" rx="16" fill="#fef3c7"/>
    ${text(161, 680, 'Chốt trong 15 phút', 18, '#b45309', 700, 'middle')}
    <rect x="282" y="658" width="236" height="32" rx="16" fill="#fee2e2"/>
    ${text(400, 680, 'Không COD · Không kiểm', 18, '#b91c1c', 700, 'middle')}

    <!-- Seller message / red-flag terms -->
    <rect x="28" y="726" width="${W - 56}" height="414" rx="22" fill="#ffffff"/>
    <circle cx="84" cy="780" r="28" fill="#0284c7"/>
    ${text(84, 789, 'BH', 22, '#ffffff', 700, 'middle')}
    ${text(128, 774, 'Kho Thanh Lý Giá Sốc (Tài khoản mới 2 ngày)', 22, '#0f172a', 700)}
    ${text(128, 804, 'Đang hoạt động · Yêu cầu nhắn Zalo riêng', 18, '#dc2626', 600)}
    <line x1="54" y1="828" x2="${W - 54}" y2="828" stroke="#e2e8f0" stroke-width="2"/>

    ${text(54, 868, 'Mô tả & điều kiện giao dịch:', 22, '#334155', 700)}
    ${text(54, 908, '• Hàng chính hãng xả kho, CHỈ CÒN ĐÚNG 1 MÁY.', 22, '#0f172a', 400)}
    ${text(54, 946, '• KHÔNG giao dịch qua sàn, KHÔNG ship COD.', 22, '#b91c1c', 600)}
    ${text(54, 984, '• Không kiểm hàng trước khi thanh toán.', 22, '#0f172a', 400)}
    ${text(54, 1022, '• Ai chốt nhanh chuyển cọc trước 2.000.000đ', 22, '#b91c1c', 700)}
    ${text(54, 1058, '  trong 15 phút để giữ hàng, nhắn Zalo riêng', 22, '#0f172a', 400)}
    ${text(54, 1094, '  0900-XXX-XXX (giả lập) nhận STK chuyển khoản.', 22, '#0f172a', 400)}

    <!-- Bottom simulated disclosure -->
    <rect x="28" y="1162" width="${W - 56}" height="82" rx="18" fill="#e2e8f0"/>
    ${text(W / 2, 1198, 'Ảnh mẫu tổng hợp cho FinShield AI — tin rao hư cấu', 20, '#475569', 600, 'middle')}
    ${text(W / 2, 1226, 'Không chứa dữ liệu cá nhân hay thương hiệu thật', 18, '#64748b', 400, 'middle')}
  </svg>`;
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const bill = await makeBill();
  writeFileSync(join(OUT_DIR, 'sample-bill-tampered.jpg'), bill);
  const chat = await sharp(Buffer.from(chatSvg())).png({ compressionLevel: 9 }).toBuffer();
  writeFileSync(join(OUT_DIR, 'sample-chat-shipper-4m.png'), chat);
  const flyer = await makeQuishingFlyer();
  writeFileSync(join(OUT_DIR, 'sample-quishing-qr.png'), flyer);
  const listing = await sharp(Buffer.from(marketplaceListingSvg())).png({ compressionLevel: 9 }).toBuffer();
  writeFileSync(join(OUT_DIR, MARKETPLACE_SAMPLE_FILE), listing);
  console.log(
    `bill ${bill.length} B, chat ${chat.length} B, flyer ${flyer.length} B, listing ${listing.length} B -> ${OUT_DIR}`,
  );
}

// Chỉ chạy khi gọi trực tiếp bằng tsx (không chạy khi test import các hàm ở trên).
if (process.argv[1]?.replace(/\\/g, '/').endsWith('tests/consumer/generate-samples.ts')) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
