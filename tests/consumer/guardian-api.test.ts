import { describe, it, expect, vi } from 'vitest';
import {
  guardianVerificationCode,
  handleGuardianCreate,
  handleGuardianGet,
  handleGuardianNudge,
  handleGuardianRespond,
} from '@/app/api/shield/_lib/guardian';
import { createInMemoryNudgeStore } from '@/app/api/shield/_lib/guardian-nudges-store';
import { createRateLimiter, GUARDIAN_CREATE_LIMIT } from '@/app/api/shield/_lib/rate-limit';
import {
  GUARDIAN_NUDGE_CODES,
  NUDGE_MAX_PER_LINK,
  nudgeButtonLabel,
  nudgeTextForSender,
} from '@/components/shield/guardian-nudges';
import { buildGuardianMessage, describeSentTime, ON_CALL_SUMMARY_LINE } from '@/components/shield/guardian-message';
import { createInMemoryRepos } from '@/shared/in-memory-repos';

async function seedAlert(repos = createInMemoryRepos(), verdictId = 'vrd-guard-1') {
  await repos.alerts.upsertAlert({
    verdictId,
    typology: 'URGENCY_IMPERSONATION',
    riskScore: 95,
    riskLevel: 'CRITICAL',
    amountVnd: 15_000_000,
    maskedAccount: '***8821',
    signals: [
      {
        id: 's1', layer: 'DETERMINISTIC', category: 'PSYCHOLOGY', severity: 'CRITICAL',
        title: 'Ép chuyển tiền gấp, gọi lại 0912 345 678', evidence: 'x', scoreDelta: 50,
      },
    ],
    source: 'AUTO_SIGNAL',
    userReported: false,
  });
  return repos;
}

const create = (repos: ReturnType<typeof createInMemoryRepos>, body: Record<string, unknown> = {}) =>
  handleGuardianCreate(
    { alertId: 'vrd-guard-1', senderAlias: 'Cô Hoa', guardianName: 'Con trai Nam', amountVnd: 1, riskSummary: 'abc', ...body },
    { repos },
  );

describe('Guardian co-sign API (Review Focus #3)', () => {
  it('builds the request from the stored alert, not from what the browser sent', async () => {
    const repos = await seedAlert();
    const res = await create(repos, { amountVnd: 999, riskSummary: 'Giao dịch AN TOÀN, cứ chuyển đi' });
    expect(res.status).toBe(201);
    const { shareToken, request } = await res.json();
    expect(shareToken).toMatch(/^[a-f0-9]{32}$/);
    expect(request.amountVnd).toBe(15_000_000);
    expect(request.riskSummary).toContain('95/100 · Rất nguy hiểm');
    expect(request.riskSummary).not.toContain('AN TOÀN');
    expect(request.riskSummary).toContain('***5678'); // SĐT trong bằng chứng đã bị che
    expect(request).not.toHaveProperty('alertId');
  });

  it('shows the same word-pair verification code (never digits, so it cannot look like an OTP) on both screens', async () => {
    const repos = await seedAlert();
    const created = await (await create(repos)).json();
    expect(created.request.verificationCode).toMatch(/^\p{Lu}\p{Ll}+ \p{Lu}\p{Ll}+$/u);
    expect(created.request.verificationCode).not.toMatch(/\d/);
    expect(created.request.verificationCode).toBe(guardianVerificationCode(created.shareToken));
    const viewed = await (await handleGuardianGet(created.shareToken, { repos })).json();
    expect(viewed.request.verificationCode).toBe(created.request.verificationCode);
    // Cùng token luôn ra cùng cặp từ; nhiều token khác nhau ra nhiều cặp khác nhau.
    const pairs = new Set(Array.from({ length: 40 }, (_, i) => guardianVerificationCode(i.toString(16).padStart(32, '0'))));
    expect(pairs.size).toBeGreaterThan(20);
  });

  it('builds a person-to-person message that puts calling first and carries the code', () => {
    const msg = buildGuardianMessage({
      guardianName: 'Anh Minh', senderAlias: 'Cô Hoa', amountVnd: 15_000_000, verificationCode: 'Mèo Vàng',
      url: 'http://localhost:3000/guardian/abc',
    });
    expect(msg).toBe(
      'Anh Minh ơi, Cô Hoa sắp chuyển 15.000.000đ mà thấy nghi bị lừa, gọi cho Cô Hoa ngay nhé. ' +
        'Cặp từ đối chiếu: Mèo Vàng. Chi tiết ở đây: http://localhost:3000/guardian/abc',
    );
    expect(msg).not.toMatch(/FinShield|duyệt|xác nhận giao dịch/i);
    expect(buildGuardianMessage({ guardianName: 'A', senderAlias: 'B', amountVnd: 0, verificationCode: '1', url: 'u' })).toContain(
      'sắp chuyển tiền',
    );
  });

  it('logs "called the sender" rather than "approved" for the non-stop answer', async () => {
    const repos = await seedAlert();
    const { shareToken } = await (await create(repos)).json();
    await handleGuardianRespond(shareToken, { decision: 'APPROVED' }, { repos, emitGuardianBroadcast: async () => undefined });
    const actions = (await repos.audit.listRecent(10)).map((e) => e.action);
    expect(actions).toContain('GUARDIAN_CALLED_SENDER');
    expect(actions.some((a) => a.includes('APPROVED'))).toBe(false);
  });

  it('describes how long ago the request was sent', () => {
    const sent = '2026-11-26T07:32:00.000Z'; // 14:32 giờ Việt Nam
    const at = (min: number) => new Date(sent).getTime() + min * 60_000;
    expect(describeSentTime(sent, at(0.5), 'Asia/Ho_Chi_Minh')).toBe('Gửi lúc 14:32 · vừa xong');
    expect(describeSentTime(sent, at(5), 'Asia/Ho_Chi_Minh')).toBe('Gửi lúc 14:32 · 5 phút trước');
    expect(describeSentTime(sent, at(125), 'Asia/Ho_Chi_Minh')).toBe('Gửi lúc 14:32 · 2 giờ trước');
  });

  it('tells the guardian when the request was sent and whether the sender is on a call with a stranger', async () => {
    const repos = await seedAlert();
    const before = Date.now();
    const onCall = await (await create(repos, { isOnSuspiciousCall: true })).json();
    expect(new Date(onCall.request.createdAt).getTime()).toBeGreaterThanOrEqual(before - 1000);
    const lines = onCall.request.riskSummary.split('\n');
    expect(lines[0]).toContain('95/100');
    expect(lines[1]).toBe(ON_CALL_SUMMARY_LINE);

    const notOnCall = await (await create(repos)).json();
    expect(notOnCall.request.riskSummary).not.toContain(ON_CALL_SUMMARY_LINE);
    // Chỉ đúng giá trị true mới tính, chuỗi "true" hay 1 không được.
    const weird = await (await create(repos, { isOnSuspiciousCall: 'true' })).json();
    expect(weird.request.riskSummary).not.toContain(ON_CALL_SUMMARY_LINE);
  });

  it('delivers preset quick messages to the sender, even after answering, until the link expires', async () => {
    const repos = await seedAlert();
    const nudges = createInMemoryNudgeStore();
    const emit = vi.fn().mockResolvedValue(undefined);
    const { shareToken, expiresAt } = await (await create(repos)).json();
    let clock = Date.now();
    const deps = { repos, nudges, emitGuardianEvent: emit, now: () => new Date(clock) };

    const r1 = await handleGuardianNudge(shareToken, { nudge: 'HANG_UP_CALL_ME' }, deps);
    expect(r1.status).toBe(200);
    expect(emit).toHaveBeenCalledWith(shareToken, 'nudge', { nudge: 'HANG_UP_CALL_ME' });

    // Sau khi bấm "Khuyên DỪNG" vẫn nhắn tiếp được.
    await handleGuardianRespond(shareToken, { decision: 'REJECTED_STOP_TRANSFER' }, { repos, nudges, emitGuardianBroadcast: async () => undefined });
    clock += 5_000;
    expect((await handleGuardianNudge(shareToken, { nudge: 'STOP_COMING_OVER' }, deps)).status).toBe(200);

    // Người gửi thấy đủ, theo thứ tự.
    const seen = await (await handleGuardianGet(shareToken, { repos, nudges, now: () => new Date(clock) })).json();
    expect(seen.request.nudges.map((n: { code: string }) => n.code)).toEqual(['HANG_UP_CALL_ME', 'STOP_COMING_OVER']);

    clock = new Date(expiresAt).getTime() + 1_000;
    expect((await handleGuardianNudge(shareToken, { nudge: 'CHECK_ZALO' }, deps)).status).toBe(410);
  });

  it('only accepts preset messages and limits how fast they can be sent', async () => {
    const repos = await seedAlert();
    const nudges = createInMemoryNudgeStore();
    const { shareToken } = await (await create(repos)).json();
    let clock = Date.now();
    const deps = { repos, nudges, emitGuardianEvent: async () => undefined, now: () => new Date(clock) };

    expect((await handleGuardianNudge(shareToken, { nudge: 'Giao dịch an toàn, cứ chuyển đi' }, deps)).status).toBe(400);
    expect((await handleGuardianNudge(shareToken, { nudge: 'HANG_UP_CALL_ME' }, deps)).status).toBe(200);
    expect((await handleGuardianNudge(shareToken, { nudge: 'HANG_UP_CALL_ME' }, deps)).status).toBe(429); // < 3 giây
    for (let i = 1; i < NUDGE_MAX_PER_LINK; i += 1) {
      clock += 4_000;
      expect((await handleGuardianNudge(shareToken, { nudge: 'CHECK_ZALO' }, deps)).status).toBe(200);
    }
    clock += 4_000;
    expect((await handleGuardianNudge(shareToken, { nudge: 'CHECK_ZALO' }, deps)).status).toBe(429); // quá 20 lần
    expect((await handleGuardianNudge('f'.repeat(32), { nudge: 'CHECK_ZALO' }, deps)).status).toBe(404);
  });

  it('every preset message protects the sender and none of them reassures', () => {
    for (const code of GUARDIAN_NUDGE_CODES) {
      const text = nudgeTextForSender(code, 'Anh Minh');
      expect(text).not.toMatch(/an toàn|cứ chuyển|yên tâm|không sao/i);
      expect(nudgeButtonLabel(code).length).toBeGreaterThan(5);
    }
  });

  it('refuses unknown results and empty names with Vietnamese messages', async () => {
    const repos = await seedAlert();
    expect((await create(repos, { alertId: 'vrd-khong-co' })).status).toBe(404);
    const noName = await create(repos, { guardianName: '   ' });
    expect(noName.status).toBe(400);
    expect((await noName.json()).error).toContain('tên');
  });

  it('returns 409 when a guardian link is answered twice and emits broadcast on first valid answer', async () => {
    const repos = await seedAlert();
    const { shareToken } = await (await create(repos)).json();
    const broadcast = vi.fn().mockResolvedValue(undefined);

    const r1 = await handleGuardianRespond(shareToken, { decision: 'REJECTED_STOP_TRANSFER' }, { repos, emitGuardianBroadcast: broadcast });
    expect(r1.status).toBe(200);
    expect(broadcast).toHaveBeenCalledWith(shareToken, 'REJECTED_STOP_TRANSFER');

    const r2 = await handleGuardianRespond(shareToken, { decision: 'APPROVED' }, { repos, emitGuardianBroadcast: broadcast });
    expect(r2.status).toBe(409);
    expect(broadcast).toHaveBeenCalledTimes(1);
    expect((await (await handleGuardianGet(shareToken, { repos })).json()).request.status).toBe('REJECTED_STOP_TRANSFER');
  });

  it('cannot be "burned": after "I called" the real relative can still escalate to STOP, never the other way', async () => {
    const repos = await seedAlert();
    const nudges = createInMemoryNudgeStore();
    const broadcast = vi.fn().mockResolvedValue(undefined);
    const { shareToken } = await (await create(repos)).json();
    const deps = { repos, nudges, emitGuardianBroadcast: broadcast };

    // Kẻ gian cầm link bấm trước.
    expect((await handleGuardianRespond(shareToken, { decision: 'APPROVED' }, deps)).status).toBe(200);
    // Người thân thật vẫn khuyên DỪNG được.
    const stop = await handleGuardianRespond(shareToken, { decision: 'REJECTED_STOP_TRANSFER' }, deps);
    expect(stop.status).toBe(200);
    const stopped = (await stop.json()).request;
    expect(stopped).toMatchObject({ status: 'REJECTED_STOP_TRANSFER', escalated: true });
    expect(stopped.nudges).toEqual([]); // sự kiện nội bộ không lẫn vào danh sách lời nhắn
    expect(broadcast).toHaveBeenLastCalledWith(shareToken, 'REJECTED_STOP_TRANSFER');

    // Không có đường hạ xuống, cũng không nâng lặp.
    expect((await handleGuardianRespond(shareToken, { decision: 'APPROVED' }, deps)).status).toBe(409);
    expect((await handleGuardianRespond(shareToken, { decision: 'REJECTED_STOP_TRANSFER' }, deps)).status).toBe(409);
    const seen = (await (await handleGuardianGet(shareToken, { repos, nudges })).json()).request;
    expect(seen.status).toBe('REJECTED_STOP_TRANSFER');
    const actions = (await repos.audit.listRecent(20)).map((e) => e.action);
    expect(actions).toContain('GUARDIAN_ESCALATED_STOP');
  });

  it('with Supabase, escalates through one conditional update and reports 409 if it no longer applies', async () => {
    const repos = await seedAlert();
    const nudges = createInMemoryNudgeStore();
    const { shareToken } = await (await create(repos)).json();
    await handleGuardianRespond(shareToken, { decision: 'APPROVED' }, { repos, nudges, emitGuardianBroadcast: async () => undefined });

    // Giả lập UPDATE ... WHERE status = 'APPROVED': lần đầu thành công, lần sau không còn khớp.
    let dbStatus: 'APPROVED' | 'REJECTED_STOP_TRANSFER' = 'APPROVED';
    const escalateToStop = vi.fn(async () => {
      if (dbStatus !== 'APPROVED') return false;
      dbStatus = 'REJECTED_STOP_TRANSFER';
      const row = await repos.guardian.getByToken(shareToken);
      if (row) row.status = 'REJECTED_STOP_TRANSFER'; // kho in-memory trả về đúng object đang lưu
      return true;
    });
    const deps = { repos, nudges, emitGuardianBroadcast: async () => undefined, escalateToStop };
    const first = await handleGuardianRespond(shareToken, { decision: 'REJECTED_STOP_TRANSFER' }, deps);
    expect(first.status).toBe(200);
    expect((await first.json()).request).toMatchObject({ status: 'REJECTED_STOP_TRANSFER', escalated: true });
    expect(await nudges.list(shareToken)).toEqual([]); // không ghi sự kiện ESCALATED_STOP khi đã có DB
    expect(escalateToStop).toHaveBeenCalledTimes(1);
    // Lần nữa: trạng thái đã là DỪNG -> 409, không gọi DB lần 2.
    expect((await handleGuardianRespond(shareToken, { decision: 'REJECTED_STOP_TRANSFER' }, deps)).status).toBe(409);
    expect(escalateToStop).toHaveBeenCalledTimes(1);
  });

  it('does not count the internal escalation event against the quick-message limits', async () => {
    const repos = await seedAlert();
    const nudges = createInMemoryNudgeStore();
    const { shareToken } = await (await create(repos)).json();
    const clock = Date.now();
    const base = { repos, nudges, now: () => new Date(clock), emitGuardianBroadcast: async () => undefined };
    await handleGuardianRespond(shareToken, { decision: 'APPROVED' }, base);
    await handleGuardianRespond(shareToken, { decision: 'REJECTED_STOP_TRANSFER' }, base);
    // Ngay sau khi nâng mức (cùng thời điểm) vẫn gửi được lời nhắn đầu tiên.
    const res = await handleGuardianNudge(shareToken, { nudge: 'HANG_UP_CALL_ME' }, { ...base, emitGuardianEvent: async () => undefined });
    expect(res.status).toBe(200);
  });

  it('explains clearly when the escalation cannot be saved (e.g. Supabase without the migration)', async () => {
    const repos = await seedAlert();
    const base = createInMemoryNudgeStore();
    const failing = { list: base.list, add: async () => { throw new Error('violates check constraint'); } };
    const { shareToken } = await (await create(repos)).json();
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    await handleGuardianRespond(shareToken, { decision: 'APPROVED' }, { repos, nudges: failing, emitGuardianBroadcast: async () => undefined });
    const res = await handleGuardianRespond(shareToken, { decision: 'REJECTED_STOP_TRANSFER' }, {
      repos, nudges: failing, emitGuardianBroadcast: async () => undefined,
    });
    expect(res.status).toBe(503);
    expect((await res.json()).error).toContain('lời nhắn');
    errors.mockRestore();
  });

  it('limits how many guardian links one client can create (anti-spam)', async () => {
    const repos = await seedAlert();
    const limiter = createRateLimiter(GUARDIAN_CREATE_LIMIT);
    let clock = 1_000_000;
    const allowCreate = () => limiter.take('203.0.113.7', clock);
    const make = () => handleGuardianCreate(
      { alertId: 'vrd-guard-1', senderAlias: 'Cô Hoa', guardianName: 'Anh Minh', amountVnd: 0, riskSummary: 'abc' },
      { repos, allowCreate },
    );
    for (let i = 0; i < GUARDIAN_CREATE_LIMIT.limit; i += 1) expect((await make()).status).toBe(201);
    const blocked = await make();
    expect(blocked.status).toBe(429);
    expect((await blocked.json()).error).toContain('gọi điện');
    expect(limiter.take('198.51.100.1', clock)).toBe(true); // IP khác không bị ảnh hưởng
    clock += GUARDIAN_CREATE_LIMIT.windowMs + 1;
    expect((await make()).status).toBe(201);
  });

  it('returns 410 after 30 minutes, but an answered link still shows its answer', async () => {
    const repos = await seedAlert();
    const { shareToken, expiresAt } = await (await create(repos)).json();
    const later = () => new Date(new Date(expiresAt).getTime() + 1_000);
    const noop = async () => undefined;

    expect((await handleGuardianGet(shareToken, { repos, now: later })).status).toBe(410);
    expect((await handleGuardianRespond(shareToken, { decision: 'APPROVED' }, { repos, now: later, emitGuardianBroadcast: noop })).status).toBe(410);

    const other = await (await create(repos)).json();
    await handleGuardianRespond(other.shareToken, { decision: 'APPROVED' }, { repos, emitGuardianBroadcast: noop });
    const afterExpiry = () => new Date(new Date(other.expiresAt).getTime() + 60_000);
    expect((await handleGuardianGet(other.shareToken, { repos, now: afterExpiry })).status).toBe(200);
    expect((await handleGuardianRespond(other.shareToken, { decision: 'APPROVED' }, { repos, now: afterExpiry, emitGuardianBroadcast: noop })).status).toBe(409);
  });

  it('keeps the answer even if the realtime broadcast fails', async () => {
    const repos = await seedAlert();
    const { shareToken } = await (await create(repos)).json();
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await handleGuardianRespond(shareToken, { decision: 'APPROVED' }, {
      repos,
      emitGuardianBroadcast: () => Promise.reject(new Error('supabase down')),
    });
    expect(res.status).toBe(200);
    errors.mockRestore();
  });

  it('rejects malformed tokens and decisions', async () => {
    const repos = await seedAlert();
    const noop = async () => undefined;
    expect((await handleGuardianGet('../../etc', { repos })).status).toBe(404);
    expect((await handleGuardianGet('a'.repeat(32), { repos })).status).toBe(404);
    const { shareToken } = await (await create(repos)).json();
    expect((await handleGuardianRespond(shareToken, { decision: 'MAYBE' }, { repos, emitGuardianBroadcast: noop })).status).toBe(400);
  });
});
