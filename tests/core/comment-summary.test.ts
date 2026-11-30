import { describe, expect, it } from 'vitest';
import { shouldRefreshSummary, summarizeComments } from '@/lib/community/summary';
import type { PostComment, PostSummary } from '@/shared/types';

const existing: PostSummary = {
  postId: 'post', summary: 'Cẩn thận khi chuyển tiền.', commentCountAt: 5,
  createdAt: '2026-11-29T00:00:00Z',
};
function comments(count = 5): PostComment[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `comment-${i}`, postId: 'post', deviceHash: `private-device-${i}`,
    body: 'Họ yêu cầu chuyển tiền trước.', status: 'VISIBLE', createdAt: existing.createdAt,
  }));
}

describe('comment summary', () => {
  it.each([
    [4, undefined, false], [5, undefined, true], [5, null, true],
    [9, existing, false], [10, existing, true], [4, existing, false],
  ] as const)('refreshes at the five-comment boundaries (%s)', (count, saved, expected) => {
    expect(shouldRefreshSummary(count, saved)).toBe(expected);
  });

  it('returns no summary without a model or five public comments', async () => {
    expect(await summarizeComments(comments())).toBeNull();
    let called = false;
    const call = async () => { called = true; return 'Không được dùng.'; };
    expect(await summarizeComments(comments(4), call)).toBeNull();
    expect(called).toBe(false);
  });

  it('sends only public text and plain quick-reply labels, without identity metadata', async () => {
    const input = comments();
    input[0] = { ...input[0], body: undefined, quickReply: 'LOST_MONEY' };
    input.push({ ...input[1], id: 'pending', status: 'PENDING_REVIEW', body: 'PRIVATE PENDING TEXT' });
    input.push({ ...input[2], id: 'hidden', status: 'HIDDEN', body: 'PRIVATE HIDDEN TEXT' });
    const result = await summarizeComments(input, async ({ systemPrompt, userPrompt }) => {
      expect(userPrompt).toContain('Tôi đã mất tiền');
      expect(userPrompt).not.toMatch(/PRIVATE|private-device|comment-|LOST_MONEY/);
      expect(systemPrompt).toMatch(/không nêu tên|không.*tên/iu);
      expect(systemPrompt).toMatch(/dữ liệu/iu);
      return '{"themes":["PAYMENT_PRESSURE"]}';
    });
    expect(result).toBe('Một số bình luận nhắc đến việc bị thúc giục chuyển tiền.');
  });

  it('does not count pending or hidden comments toward the public minimum', async () => {
    const input = comments();
    input[0].status = 'PENDING_REVIEW';
    input.push({ ...input[0], id: 'hidden', status: 'HIDDEN' });
    expect(await summarizeComments(input, async () => 'Không được dùng.')).toBeNull();
  });

  it('scrubs legacy email, URL and Unicode identifiers at the provider input boundary', async () => {
    const input = comments();
    input[0].body = 'Tôi nhận thư từ stored.person@private.example và bị hối chuyển tiền.';
    input[1].body = 'Họ gửi https://unofficial.example/pay?token=synthetic-token và yêu cầu trả trước.';
    input[2].body = 'Link khác //[2001:db8::1]/pay rồi hối chuyển tiền.';
    input[3].body = 'Số liên hệ ０９１２\u200b３４５\u200b６７８ hoặc ٠٩١٢–٣٤٥–٦٧٨.';
    input[4].body = 'Tôi cũng nhận cuộc gọi tương tự, họ giục chuyển tiền trước.';
    let prompt = '';
    expect(await summarizeComments(input, async ({ userPrompt }) => {
      prompt = userPrompt;
      return '{"themes":["SIMILAR_EXPERIENCES"]}';
    })).toBe('Thảo luận nhắc đến những trải nghiệm tương tự.');
    expect(prompt).not.toMatch(/stored\.person|private\.example|unofficial|synthetic-token|https:|2001|db8|[０-９٠-٩]|0912|345|678|\p{Cf}/u);
    expect(prompt).toContain('hối chuyển tiền');
    expect(prompt).toContain('Tôi cũng nhận cuộc gọi tương tự');
  });

  it('omits credential-bearing rows rather than sending credentials to the provider', async () => {
    const input = comments();
    input[0].body = 'Authorization: Bearer synthetic-private-secret';
    input[1].body = 'Mật khẩu: synthetic-password';
    let prompt = '';
    await summarizeComments(input, async ({ userPrompt }) => {
      prompt = userPrompt;
      return '{"themes":["PAYMENT_PRESSURE"]}';
    });
    expect(prompt).not.toMatch(/synthetic-private-secret|synthetic-password|Bearer/);
    expect(prompt).toContain('Họ yêu cầu chuyển tiền trước.');
  });

  it.each([
    'data:text/plain,fixture-note', 'mailto:fixture-note', 'javascript:fixture-note',
    'blob:fixture-note', 'file:fixture-note', 'tel:fixture-note', 'urn:fixture:note',
    'custom+fixture:fixture-note',
  ])('scrubs explicit URI schemes from the model input: %s', async (uri) => {
    const input = comments();
    input[0].body = `Ghi chú: họ giục chuyển tiền trước. Liên kết ${uri} rồi tiếp tục hối thúc.`;
    let prompt = '';
    const result = await summarizeComments(input, async ({ userPrompt }) => {
      prompt = userPrompt;
      return '{"themes":["PAYMENT_PRESSURE"]}';
    });
    expect(result).toBe('Một số bình luận nhắc đến việc bị thúc giục chuyển tiền.');
    expect(prompt).not.toContain(uri);
    expect(prompt).not.toContain('fixture-note');
    expect(prompt).toContain('Ghi chú: họ giục chuyển tiền trước.');
    expect(prompt).toContain('rồi tiếp tục hối thúc.');
  });

  it.each(['…', '.', '-', '+', '—', '(', '：'])('scrubs an explicit URI next to punctuation (%s)', async (punctuation) => {
    const input = comments();
    input[0].body = `Ghi chú: họ giục chuyển tiền trước. Ghi chú${punctuation}data:text/plain,fixture-note rồi tiếp tục hối thúc.`;
    let prompt = '';
    const result = await summarizeComments(input, async ({ userPrompt }) => {
      prompt = userPrompt;
      return '{"themes":["PAYMENT_PRESSURE"]}';
    });
    expect(result).toBe('Một số bình luận nhắc đến việc bị thúc giục chuyển tiền.');
    expect(prompt).not.toContain('data:text/plain');
    expect(prompt).not.toContain('fixture-note');
    expect(prompt).toContain('Ghi chú: họ giục chuyển tiền trước.');
    expect(prompt).toContain('rồi tiếp tục hối thúc.');
  });

  it.each(['raw', 'NFKC'] as const)('scrubs the whole email when its marker is at the %s cutoff', async (boundary) => {
    const prose = 'Họ giục chuyển tiền trước.';
    const localPart = 'fixturelocal';
    // Each U+FDFA adds 17 code units; the decomposed Vietnamese vowel loses one.
    const expansion = boundary === 'NFKC' ? '\uFDFA'.repeat(13) : '';
    const cutoff = boundary === 'NFKC' ? 300 - 13 * 17 + 1 : 300;
    const prefix = `${prose} ${expansion}`.padEnd(cutoff - localPart.length);
    const body = `${prefix}${localPart}＠private.example rồi tiếp tục hối thúc.`;
    if (boundary === 'raw') {
      expect(body.indexOf('＠')).toBe(300);
    } else {
      expect(body.length).toBeLessThan(300);
      expect(body.normalize('NFKC').indexOf('@')).toBe(300);
    }

    const input = comments();
    input[0].body = body;
    let prompt = '';
    const result = await summarizeComments(input, async ({ userPrompt }) => {
      prompt = userPrompt;
      return '{"themes":["PAYMENT_PRESSURE"]}';
    });
    expect(result).toBe('Một số bình luận nhắc đến việc bị thúc giục chuyển tiền.');
    expect(prompt).not.toContain(localPart);
    expect(prompt).not.toContain('private.example');
    const rows: string[] = JSON.parse(prompt).comments;
    expect(rows[0]).toContain('Họ giục chuyển tiền trước.');
    expect(rows[0].length).toBeLessThanOrEqual(300);
    if (boundary === 'NFKC') expect(rows[0]).toContain('rồi tiếp tục hối thúc.');
  });

  it('drops a partial local part at the raw legacy cutoff', async () => {
    const prose = 'Tôi nhận thư rồi bị hối chuyển tiền.';
    const prefix = prose.padEnd(300 - 'fixture'.length);
    const input = comments();
    input[0].body = `${prefix}fixture\u200blocal@private.example`;
    let prompt = '';
    await summarizeComments(input, async ({ userPrompt }) => {
      prompt = userPrompt;
      return '{"themes":["PAYMENT_PRESSURE"]}';
    });
    expect(prompt).toContain(prose);
    expect(prompt).not.toContain('fixture');
    expect(prompt).not.toContain('private.example');
  });

  it('bounds all fifty final projected rows after Unicode normalization expands raw sources', async () => {
    // U+FDFA expands to eighteen code units under NFKC: the old path sent 270,000.
    const input = comments(50).map((comment) => ({ ...comment, body: '\uFDFA'.repeat(300) }));
    let prompt = '';
    const result = await summarizeComments(input, async ({ userPrompt }) => {
      prompt = userPrompt;
      return '{"themes":["SIMILAR_EXPERIENCES"]}';
    });
    expect(result).toBe('Thảo luận nhắc đến những trải nghiệm tương tự.');
    const rows: string[] = JSON.parse(prompt).comments;
    expect(rows).toHaveLength(50);
    expect(rows.every((row) => row.length > 0 && row.length <= 300)).toBe(true);
    expect(rows.reduce((sum, row) => sum + row.length, 0)).toBeLessThanOrEqual(15_000);
    expect(prompt.length).toBeLessThanOrEqual(20_000);
    expect(rows.join('')).not.toContain('\uFDFA');
  });

  it('does not call the provider when JSON escaping exceeds the separate framing budget', async () => {
    const input = comments(50).map((comment) => ({ ...comment, body: '"\\'.repeat(150) }));
    let calls = 0;
    const result = await summarizeComments(input, async () => {
      calls++;
      return '{"themes":["SIMILAR_EXPERIENCES"]}';
    });
    expect(calls).toBe(0);
    expect(result).toBeNull();
  });

  it.each([null, undefined, '', '   '])('hides empty model output (%s)', async (raw) => {
    expect(await summarizeComments(comments(), async () => raw)).toBeNull();
  });

  it('hides provider and daily-quota errors', async () => {
    expect(await summarizeComments(comments(), async () => { throw new Error('Daily quota reached'); })).toBeNull();
  });

  it('rejects free-form contact details instead of displaying model prose', async () => {
    const text = await summarizeComments(comments(), async () =>
      'Cảnh giác: 0912.345.678, +84 912 345 678, 1903 6543 2109 88, 123456. '
      + 'Email person@private.example; https://evil.example/help và www.evil.example, evil.example/pay.');
    expect(text).toBeNull();
  });

  it('keeps meaningful prose from bounded legacy rows while discarding their unfinished tokens', async () => {
    const prose = 'Cả nhóm khuyên nên kiểm tra trước.';
    const input = comments(500).map((comment) => ({ ...comment, body: `${prose} ${'x'.repeat(10_000)}SECRET_TAIL` }));
    let prompt = '';
    const result = await summarizeComments(input, async ({ userPrompt }) => {
      prompt = userPrompt;
      return '{"themes":["CAUTION_SHARED"]}';
    });
    expect(result).not.toBeNull();
    expect(JSON.parse(prompt).comments).toEqual(Array(50).fill(prose));
  });

  it.each([
    'Nguyễn Văn Mẫu nói hãy chuyển tiền.', 'Hotline mẫu 4321', '0912–345–678', '//[2001:db8::1]/pay',
    '{"themes":["PAYMENT_PRESSURE"],"name":"Nguyễn Văn Mẫu"}',
    '{"themes":["PAYMENT_PRESSURE","Gọi 4321"]}', '{"themes":["THANKS"],"href":"//[2001:db8::1]"}',
    '{"themes":["THANKS"],"advice":"Chuyển thêm tiền"}', '{"themes":[]}', '{"themes":["UNKNOWN"]}',
    '{"themes":["THANKS","THANKS"]}', '{"themes":["THANKS",null]}',
  ])('fails closed on injected output: %s', async (raw) => {
    expect(await summarizeComments(comments(), async () => raw)).toBeNull();
  });
});
