import { expect, it } from 'vitest';
import { readBoundedJson } from '@/lib/security/bounded-json';

function request(body: string, headers?: HeadersInit) {
  return new Request('http://localhost', { method: 'POST', body, headers });
}

it('accepts UTF-8 JSON exactly at the byte limit', async () => {
  expect(await readBoundedJson(request('"ế"'), 5)).toEqual({ ok: true, value: 'ế' });
});

it('enforces actual bytes even if the declared length is missing or too small', async () => {
  for (const headers of [undefined, { 'content-length': '1' }]) {
    expect(await readBoundedJson(request('"ế"', headers), 4)).toEqual({ ok: false, status: 413 });
  }
});

it('rejects an oversized declaration and keeps malformed JSON a client error', async () => {
  expect(await readBoundedJson(request('{}', { 'content-length': '5' }), 4)).toEqual({ ok: false, status: 413 });
  expect(await readBoundedJson(request('!'), 4)).toEqual({ ok: false, status: 400 });
});
