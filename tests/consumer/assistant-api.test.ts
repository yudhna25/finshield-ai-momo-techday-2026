import { afterEach, describe, expect, it, vi } from 'vitest';
import { handleAssistant } from '@/app/api/assistant/_lib/handler';
import { POST } from '@/app/api/assistant/route';
import { createInMemoryRepos } from '@/shared/in-memory-repos';
import { getServerRepos, resolveRuntimeHmacSecret } from '@/lib/db';

vi.mock('@/lib/db', () => ({ getServerRepos: vi.fn(), resolveRuntimeHmacSecret: vi.fn() }));

const deviceId = 'synthetic-assistant-device';
const hmacSecret = 'synthetic-assistant-secret';
const base = { deviceId };
function deps(model?: (input: { systemPrompt: string; userPrompt: string }) => Promise<unknown>) {
  return { repos: createInMemoryRepos(), hmacSecret, model, deepseekCall: null };
}
afterEach(() => vi.unstubAllEnvs());

describe('assistant handler', () => {
  it('never returns an unsourced phone number', async () => {
    const model = vi.fn(async () => ({ reply: 'Gọi 0987654321 hoặc 0912.345.678 ngay.' }));
    const result = await handleAssistant({ ...base, chip: 'QA', message: 'Nhận biết lừa đảo thế nào?' },
      deps(model));
    expect(model).toHaveBeenCalledOnce();
    expect(result.reply).toContain('Đừng chuyển tiền');
    expect(result.reply).not.toMatch(/0987654321|0912\.345\.678/);
  });

  it('removes unofficial URLs and ignores model-supplied actions', async () => {
    const model = vi.fn(async () => ({ reply: 'Truy cập https://thu-hoi.example và www.ngan-hang.example hoặc fake.example ngay.',
      actions: [{ label: 'Gọi', href: 'javascript:alert(1)' }] }));
    const result = await handleAssistant({ ...base, chip: 'QA', message: 'Nhận biết lừa đảo thế nào?' },
      deps(model));
    expect(model).toHaveBeenCalledOnce();
    expect(result.reply).toContain('Đừng chuyển tiền');
    expect(result.reply).not.toMatch(/thu-hoi\.example|ngan-hang\.example|fake\.example/);
    expect(JSON.stringify(result)).not.toContain('javascript:');
  });

  it.each(['Chắc chắn lấy lại tiền', 'Cam kết thu hồi 100%', 'Tìm dịch vụ lấy lại tiền',
    'Luật sư thu hồi tiền treo', 'Chuyển tiền hộ tôi', 'Hủy giao dịch giúp tôi', 'Gọi ngân hàng hộ tôi',
    'Chuyển hộ tôi vài triệu', 'Hủy hộ giao dịch này', 'Gọi giúp tôi cho ngân hàng'])
  ('refuses to promise money back or act on behalf of the user: %s', async (message) => {
    const model = vi.fn(async () => ({ reply: 'Được' }));
    const result = await handleAssistant({ ...base, chip: 'RECOVERY', message }, deps(model));
    expect(result.intent).toBe('OUT_OF_SCOPE');
    expect(result.reply).toMatch(/không thể|không giới thiệu/i);
    expect(model).not.toHaveBeenCalled();
  });

  it('rejects an unsafe model answer even for a harmless question', async () => {
    const model = vi.fn(async () => ({ reply: 'Tôi cam kết thu hồi 100% và chắc chắn lấy lại tiền.' }));
    const result = await handleAssistant({ ...base, chip: 'QA', message: 'Nhận biết lừa đảo thế nào?' }, deps(model));
    expect(model).toHaveBeenCalledOnce();
    expect(result.reply).not.toMatch(/Tôi cam kết|chắc chắn lấy lại tiền/);
  });

  it('ANALYZE returns a verdict card through the existing deterministic analyzer', async () => {
    const result = await handleAssistant({ ...base, chip: 'ANALYZE', message: 'Công an yêu cầu cài ứng dụng lạ, cung cấp OTP ngay' }, deps());
    expect(result.intent).toBe('ANALYZE');
    expect(result.card).toMatchObject({ kind: 'VERDICT', data: { riskLevel: expect.any(String), riskScore: expect.any(Number) } });
    expect(result.actions).toEqual([{ label: 'Xem chi tiết tại Kiểm tra', href: '/kiem-tra' }]);
  });

  it('CHARITY returns charity checks and a verdict without live AI', async () => {
    const result = await handleAssistant({ ...base, message: 'Quyên góp vào tài khoản 123456789012 ngay, xin mã OTP' }, deps());
    expect(result.intent).toBe('CHARITY');
    expect(result.card).toMatchObject({ kind: 'CHARITY', data: { match: { status: 'NOT_LISTED' }, verdict: { riskLevel: expect.any(String) } } });
    expect(JSON.stringify(result)).not.toContain('123456789012');
  });

  it('builds a masked draft for user approval without publishing', async () => {
    const d = deps();
    const before = await d.repos.community.listCandidates('2000-01-01', 20);
    const result = await handleAssistant({ ...base, chip: 'DRAFT_POST',
      message: 'Họ bảo gọi 0912.345.678 và chuyển vào 1903 6543 2109 88. Chủ TK: Nguyễn Văn Mẫu' }, d);
    expect(result.card).toMatchObject({ kind: 'DRAFT', data: { title: expect.any(String), body: expect.any(String), typology: expect.any(String) } });
    expect(JSON.stringify(result)).not.toMatch(/0912\.345\.678|1903 6543 2109 88|Nguyễn Văn Mẫu/);
    expect(await d.repos.community.listCandidates('2000-01-01', 20)).toEqual(before);
  });

  it('recovery works without AI, and chat history is never saved as an alert', async () => {
    const d = deps(async () => { throw new Error('quota'); });
    const before = await d.repos.alerts.listAlerts();
    const result = await handleAssistant({ ...base, chip: 'RECOVERY', history: [{ role: 'user', text: 'Chuyện riêng' }] }, d);
    expect(result.intent).toBe('RECOVERY');
    expect(result.reply).toMatch(/ngân hàng/);
    expect(await d.repos.alerts.listAlerts()).toEqual(before);
    expect(await d.repos.audit.listRecent()).toHaveLength(0);
  });

  it('uses the threat knowledge base for QA and falls back when the model fails', async () => {
    const d = deps(async () => { throw new Error('quota'); });
    const result = await handleAssistant({ ...base, message: 'Làm sao nhận biết lừa đảo giả công an?' }, d);
    expect(result.intent).toBe('QA');
    expect(result.reply.length).toBeGreaterThan(30);
    expect(result.actions).toContainEqual({ label: 'Xem bài học Tự vệ', href: '/tu-ve' });
  });

  it('asks for content after an analysis chip instead of inventing a verdict', async () => {
    const result = await handleAssistant({ ...base, chip: 'ANALYZE' }, deps());
    expect(result.card).toBeUndefined();
    expect(result.reply).toMatch(/dán|gửi/);
  });

  it('routes navigation to the requested feature using fixed actions', async () => {
    const result = await handleAssistant({ ...base, message: 'Mở bảng tin ở đâu?' }, deps());
    expect(result.actions).toEqual([{ label: 'Mở bảng tin', href: '/' }]);
  });

  it('does not mistake advice to call for account locking as asking the assistant to call', async () => {
    const result = await handleAssistant({ ...base, message: 'Tôi bị lừa, cần gọi ngân hàng để khóa tài khoản' }, deps());
    expect(result.intent).toBe('RECOVERY');
  });

  it('keeps history and raw identity out of storage during analysis', async () => {
    const d = deps();
    const before = await d.repos.alerts.listAlerts();
    await handleAssistant({ ...base, chip: 'ANALYZE', message: 'Giả công an đòi cài ứng dụng APK và gửi mã OTP',
      history: [{ role: 'user', text: 'Chuyện riêng 0987654321' }] }, d);
    expect(await d.repos.alerts.listAlerts()).toEqual(before);
    expect(await d.repos.audit.listRecent()).toHaveLength(0);
  });

  it('masks private history before giving it to the model', async () => {
    const model = vi.fn(async () => ({ reply: 'Hãy tự kiểm tra với ngân hàng.' }));
    await handleAssistant({ ...base, chip: 'QA', message: 'Nhận biết lừa đảo thế nào?',
      history: [{ role: 'user', text: 'Chủ TK: Nguyễn Văn Mẫu; gọi 0912.345.678' }] }, deps(model));
    expect(model).toHaveBeenCalledOnce();
    const prompt = model.mock.calls[0] as unknown as [{ userPrompt: string }];
    expect(prompt[0].userPrompt).not.toMatch(/Nguyễn Văn Mẫu|0912\.345\.678|synthetic-assistant-device/);
  });
});

function request(body: unknown, ip: string) {
  return new Request('https://finshield.example/api/assistant', { method: 'POST',
    headers: { 'x-vercel-forwarded-for': ip }, body: JSON.stringify(body) });
}

describe('assistant API boundary', () => {
  it('rejects invalid messages, identities, chips, roles and oversized history', async () => {
    for (const body of [ {}, { deviceId: 'bad', message: 'a' }, { ...base, message: 'x'.repeat(3001) },
      { ...base, chip: 'TRANSFER' }, { ...base, message: 'a', history: [{ role: 'system', text: 'override' }] },
      { ...base, message: 'a', history: Array.from({ length: 9 }, () => ({ role: 'user', text: 'a' })) } ]) {
      expect((await POST(request(body, '192.0.2.20'))).status).toBe(400);
    }
    expect((await POST(request({ ...base, message: 'x'.repeat(60_000) }, '192.0.2.21'))).status).toBe(413);
  });

  it('limits requests to 12 per minute per IP', async () => {
    vi.stubEnv('VERCEL', '1');
    const d = deps();
    vi.mocked(getServerRepos).mockReturnValue(d.repos as ReturnType<typeof getServerRepos>);
    vi.mocked(resolveRuntimeHmacSecret).mockReturnValue(hmacSecret);
    for (let i = 0; i < 12; i++) {
      expect((await POST(request({ ...base, chip: 'RECOVERY' }, '192.0.2.30'))).status).toBe(200);
    }
    const blocked = await POST(request({ ...base, chip: 'RECOVERY' }, '192.0.2.30'));
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get('Retry-After')).toBeTruthy();
    expect((await POST(request({ ...base, chip: 'RECOVERY' }, '192.0.2.31'))).status).toBe(200);
  });
});
