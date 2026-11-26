import { afterEach, expect, it, vi } from 'vitest';
import { callDeepSeekJson } from '@/lib/ai/deepseek-client';

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

it('reserves the last daily slot once across concurrent callers and prices cached tokens', async () => {
  vi.stubEnv('DEEPSEEK_API_KEY', 'test-only');
  vi.stubEnv('DEEPSEEK_MODEL', 'deepseek-flash');
  vi.stubEnv('USE_MOCK_AI', 'false');
  vi.stubEnv('DEEPSEEK_BASE_URL', 'https://model.example/v1');
  vi.stubEnv('DEEPSEEK_DAILY_CALL_CAP', '1');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://quota.example');
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'test-only');
  const slots = new Set<string>();
  let calls = 0;
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    if (String(input).includes('quota.example')) {
      if (init?.method === 'HEAD') return new Response(null, { headers: { 'Content-Range': '*/0' } });
      const { id } = JSON.parse(String(init?.body));
      if (slots.has(id)) return Response.json({ code: '23505' }, { status: 409 });
      slots.add(id);
      return new Response(null, { status: 201 });
    }
    calls++;
    expect(JSON.parse(String(init?.body)).max_tokens).toBe(900);
    return Response.json({ choices: [{ message: { content: '```json\n{"ok":true}\n```' } }],
      usage: { prompt_tokens: 100, completion_tokens: 10, prompt_cache_hit_tokens: 50 } });
  }));
  const run = () => callDeepSeekJson({ systemPrompt: 'Return JSON', userPrompt: 'test', maxTokens: 950 });
  const results = await Promise.allSettled([run(), run()]);
  const successes = results.filter(r => r.status === 'fulfilled');
  expect(successes).toHaveLength(1);
  expect(calls).toBe(1);
  expect(successes[0].value.data).toEqual({ ok: true });
  expect(successes[0].value.estimatedCostVnd).toBeCloseTo((15 + 0.3 + 12) * 0.0255);
});
