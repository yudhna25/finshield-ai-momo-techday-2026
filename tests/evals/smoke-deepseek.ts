/**
 * Smoke test DeepSeek (T-015A, ADR-007 §2) — 2 lời gọi thật, ~2 lượt trong hạn mức ngày.
 *
 * Bước 1: JSON văn bản  → xác nhận API key + model id (`DEEPSEEK_MODEL`) + JSON mode.
 * Bước 2: Vision         → gửi ảnh 1 màu, hỏi màu. Phân biệt 3 kết quả:
 *   - ảnh được nhận & đọc đúng      → giữ DEEPSEEK_VISION_ENABLED=true
 *   - API từ chối ảnh (đã lùi text) → đặt DEEPSEEK_VISION_ENABLED=false
 *   - nhận ảnh nhưng đọc sai màu     → đặt DEEPSEEK_VISION_ENABLED=false
 *
 * Cần env: DEEPSEEK_API_KEY, NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
 * (Supabase giữ hạn mức ngày trong `audit_logs`). Chạy: `npx tsx tests/evals/smoke-deepseek.ts`
 * Thoát mã 0 = cả 2 bước đạt · 2 = văn bản đạt, Vision không dùng được · 1 = văn bản lỗi.
 */
import sharp from 'sharp';
import { randomInt } from 'node:crypto';
import { callDeepSeekJson, modelName } from '../../src/lib/ai/deepseek-client';

const REQUIRED = ['DEEPSEEK_API_KEY', 'NEXT_PUBLIC_SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'] as const;

async function main() {
  const missing = REQUIRED.filter((name) => !process.env[name]?.trim());
  if (missing.length) throw new Error('Thiếu biến môi trường: ' + missing.join(', '));
  if (process.env.DEEPSEEK_VISION_ENABLED === 'false') {
    console.log('Lưu ý: DEEPSEEK_VISION_ENABLED=false nên bước Vision sẽ không gửi ảnh. Bỏ biến này để kiểm tra Vision.');
  }

  const text = await callDeepSeekJson<{ ok?: boolean }>({
    systemPrompt: 'Return JSON only: {"ok": true}.', userPrompt: 'Health check. Reply with json.', maxTokens: 50,
  });
  if (text.data?.ok !== true) throw new Error('Bước 1 trả JSON không đúng: ' + JSON.stringify(text.data));
  console.log(`[1/2] Văn bản OK · model=${modelName()} · usage=${JSON.stringify(text.usage)} · ~${text.estimatedCostVnd.toFixed(2)} VND`);

  const colors = ['red', 'green', 'blue'] as const;
  const color = colors[randomInt(colors.length)];
  const png = await sharp({ create: { width: 96, height: 96, channels: 3, background: color } }).png().toBuffer();
  const vision = await callDeepSeekJson<{ color?: string }>({
    systemPrompt: 'Identify the dominant color of the supplied image. Return JSON with color equal to red, green or blue.',
    userPrompt: 'Read the image and reply with json.', imageBase64: 'data:image/png;base64,' + png.toString('base64'), maxTokens: 50,
  });
  if (!vision.imageUsed) {
    console.log('[2/2] Vision KHÔNG dùng được: API từ chối ảnh (client đã lùi về văn bản).');
    console.log('      → Đặt DEEPSEEK_VISION_ENABLED=false trên Vercel và .env.local (ADR-007 §2).');
    process.exitCode = 2;
    return;
  }
  if (vision.data?.color !== color) {
    console.log(`[2/2] Vision nhận ảnh nhưng đọc sai (mong đợi ${color}, nhận ${JSON.stringify(vision.data)}).`);
    console.log('      → Đặt DEEPSEEK_VISION_ENABLED=false; ảnh vẫn được soi EXIF/ELA/QR ở Layer 1.');
    process.exitCode = 2;
    return;
  }
  console.log(`[2/2] Vision OK · đọc đúng màu ${color} · usage=${JSON.stringify(vision.usage)} · ~${vision.estimatedCostVnd.toFixed(2)} VND`);
  console.log('      → Giữ DEEPSEEK_VISION_ENABLED=true.');
}

main().catch((error) => { console.error('[1/2] Lỗi:', error instanceof Error ? error.message : error); process.exitCode = 1; });
