import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
// @ts-expect-error — plain ESM script without type declarations
import { buildEnvLocal, generatePasscode, generateSigningKey } from '../../scripts/init-env-local.mjs';

const example = readFileSync(resolve(__dirname, '../../.env.example'), 'utf8');

describe('scripts/init-env-local.mjs', () => {
  it('fills generated keys in place and keeps provider keys empty for the user', () => {
    const out: string = buildEnvLocal(example, {
      FINSHIELD_HMAC_SECRET: 'h'.repeat(48),
      FINSHIELD_OPS_SESSION_SECRET: 's'.repeat(48),
      OPS_DEMO_PASSCODE: 'BGK-ABC234',
      USE_MOCK_AI: 'false',
    });
    expect(out).toContain(`FINSHIELD_HMAC_SECRET=${'h'.repeat(48)}`);
    expect(out).not.toContain('change-me-to-a-random-32-char-secret');
    expect(out).toMatch(/^OPS_DEMO_PASSCODE=BGK-ABC234$/m);
    expect(out).toMatch(/^DEEPSEEK_API_KEY=$/m);
    expect(out).toMatch(/^SUPABASE_SERVICE_ROLE_KEY=$/m);
    expect(out).toContain('# FinShield AI — Environment Variables Template');
    // Each generated key appears exactly once.
    expect(out.match(/^FINSHIELD_OPS_SESSION_SECRET=/gm)).toHaveLength(1);
  });

  it('appends keys that are missing from the template', () => {
    expect(buildEnvLocal('A=1', { NEW_KEY: 'x' })).toBe('A=1\nNEW_KEY=x');
  });

  it('generates session-grade signing keys and readable passcodes', () => {
    const key: string = generateSigningKey();
    expect(key.length).toBeGreaterThanOrEqual(32);
    expect(key.toLowerCase().startsWith('change-me')).toBe(false);
    expect(generateSigningKey()).not.toBe(key);
    expect(generatePasscode(() => 0)).toBe('BGK-AAAAAA');
    expect(generatePasscode()).toMatch(/^BGK-[A-HJ-NP-Z2-9]{6}$/);
  });
});
