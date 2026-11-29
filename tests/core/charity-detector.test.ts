import { describe, expect, it } from 'vitest';
import {
  checkCharity,
  describeCharityMatch,
  normalizeCharityAccount,
  readCharityResult,
  runCharityCheck,
} from '@/lib/detectors/charity';
import { runDeterministicFilter } from '@/lib/detectors';
import { analyzeShieldInput } from '@/lib/ai/consumer-agent';
import type { CharityAccount } from '@/lib/official-data';
import { createInMemoryRepos } from '@/shared/in-memory-repos';
import { AnalyzeRequestSchema } from '@/shared/schemas';
import { EMPTY_FORM, buildAnalyzeRequest, withCharityCheck } from '@/components/consumer/build-request';
import { buildQrIntakeSubmission } from '@/components/consumer/qr-intake';

// Danh sách giả lập (không phải file dữ liệu thật): tổ chức và số tài khoản đều hư cấu.
const FIXTURE: CharityAccount[] = [
  {
    id: 'anh-duong-vcb',
    organization: 'Quỹ Ánh Dương',
    campaign: 'Ủng hộ vùng lũ 2026',
    bankBin: '970436',
    bankName: 'Vietcombank',
    accountNumber: '0011001932418',
    accountName: 'Quỹ Ánh Dương',
    sourceUrl: 'https://quyanhduong.example/ung-ho',
    checkedAt: '2026-11-28',
  },
  {
    id: 'bep-am-bidv',
    organization: 'Hội Bếp Ấm',
    campaign: 'Áo ấm mùa đông 2024',
    bankBin: '970418',
    bankName: 'BIDV',
    accountNumber: '1200979797',
    accountName: 'Hội Bếp Ấm',
    campaignEndsAt: '2024-12-31',
    sourceUrl: 'https://hoibepam.example/thong-bao',
    checkedAt: '2026-11-28',
  },
  {
    id: 'anh-duong-alias',
    organization: 'Quỹ Ánh Dương',
    campaign: 'Tài khoản dùng cho nhiều đợt',
    bankBin: '970436',
    bankName: 'Vietcombank',
    accountNumber: 'H2025',
    accountName: 'Quỹ Ánh Dương',
    note: 'Tài khoản định danh dùng lại cho nhiều đợt vận động.',
    sourceUrl: 'https://quyanhduong.example/tai-khoan',
    checkedAt: '2026-11-29',
  },
];

const NOW = new Date('2026-11-29T03:00:00Z');

function donationQr(account: string, purpose: string) {
  const tlv = (tag: string, value: string) => tag + String(Buffer.byteLength(value)).padStart(2, '0') + value;
  const merchant = tlv('00', 'A000000727') + tlv('01', tlv('00', '970415') + tlv('01', account)) + tlv('02', 'QRIBFTTA');
  const body = '000201' + tlv('38', merchant) + '53037045802VN' + tlv('62', tlv('08', purpose)) + '6304';
  let crc = 0xffff;
  for (const byte of Buffer.from(body)) {
    crc ^= byte << 8;
    for (let bit = 0; bit < 8; bit++) crc = ((crc << 1) ^ (crc & 0x8000 ? 0x1021 : 0)) & 0xffff;
  }
  return body + crc.toString(16).padStart(4, '0').toUpperCase();
}

describe('charity check against sourced official accounts (Task 13)', () => {
  it('normalises account formatting', () => {
    expect(normalizeCharityAccount('0011 00.1932-418')).toBe('0011001932418');
    const match = checkCharity({ accountNumber: '0011 00.1932-418', bankBin: '970436' }, NOW, FIXTURE);
    expect(match.status).toBe('MATCH_ACTIVE');
    expect(match.account?.id).toBe('anh-duong-vcb');
    // So khớp không phân biệt hoa/thường cho tài khoản chữ-số.
    expect(checkCharity({ accountNumber: 'h2025' }, NOW, FIXTURE)).toMatchObject({
      status: 'MATCH_ACTIVE', account: { id: 'anh-duong-alias' },
    });
    expect(describeCharityMatch(match)).toBe(
      'Khớp tài khoản công bố trên trang chính thức của Quỹ Ánh Dương (tra ngày 28/11/2026)',
    );
  });

  it('reports an ended campaign as expired', () => {
    const match = checkCharity({ accountNumber: '1200 979 797', bankBin: '970418' }, NOW, FIXTURE);
    expect(match.status).toBe('MATCH_EXPIRED');
    expect(match.account?.id).toBe('bep-am-bidv');
    const copy = describeCharityMatch(match);
    expect(copy).toBe(
      'Tài khoản này từng được công bố cho chiến dịch Áo ấm mùa đông 2024 (đã kết thúc). Hãy kiểm tra trang chính thức trước khi chuyển.',
    );
    expect(copy).not.toMatch(/Khớp/);
    // Ngày kết thúc vẫn còn hạn (giờ Việt Nam); hết hạn từ ngày hôm sau.
    expect(checkCharity({ accountNumber: '1200979797' }, new Date('2024-12-31T16:59:00Z'), FIXTURE).status).toBe('MATCH_ACTIVE');
    expect(checkCharity({ accountNumber: '1200979797' }, new Date('2024-12-31T17:00:00Z'), FIXTURE).status).toBe('MATCH_EXPIRED');
  });

  it('flags impersonation when the organisation is named but the account is unknown', () => {
    const match = checkCharity(
      { text: 'Quỹ Ánh Dương kêu gọi ủng hộ bà con vùng lũ. STK 0000 1234 5678 Vietcombank.' },
      NOW,
      FIXTURE,
    );
    expect(match.status).toBe('IMPERSONATION');
    expect(match.account).toBeUndefined();
    // Không dấu vẫn nhận ra tên tổ chức.
    expect(checkCharity({ text: 'quy anh duong can ung ho gap', accountNumber: '000012345678' }, NOW, FIXTURE).status)
      .toBe('IMPERSONATION');
    // Tài khoản đúng số nhưng sai ngân hàng cũng không có trong danh sách.
    expect(checkCharity({ text: 'Ủng hộ Quỹ Ánh Dương', accountNumber: '0011001932418', bankBin: '970418' }, NOW, FIXTURE).status)
      .toBe('IMPERSONATION');
  });

  it('flags a personal account presented as a fund', () => {
    const match = checkCharity(
      {
        text: 'Quỹ Mầm Xanh kêu gọi ủng hộ các em nhỏ vùng cao, chuyển khoản vào STK 000012345678.',
        accountNumber: '000012345678',
        recipientName: 'NGUYEN VAN BINH',
      },
      NOW,
      FIXTURE,
    );
    expect(match.status).toBe('NOT_LISTED');
    expect(match.redFlags).toContain('PERSONAL_ACCOUNT_AS_FUND');
    // Tên người nhận đọc từ chính lời kêu gọi cũng được dùng.
    expect(checkCharity({ text: 'Quỹ Mầm Xanh nhận ủng hộ qua STK 000012345678, chủ tài khoản TRAN THI HOA.' }, NOW, FIXTURE).redFlags)
      .toContain('PERSONAL_ACCOUNT_AS_FUND');
    // Tên tổ chức thật thì không gắn cờ.
    expect(checkCharity({ text: 'Quỹ Mầm Xanh nhận ủng hộ', accountNumber: '000012345678', recipientName: 'QUY MAM XANH' }, NOW, FIXTURE).redFlags)
      .not.toContain('PERSONAL_ACCOUNT_AS_FUND');
  });

  it('NOT_LISTED with no organisation named', () => {
    const match = checkCharity({ text: 'Mọi người ủng hộ bé Na chữa bệnh nhé, STK 000012345678.' }, NOW, FIXTURE);
    expect(match.status).toBe('NOT_LISTED');
    expect(match.account).toBeUndefined();
    expect(describeCharityMatch(match)).toBe('Không có trong danh sách chính thức');
    // Năm "2025" trong câu không bị coi là số tài khoản.
    expect(checkCharity({ text: 'Ủng hộ đồng bào bão lũ năm 2025' }, NOW, FIXTURE).status).toBe('NOT_LISTED');
  });

  it('reads the other red flags from the appeal', () => {
    const flags = checkCharity(
      {
        text: 'Bé đang nguy kịch, mọi người chuyển gấp giúp em vào STK 000012345678 hoặc STK 000087654321. '
          + 'Điền thông tin tại ungho-be-na.example và đọc mã OTP để xác nhận.',
      },
      NOW,
      FIXTURE,
    ).redFlags;
    expect(flags).toEqual(expect.arrayContaining(['URGENCY', 'MULTI_ACCOUNT', 'OTP_OR_LINK', 'NO_DISCLOSURE']));
    // Có nói công khai sao kê thì không gắn NO_DISCLOSURE.
    expect(checkCharity({ text: 'Nhóm sẽ công khai sao kê hằng tuần, mọi người ủng hộ bé Na qua STK 000012345678.' }, NOW, FIXTURE).redFlags)
      .not.toContain('NO_DISCLOSURE');
    // Tên người nhận khác tên tổ chức có trong danh sách.
    expect(checkCharity({ text: 'Ủng hộ Quỹ Ánh Dương', accountNumber: '0011001932418', recipientName: 'LE VAN CUONG' }, NOW, FIXTURE))
      .toMatchObject({ status: 'MATCH_ACTIVE', redFlags: ['NAME_MISMATCH'] });
    expect(checkCharity({ accountNumber: '0011001932418', recipientName: 'QUY ANH DUONG' }, NOW, FIXTURE).redFlags).toEqual([]);
  });

  it('does not ignore a supplied wrong bank or a second unknown account', () => {
    expect(checkCharity({ accountNumber: 'H2025', bankBin: 'wrong-bank' }, NOW, FIXTURE).status).toBe('NOT_LISTED');
    expect(checkCharity({ text: 'Quỹ Ánh Dương, STK 000012345678', accountNumber: 'H2025' }, NOW, FIXTURE).status)
      .toBe('IMPERSONATION');
    expect(checkCharity({ text: 'Quỹ Ánh Dương, STK H2025', bankBin: '970418' }, NOW, FIXTURE).status)
      .toBe('IMPERSONATION');
  });

  it('keeps appeal warnings even when an official account matches', () => {
    expect(checkCharity({ text: 'Quỹ Ánh Dương, chuyển gấp ngay hôm nay!', accountNumber: 'H2025' }, NOW, FIXTURE).redFlags)
      .toContain('URGENCY');
  });

  it('matches letter suffixes and prefers a reusable active entry over an old campaign', () => {
    const list = [{ ...FIXTURE[2], accountNumber: 'AB2025X' }, { ...FIXTURE[2], campaignEndsAt: '2020-01-01' }, FIXTURE[2]];
    expect(checkCharity({ text: 'Quỹ Ánh Dương: STK ab2025x' }, NOW, list).account?.accountNumber).toBe('AB2025X');
    expect(checkCharity({ accountNumber: 'H2025' }, NOW, list).status).toBe('MATCH_ACTIVE');
  });

  it('flags a named organisation different from the matched account owner', () => {
    const match = checkCharity({ text: 'Hội Bếp Ấm nhận quyên góp', accountNumber: 'H2025' }, NOW, FIXTURE);
    expect(match.redFlags).toContain('NAME_MISMATCH');
  });

  it('shows impersonation when an image adds a warning to an earlier active match', () => {
    const result = readCharityResult([{ id: 'charity-match:anh-duong-alias' },
      { id: 'charity-impersonation:anh-duong-alias' }], FIXTURE);
    expect(result.match.status).toBe('IMPERSONATION');
    expect(result.match.account).toBeUndefined();
  });

  it('turns the match into verdict signals the result block can read back', () => {
    const impersonation = runCharityCheck({ text: 'Quỹ Ánh Dương cần ủng hộ gấp, STK 000012345678' }, NOW, FIXTURE);
    expect(impersonation.applies).toBe(true);
    expect(impersonation.typology).toBe('CHARITY_SCAM');
    expect(impersonation.signals.find((s) => s.id.startsWith('charity-impersonation'))?.severity).toBe('HIGH');
    expect(readCharityResult(impersonation.signals, FIXTURE)).toMatchObject({
      match: { status: 'IMPERSONATION' }, organization: { organization: 'Quỹ Ánh Dương' },
    });

    const expired = runCharityCheck({ accountNumber: '1200979797' }, NOW, FIXTURE, { force: true });
    expect(readCharityResult(expired.signals, FIXTURE).match).toMatchObject({
      status: 'MATCH_EXPIRED', account: { id: 'bep-am-bidv' }, redFlags: [],
    });

    const notCharity = runCharityCheck({ text: 'Chuyển 500k tiền ăn trưa cho Lan nhé' }, NOW, FIXTURE);
    expect(notCharity.applies).toBe(false);
    expect(notCharity.signals).toEqual([]);
    expect(readCharityResult([], FIXTURE).match).toEqual({ status: 'NOT_LISTED', redFlags: [] });

    // Hai dấu hiệu trở lên là lừa đảo quyên góp.
    expect(runCharityCheck({ text: 'Ủng hộ bé Na chữa bệnh hiểm nghèo, chuyển gấp vào STK 000012345678 hoặc 000087654321' }, NOW, FIXTURE).typology)
      .toBe('CHARITY_SCAM');
  });
});

describe('charity signals in the check flow (real official list)', () => {
  const secret = 'charity-test';

  it('accepts the CHARITY_CHECK channel in the request contract', () => {
    expect(AnalyzeRequestSchema.parse({ channel: 'CHARITY_CHECK', recipientAccount: '111135888888' }).channel).toBe('CHARITY_CHECK');
  });

  it('marks impersonation of a listed organisation as a high-risk charity scam', async () => {
    const result = await runDeterministicFilter({
      channel: 'CHARITY_CHECK',
      text: 'Mặt trận Tổ quốc kêu gọi ủng hộ đồng bào vùng lũ, chuyển khoản vào STK 000012345678.',
    }, [], secret);
    expect(result.preliminaryTypology).toBe('CHARITY_SCAM');
    expect(result.riskLevel).toBe('HIGH');
    expect(result.signals.some((s) => s.id.startsWith('charity-impersonation'))).toBe(true);
  });

  it('keeps a listed active account safe and an ended campaign at caution', async () => {
    const active = await runDeterministicFilter({ channel: 'CHARITY_CHECK', recipientAccount: '1111 3588 8888', bankCode: '970415' }, [], secret);
    expect(active.riskLevel).toBe('SAFE');
    expect(active.signals.map((s) => s.id)).toContain('charity-match:mttq-qvn-vietinbank');

    const ended = await runDeterministicFilter({ channel: 'CHARITY_CHECK', recipientAccount: '0011 00.1932-418' }, [], secret);
    expect(ended.riskLevel).toBe('CAUTION');
    expect(ended.signals.map((s) => s.id)).toContain('charity-expired:mttq-bao3-vietcombank');
  });

  it('keeps a selected bank authoritative when preparing a charity request', async () => {
    const request = withCharityCheck(buildAnalyzeRequest({ ...EMPTY_FORM,
      content: donationQr('111135888888', 'Ung ho'),
    }, 'cs-charity'), '970436');
    expect(request).toMatchObject({ channel: 'CHARITY_CHECK', bankCode: '970436', clientSessionId: 'cs-charity' });
    const result = await runDeterministicFilter(request, [], secret);
    expect(result.charity?.match.status).toBe('NOT_LISTED');
  });

  it.each(['', 'Mặt trận Tổ quốc nhận quyên góp.'])(
    'matches an official account with Ngân hàng khác and appeal "%s"', async (content) => {
      const request = withCharityCheck(buildAnalyzeRequest({ ...EMPTY_FORM,
        content, recipientAccount: '1111 3588 8888',
      }), 'OTHER');
      const result = await runDeterministicFilter(request, [], secret);
      expect(result.charity?.match.status).toBe('MATCH_ACTIVE');
      expect(result.charity?.match.account?.id).toBe('mttq-qvn-vietinbank');
      expect(request).not.toHaveProperty('bankCode');
      expect(result.riskLevel).toBe('SAFE');
    },
  );

  it.each(['pasted QR', 'QR query intake'])(
    'uses the QR bank with Ngân hàng khác for %s', async (source) => {
      const payload = donationQr('111135888888', 'Ung ho');
      const base = source === 'pasted QR'
        ? buildAnalyzeRequest({ ...EMPTY_FORM, content: payload })
        : buildQrIntakeSubmission(payload, EMPTY_FORM)!.request;
      const request = withCharityCheck(base, 'OTHER');
      const result = await runDeterministicFilter(request, [], secret);
      expect(result.charity?.match.status).toBe('MATCH_ACTIVE');
      expect(result.charity?.match.account?.bankBin).toBe('970415');
      expect(request).not.toHaveProperty('bankCode');
      expect(result.decodedQr?.bankBin).toBe('970415');
      expect(result.signals.map(signal => signal.id)).toContain('charity-match:mttq-qvn-vietinbank');
    },
  );

  it('leaves ordinary checks without charity signals', async () => {
    const result = await runDeterministicFilter({ channel: 'TRANSFER', text: 'Chuyển tiền nhà tháng 12', recipientAccount: '000012345678' }, [], secret);
    expect(result.signals.some((s) => s.id.startsWith('charity-'))).toBe(false);
  });

  it('checks the bank and account decoded from a donation QR', async () => {
    const result = await runDeterministicFilter({ channel: 'CHARITY_CHECK',
      qrPayload: donationQr('111135888888', 'Ung ho') }, [], secret);
    expect(result.signals.some(s => s.id === 'charity-match:mttq-qvn-vietinbank')).toBe(true);
  });

  it('reads charity context from QR purpose and flags links submitted without text', async () => {
    const qr = await runDeterministicFilter({ channel: 'QR_SCAN',
      qrPayload: donationQr('000012345678', 'Quyen gop Mat tran To quoc') }, [], secret);
    expect(qr.preliminaryTypology).toBe('CHARITY_SCAM');
    const link = await runDeterministicFilter({ channel: 'CHARITY_CHECK', url: 'https://quyen-gop.example' }, [], secret);
    expect(link.charity?.match.redFlags).toContain('OTP_OR_LINK');
  });

  it('gives the model charity context only for charity checks', async () => {
    const prompts: Array<{ systemPrompt: string; userPrompt: string }> = [];
    const deepseekCall = (async (input: { systemPrompt: string; userPrompt: string }) => {
      prompts.push(input);
      return { data: { riskScore: 60, typology: 'CHARITY_SCAM' }, usage: { cachedTokens: 0 }, estimatedCostVnd: 1, imageUsed: false };
    }) as never;
    const repos = createInMemoryRepos();
    const verdict = await analyzeShieldInput({
      channel: 'CHARITY_CHECK',
      text: 'Hội Chữ thập đỏ cần ủng hộ gấp cho vùng lũ, STK 000012345678, chủ tài khoản LE VAN CUONG.',
    }, { repos, hmacSecret: secret, deepseekCall, persistAlert: false });
    expect(verdict.typology).toBe('CHARITY_SCAM');
    const charityPrompt = prompts[0];
    expect(charityPrompt.systemPrompt).toMatch(/quyên góp/);
    expect(JSON.parse(charityPrompt.userPrompt).charity).toMatchObject({ status: 'IMPERSONATION' });
    expect(charityPrompt.userPrompt).not.toContain('000012345678');

    await analyzeShieldInput({ channel: 'CHAT_CHECK', text: 'Shop ơi, đơn hàng của mình giao chưa vậy? Mình chờ hai hôm rồi.' },
      { repos, hmacSecret: secret, deepseekCall, persistAlert: false });
    expect(prompts[1].systemPrompt).not.toMatch(/quyên góp/);
    expect(JSON.parse(prompts[1].userPrompt).charity).toBeUndefined();
  });

  it('keeps deterministic charity findings when the model says legitimate', async () => {
    const verdict = await analyzeShieldInput({ channel: 'CHARITY_CHECK',
      text: 'Mặt trận Tổ quốc nhận quyên góp, STK 000012345678.' }, {
      repos: createInMemoryRepos(), hmacSecret: secret, persistAlert: false,
      deepseekCall: (async () => ({ data: { riskScore: 0, typology: 'LEGITIMATE' },
        usage: { cachedTokens: 0 }, estimatedCostVnd: 0, imageUsed: false })) as never,
    });
    expect(verdict.typology).toBe('CHARITY_SCAM');
    expect(['HIGH', 'CRITICAL']).toContain(verdict.riskLevel);
  });

  it('checks charity details read from an image by the model', async () => {
    const verdict = await analyzeShieldInput({ channel: 'CHARITY_CHECK',
      text: 'Xin kiểm tra lời kêu gọi trong ảnh.' }, {
      repos: createInMemoryRepos(), hmacSecret: secret, persistAlert: false,
      deepseekCall: (async () => ({ data: { riskScore: 0, typology: 'LEGITIMATE',
        extractedText: 'Mặt trận Tổ quốc nhận quyên góp qua STK 000012345678.' },
        usage: { cachedTokens: 0 }, estimatedCostVnd: 0, imageUsed: true })) as never,
    });
    expect(verdict.typology).toBe('CHARITY_SCAM');
    expect(['HIGH', 'CRITICAL']).toContain(verdict.riskLevel);
    expect(verdict.signals.some(s => s.id.startsWith('charity-impersonation'))).toBe(true);
  });
});
