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
    ['căn hộ B-1208, tòa B2, block C, tầng 12, phòng 1203',
      /B-1208|tòa B2|block C|tầng 12|phòng 1203/i],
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
    'Họ nói tên nó là nguyễn minh ví đã nhận tiền.',
  ])('redacts a lowercase name with a cue before publishing the comment: %s', async (text) => {
    const classify = vi.fn(async (_text: string) => ({ flags: [] }));
    const result = await moderateComment(`${text} Tôi giữ lại bằng chứng.`, { hmacSecret, classify });

    expect(result).toMatchObject({ status: 'VISIBLE', aiFlags: [] });
    expect(result.body).not.toContain('nguyễn minh ví');
    expect(result.body).toContain('Tôi giữ lại bằng chứng.');
    expect(classify.mock.calls[0]?.[0]).not.toContain('nguyễn minh ví');
  });

  it('masks only the name span after a naming cue, not the whole clause', async () => {
    const result = await moderateComment('Họ nói tên nó là nguyễn minh ví đã nhận tiền.', deps);
    expect(result).toMatchObject({ status: 'VISIBLE' });
    expect(result.body).not.toContain('nguyễn minh ví');
    expect(result.body).toContain('đã nhận tiền.');
  });

  it('masks a capitalized name after a pronoun without eating the clause', async () => {
    const result = await moderateComment('Cuộc gọi tự xưng ông Beckham Smith đòi chuyển tiền.', deps);
    expect(result).toMatchObject({ status: 'VISIBLE' });
    expect(result.body).not.toContain('Beckham Smith');
    expect(result.body).toContain('đòi chuyển tiền.');
  });

  it('leaves a lowercase name after a bare pronoun for the AI layer', async () => {
    const body = 'Họ bảo chị nguyễn minh ví đã nhận tiền.';
    expect(await moderateComment(body, deps)).toMatchObject({ body, status: 'VISIBLE' });
  });

  it.each([
    'Em mới nhận được tin nhắn giả danh ngân hàng yêu cầu cập nhật thông tin.',
    'Kẻ gian xin anh chị cung cấp mã OTP để hủy giao dịch.',
    'Ông bà mình nhận cuộc gọi tự xưng công an yêu cầu chuyển tiền.',
    'Đối tượng gọi cho bà con trong xóm đòi tiền phạt.',
    'Cảm ơn anh chia sẻ, mình suýt mất tiền.',
    'Mẹ em mất 10 triệu vì tin cuộc gọi đó.',
    'Anh vào trang tongdai-huygoi.example để nhận quà.',
    'Tôi nhận tin nhắn của Vietcombank giả mạo.',
    'Tôi thấy trên mạng xã hội rồi bị lừa chuyển 5 triệu.',
    'Họ giả danh công an, viện kiểm sát, tòa án để đe dọa.',
    'Mọi người đề phòng nhé, kẻ lạ đang gọi.',
    'Tôi đã block số đó và báo ngân hàng.',
    'Tôi gặp nhân viên phòng giao dịch ngân hàng.',
    'Họ giả làm văn phòng luật sư đòi phí.',
  ])('keeps ordinary warning prose intact: %s', async (body) => {
    const classify = vi.fn(async (_text: string) => ({ flags: [] }));
    const result = await moderateComment(body, { hmacSecret, classify });
    expect(result).toMatchObject({ body, status: 'VISIBLE' });
    expect(classify.mock.calls[0]?.[0]).toContain(body);
  });

  it.each([
    ['số 12'],
    ['ngõ 34'],
    ['hẻm 5/2'],
    ['phòng 1203'],
    ['tầng 5'],
    ['tòa B2'],
    ['căn hộ A-1203'],
    ['chung cư Mẫu'],
    ['phường Mẫu'],
    ['quận 7'],
  ])('masks the exact coded address span only: %s', async (address) => {
    const result = await moderatePost({ ...post, body: `Họ hẹn tôi đến ${address} để nhận quà. Họ đòi chuyển tiền trước.` }, deps);
    expect(result).toMatchObject({ status: 'UNVERIFIED', aiFlags: [] });
    expect(result.body).toBe('Họ hẹn tôi đến *** để nhận quà. Họ đòi chuyển tiền trước.');
  });

  it.each([
    ['chung cư Sunrise City'],
    ['phường Bến Nghé'],
    ['chung cư Mẫu'],
    ['quận Bình Thạnh'],
    ['tòa Landmark 81'],
    ['chung cư Vinhomes Central Park'],
  ])('masks the whole proper name after a place word: %s', async (address) => {
    const result = await moderatePost({ ...post, body: `Họ hẹn tôi đến ${address} để nhận quà. Họ đòi chuyển tiền trước.` }, deps);
    expect(result).toMatchObject({ status: 'UNVERIFIED', aiFlags: [] });
    expect(result.body).toBe('Họ hẹn tôi đến *** để nhận quà. Họ đòi chuyển tiền trước.');
  });

  it('still masks a standalone one-letter building code', async () => {
    const result = await moderatePost({ ...post, body: 'Họ hẹn tôi đến tòa B, block C để nhận quà. Họ đòi chuyển tiền trước.' }, deps);
    expect(result).toMatchObject({ status: 'UNVERIFIED', aiFlags: [] });
    expect(result.body).toBe('Họ hẹn tôi đến ***, *** để nhận quà. Họ đòi chuyển tiền trước.');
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
