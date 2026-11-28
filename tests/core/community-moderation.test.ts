import { describe, expect, it, vi } from 'vitest';
import { hashDeviceId } from '@/lib/community/device';
import { moderateComment, moderatePost } from '@/lib/community/moderation';
import { redactPii } from '@/lib/detectors/pii-redactor';

const hmacSecret = 'synthetic-moderation-test-key';
const post = { title: 'Tin nhắn lạ', body: 'Mình nhận tin nhắn đòi chuyển tiền gấp.' };
const deps = { hmacSecret, classify: async () => ({ flags: [] }) };

describe('community device identity', () => {
  it('uses the same device-scoped HMAC as the existing redactor', () => {
    const id = '9edae247-19a7-42f2-bfe5-862d6459c981';
    const hash = hashDeviceId(id, hmacSecret);
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
    expect(hash).toBe(redactPii({ clientSessionId: id }, hmacSecret).deviceHash);
    expect(hashDeviceId(id, 'different-secret')).not.toBe(hash);
  });

  it.each(['a'.repeat(15), 'a'.repeat(65), 'device_id_with_underscores', ' leading-space-1234', 'trailing-newline-1234\n'])(
    'rejects malformed device id %j',
    (id) => expect(() => hashDeviceId(id, hmacSecret)).toThrow(),
  );
});

describe('community moderation', () => {
  it('masks phone and account numbers in any spacing', async () => {
    const numbers = ['0912.345.678', '+84 912 345 678', '1903 6543 2109 88', '0912\t  345–678'];
    const account = numbers[2];
    const classify = vi.fn(async (_text: string) => ({ flags: [] }));
    const result = await moderatePost({
      title: `Số ${numbers[0]}`,
      body: numbers.join(', '),
      account,
    }, { hmacSecret, classify });
    for (const number of numbers) {
      expect(result.title).not.toContain(number);
      expect(result.body).not.toContain(number);
      expect(classify.mock.calls[0]?.[0]).not.toContain(number);
    }
    expect(result.body).toContain('***0988');
    expect(result.maskedAccount).toMatch(/^\*\*\*\d{4}$/);
    expect(result.clusterKey).toBe(redactPii({ recipientAccount: '19036543210988' }, hmacSecret).recipientAccountHash);
  });

  it('falls back to PENDING_REVIEW when the model throws', async () => {
    const result = await moderatePost({ ...post, body: `${post.body} Gọi 0912.345.678.` }, {
      hmacSecret,
      classify: async () => { throw new Error('Synthetic timeout'); },
    });
    expect(result).toMatchObject({ status: 'PENDING_REVIEW', aiFlags: ['AI_UNAVAILABLE'] });
    expect(result.body).not.toContain('0912.345.678');
  });

  it('falls back to PENDING_REVIEW when no classifier is available', async () => {
    expect(await moderatePost(post, { hmacSecret })).toMatchObject({
      status: 'PENDING_REVIEW', aiFlags: ['AI_UNAVAILABLE'],
    });
  });

  it('publishes clean posts as UNVERIFIED', async () => {
    expect(await moderatePost(post, deps)).toMatchObject({ ...post, status: 'UNVERIFIED', aiFlags: [] });
  });

  it('holds accusations without evidence', async () => {
    expect(await moderatePost(post, { hmacSecret, classify: async () => ({ flags: ['ACCUSATION_NO_EVIDENCE'] }) }))
      .toMatchObject({ status: 'PENDING_REVIEW', aiFlags: ['ACCUSATION_NO_EVIDENCE'] });
  });

  it('keeps the domain as evidence', async () => {
    const result = await moderatePost({ ...post, url: 'https://tongdai-huygoi.example/x' }, deps);
    expect(result.domainNormalized).toBe('tongdai-huygoi.example');
    expect(result.clusterKey).toBe('tongdai-huygoi.example');
  });

  it('keeps a separately checked domain as the cluster key when REAL_NAME hides the narrative', async () => {
    const classify = async () => ({ flags: ['REAL_NAME'] });
    const result = await moderatePost({
      ...post,
      body: 'Họ tự ký alex mẫu ở cuối tin.',
      url: 'https://tongdai-huygoi.example/x',
    }, { hmacSecret, classify });

    expect(result).toMatchObject({
      status: 'PENDING_REVIEW',
      aiFlags: ['REAL_NAME'],
      title: '[Đã ẩn thông tin cá nhân]',
      body: '[Đã ẩn thông tin cá nhân]',
      domainNormalized: 'tongdai-huygoi.example',
      clusterKey: 'tongdai-huygoi.example',
    });
  });

  it('strips URL credentials, paths and parameters and redacts labeled personal details', async () => {
    const result = await moderatePost({
      title: 'Xem https://demo:detai@tongdai-huygoi.example/ho-so?id=mail@example.test',
      body: 'Họ tên: Nguyễn Ví Dụ. Địa chỉ: Một Địa Chỉ Mẫu\nCần cảnh giác giao dịch.',
    }, deps);
    expect(result.title).toContain('tongdai-huygoi.example');
    for (const text of ['detai', 'ho-so', 'mail@example.test']) expect(result.title).not.toContain(text);
    for (const text of ['Nguyễn Ví Dụ', 'Một Địa Chỉ Mẫu']) expect(result.body).not.toContain(text);
    expect(result.body).toContain('Cần cảnh giác giao dịch.');
  });

  it('redacts a name and house address in a narrative before publishing the post', async () => {
    const name = 'Nguyễn Minh Ví';
    const address = '12 đường Hư Cấu, phường Mẫu, quận Thử';
    const classify = vi.fn(async (_text: string) => ({ flags: [] }));
    const result = await moderatePost({
      title: `Mình gặp ${name}`,
      body: `${name} hẹn mình ở ${address}. Họ đòi chuyển tiền trước.`,
    }, { hmacSecret, classify });

    expect(result.status).toBe('UNVERIFIED');
    expect(result.title).not.toContain(name);
    expect(result.body).not.toContain(name);
    expect(result.body).not.toContain(address);
    expect(result.body).not.toContain('quận Thử');
    expect(result.body).toContain('Họ đòi chuyển tiền trước.');
    expect(classify.mock.calls[0]?.[0]).not.toMatch(/Nguyễn Minh Ví|Hư Cấu|quận Thử/);
  });

  it('redacts a name and an address without a street label before publishing the comment', async () => {
    const result = await moderateComment(
      'Chị Lê Hư Cấu hẹn mình tại 8A Lối Mẫu. Tin nhắn đến lúc tối.',
      deps,
    );
    expect(result).toMatchObject({ status: 'VISIBLE' });
    expect(result.body).not.toMatch(/Lê Hư Cấu|8A Lối Mẫu/);
    expect(result.body).toContain('Tin nhắn đến lúc tối.');
  });

  it.each([
    ['căn 12, lô B, chung cư Mẫu', /căn 12|lô B|chung cư Mẫu/i],
    ['số nhà 12A, ngõ 4, ngách 6, hẻm 8, kiệt 10, đường Mẫu, phố Hư Cấu, phường Mẫu, xã Thử, quận Mẫu, huyện Hư Cấu',
      /12A|ngõ 4|ngách 6|hẻm 8|kiệt 10|đường Mẫu|phố Hư Cấu|phường Mẫu|xã Thử|quận Mẫu|huyện Hư Cấu/i],
    ['căn hộ B-1208, tòa hoa mẫu, block C, tầng 12, phòng hoa thử',
      /B-1208|hoa mẫu|block C|tầng 12|hoa thử/i],
    ['12 đường Hư Cấu, Khu Thử', /Hư Cấu|Khu Thử/i],
  ])('redacts each part of a residential address before publishing: %s', async (address, privateParts) => {
    const classify = vi.fn(async (_text: string) => ({ flags: [] }));
    const result = await moderatePost({ ...post, body: `Họ hẹn tôi đến ${address}. Họ đòi chuyển tiền trước.` }, {
      hmacSecret, classify,
    });

    expect(result).toMatchObject({ status: 'UNVERIFIED', aiFlags: [] });
    expect(result.body).not.toMatch(privateParts);
    expect(result.body).toContain('Họ đòi chuyển tiền trước.');
    expect(classify.mock.calls[0]?.[0]).not.toMatch(privateParts);
  });

  it.each([
    'Tôi nhận tin nhắn của nguyễn minh ví.',
    'Họ nói tên tôi là nguyễn minh ví.',
    'Họ nói tên là nguyễn minh ví.',
    'Họ bảo chị nguyễn minh ví đã nhận tiền.',
  ])('redacts a lowercase name with a cue before publishing the comment: %s', async (text) => {
    const classify = vi.fn(async (_text: string) => ({ flags: [] }));
    const result = await moderateComment(`${text} Tôi giữ lại bằng chứng.`, { hmacSecret, classify });

    expect(result).toMatchObject({ status: 'VISIBLE', aiFlags: [] });
    expect(result.body).not.toContain('nguyễn minh ví');
    expect(result.body).toContain('Tôi giữ lại bằng chứng.');
    expect(classify.mock.calls[0]?.[0]).not.toContain('nguyễn minh ví');
  });

  it('keeps common non-address and non-name phrases in public prose', async () => {
    const body = 'Chị ấy bảo đừng mở đường dẫn. Em không chuyển tiền và đọc cách phòng tránh lừa đảo.';
    expect(await moderateComment(body, deps)).toMatchObject({ body, status: 'VISIBLE' });
  });

  it('holds the post and removes both text fields when a flagged name has no location', async () => {
    const result = await moderatePost({
      title: 'Tôi nhận tin nhắn từ người xưng là alex mẫu',
      body: 'Họ tự ký alex mẫu ở cuối tin.',
    }, { hmacSecret, classify: async () => ({ flags: ['REAL_NAME'] }) });

    expect(result).toMatchObject({ status: 'PENDING_REVIEW', aiFlags: ['REAL_NAME'] });
    expect(result.title).not.toContain('alex mẫu');
    expect(result.body).not.toContain('alex mẫu');
  });

  it('holds the comment and removes text when a flagged name has no location', async () => {
    const result = await moderateComment('Mình thấy họ ký alex mẫu.', {
      hmacSecret, classify: async () => ({ flags: ['REAL_NAME'] }),
    });
    expect(result).toMatchObject({ status: 'PENDING_REVIEW', aiFlags: ['REAL_NAME'] });
    expect(result.body).not.toContain('alex mẫu');
  });

  it('uses the same masking and review gate for free-text comments', async () => {
    const body = 'Mình nhận tin từ 0912.345.678.';
    const classify = vi.fn(async (_text: string) => ({ flags: ['INSULT'] }));
    const pending = await moderateComment(body, { hmacSecret, classify });
    expect(pending).toMatchObject({ status: 'PENDING_REVIEW', aiFlags: ['INSULT'] });
    expect(pending.body).not.toContain('0912.345.678');
    expect(classify.mock.calls[0]?.[0]).toBe(pending.body);
    expect((await moderateComment(body, deps)).status).toBe('VISIBLE');
  });
});
