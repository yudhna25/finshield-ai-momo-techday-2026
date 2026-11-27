/**
 * Tạo `.env.local` từ `.env.example` và sinh sẵn các khoá nội bộ ngẫu nhiên.
 * (Không dùng dòng shebang: khi checkout CRLF trên Windows, Vitest không parse được `#!…\r`.)
 *
 * - Sinh mới: FINSHIELD_HMAC_SECRET, FINSHIELD_OPS_SESSION_SECRET, OPS_DEMO_PASSCODE.
 * - Để trống cho người dùng tự dán: khoá Supabase, SUPABASE_JWT_SECRET, DEEPSEEK_API_KEY.
 * - Không ghi đè `.env.local` đã có, trừ khi chạy với `--force`.
 * - Không in giá trị bí mật ra màn hình.
 *
 * Cách dùng: `node scripts/init-env-local.mjs [--force]`
 */
import { randomBytes, randomInt } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const PASSCODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generatePasscode(pick = (n) => randomInt(n)) {
  let code = '';
  for (let i = 0; i < 6; i++) code += PASSCODE_ALPHABET[pick(PASSCODE_ALPHABET.length)];
  return `BGK-${code}`;
}

export function generateSigningKey(bytes = randomBytes) {
  return bytes(36).toString('base64url');
}

/**
 * Điền giá trị cho các biến trong nội dung `.env.example`.
 * Chỉ thay những dòng `KEY=...` có trong `values`; giữ nguyên chú thích và thứ tự.
 */
export function buildEnvLocal(exampleText, values) {
  const seen = new Set();
  const lines = exampleText.split(/\r?\n/).map((line) => {
    const match = /^([A-Z0-9_]+)=/.exec(line);
    if (!match || !(match[1] in values)) return line;
    seen.add(match[1]);
    return `${match[1]}=${values[match[1]]}`;
  });
  for (const key of Object.keys(values)) {
    if (!seen.has(key)) lines.push(`${key}=${values[key]}`);
  }
  return lines.join('\n');
}

function main() {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const target = resolve(root, '.env.local');
  if (existsSync(target) && !process.argv.includes('--force')) {
    console.error('.env.local đã tồn tại — giữ nguyên. Dùng --force nếu muốn sinh lại khoá nội bộ.');
    process.exitCode = 1;
    return;
  }
  const example = readFileSync(resolve(root, '.env.example'), 'utf8');
  const generated = {
    FINSHIELD_HMAC_SECRET: generateSigningKey(),
    FINSHIELD_OPS_SESSION_SECRET: generateSigningKey(),
    OPS_DEMO_PASSCODE: generatePasscode(),
    OPS_VERIFIED_ANALYST_NAME: 'BGK Analyst',
    USE_MOCK_AI: 'false',
  };
  writeFileSync(target, buildEnvLocal(example, generated), { encoding: 'utf8', flag: 'w' });
  console.log('Đã tạo .env.local (không commit file này).');
  console.log('Đã sinh: FINSHIELD_HMAC_SECRET, FINSHIELD_OPS_SESSION_SECRET, OPS_DEMO_PASSCODE.');
  console.log('Cần tự dán: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_JWT_SECRET, DEEPSEEK_API_KEY.');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
