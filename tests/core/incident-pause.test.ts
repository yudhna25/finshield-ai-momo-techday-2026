import { afterEach, expect, it, vi } from 'vitest';
import { handlePublicShieldCheck } from '@/app/api/v1/shield/check/handler';
import { createInMemoryRepos } from '@/shared/in-memory-repos';

afterEach(() => vi.unstubAllEnvs());
it('pauses intake before reading or authenticating, then resumes normal checks', async () => {
  const repos = createInMemoryRepos();
  const verify = vi.spyOn(repos.apiKeys, 'verifyAndIncrement');
  const request = () => new Request('http://localhost', { method: 'POST', headers: { 'x-api-key': 'invalid' }, body: '{}' });
  const check = () => handlePublicShieldCheck(request(), { repos, hmacSecret: 'test' });
  vi.stubEnv('FINSHIELD_PAUSE_PUBLIC_INGEST', '1');
  expect((await check()).status).toBe(503);
  expect(verify).not.toHaveBeenCalled();
  vi.stubEnv('FINSHIELD_PAUSE_PUBLIC_INGEST', '0');
  expect((await check()).status).toBe(401);
});
