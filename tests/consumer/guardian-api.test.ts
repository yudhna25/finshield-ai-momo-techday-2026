import { describe, it, expect, vi } from 'vitest';
import {
  guardianVerificationCode,
  handleGuardianCreate,
  handleGuardianGet,
  handleGuardianRespond,
} from '@/app/api/shield/_lib/guardian';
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
    expect(request.riskSummary).toContain('95/100 — Rất nguy hiểm');
    expect(request.riskSummary).not.toContain('AN TOÀN');
    expect(request.riskSummary).toContain('***5678'); // SĐT trong bằng chứng đã bị che
    expect(request).not.toHaveProperty('alertId');
  });

  it('shows the same 4-digit verification code to the sender and to the guardian page', async () => {
    const repos = await seedAlert();
    const created = await (await create(repos)).json();
    expect(created.request.verificationCode).toMatch(/^\d{4}$/);
    expect(created.request.verificationCode).toBe(guardianVerificationCode(created.shareToken));
    const viewed = await (await handleGuardianGet(created.shareToken, { repos })).json();
    expect(viewed.request.verificationCode).toBe(created.request.verificationCode);
  });

  it('builds a person-to-person message that puts calling first and carries the code', () => {
    const msg = buildGuardianMessage({
      guardianName: 'Anh Minh', senderAlias: 'Cô Hoa', amountVnd: 15_000_000, verificationCode: '0427',
      url: 'http://localhost:3000/guardian/abc',
    });
    expect(msg).toBe(
      'Anh Minh ơi, Cô Hoa sắp chuyển 15.000.000đ mà thấy nghi bị lừa, gọi cho Cô Hoa ngay nhé. ' +
        'Mã đối chiếu: 0427. Chi tiết ở đây: http://localhost:3000/guardian/abc',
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
