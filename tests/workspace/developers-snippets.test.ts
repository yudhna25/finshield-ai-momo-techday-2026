import { describe, it, expect } from 'vitest';
import {
  buildApiSnippets,
  DEVELOPER_PLAYGROUND_PRESETS,
} from '@/components/developers/snippets';
import { DEFAULT_SANDBOX_API_KEY } from '@/shared/constants';

describe('Developers Portal Snippets & Presets', () => {
  it('provides 3 ready-to-run JSON presets covering Quishing, Shipper 4M, and Clean Transaction', () => {
    expect(DEVELOPER_PLAYGROUND_PRESETS).toHaveLength(3);
    const ids = DEVELOPER_PLAYGROUND_PRESETS.map((p) => p.id);
    expect(ids).toEqual(['quishing', 'shipper-4m', 'clean']);
    for (const preset of DEVELOPER_PLAYGROUND_PRESETS) {
      expect(() => JSON.parse(preset.payloadJson)).not.toThrow();
    }
  });

  it('interpolates runtime origin and sandbox API key cleanly into cURL, TypeScript, and Python snippets', () => {
    const snippets = buildApiSnippets(
      'https://finshield-demo.vercel.app',
      DEFAULT_SANDBOX_API_KEY,
      '{"channel":"QR_SCAN","url":"https://bcavneid-capnhat.example/vneid.apk"}',
    );

    expect(snippets.curl).toContain('https://finshield-demo.vercel.app/api/v1/shield/check');
    expect(snippets.curl).toContain(DEFAULT_SANDBOX_API_KEY);
    expect(snippets.typescript).toContain('fetch(');
    expect(snippets.typescript).toContain('x-api-key');
    expect(snippets.python).toContain('requests.post(');
    expect(snippets.python).toContain(DEFAULT_SANDBOX_API_KEY);
  });
});
