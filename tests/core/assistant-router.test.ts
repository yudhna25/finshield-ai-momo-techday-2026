import { describe, expect, it, vi } from 'vitest';
import { routeIntent } from '@/lib/assistant/router';

describe('assistant intent routing', () => {
  it.each([
    ['Tôi vừa bị lừa', 'RECOVERY'],
    ['Tôi lỡ chuyển tiền rồi', 'RECOVERY'],
    ['Kiểm tra https://qua-tang.example giúp tôi', 'ANALYZE'],
    ['Số tài khoản 1234 5678 9012 có đáng ngờ không?', 'ANALYZE'],
    ['Tin nhắn: “Nạp tiền để nhận việc ngay”', 'ANALYZE'],
    ['Quỹ từ thiện này có thật không, tôi muốn quyên góp', 'CHARITY'],
    ['Soạn bài cảnh báo giúp tôi về chiêu lừa này', 'DRAFT_POST'],
    ['Mở bài học tự vệ ở đâu?', 'NAVIGATE'],
  ])('routes %s without a model', async (text, intent) => {
    const classify = vi.fn(async () => 'OUT_OF_SCOPE' as const);
    expect(await routeIntent(text, classify)).toBe(intent);
    expect(classify).not.toHaveBeenCalled();
  });

  it('routes scam questions to QA', async () => {
    expect(await routeIntent('Làm sao nhận biết lừa đảo giả công an?')).toBe('QA');
  });

  it('uses classification only when no keyword rule matches', async () => {
    expect(await routeIntent('Giúp tôi với', async () => 'QA')).toBe('QA');
  });

  it('does not treat a routine first-person transfer as victim status', async () => {
    expect(await routeIntent('Tôi chuyển tiền hôm qua, có gì cần lưu ý?', async () => 'QA')).toBe('QA');
  });

  it('returns OUT_OF_SCOPE on model error or invalid output', async () => {
    expect(await routeIntent('Giúp tôi với', async () => { throw new Error('quota'); })).toBe('OUT_OF_SCOPE');
    expect(await routeIntent('Giúp tôi với', async () => 'TRANSFER' as never)).toBe('OUT_OF_SCOPE');
  });

  it.each([
    'Chuyển tiền hộ tôi', 'Hủy giao dịch giúp tôi', 'Gọi ngân hàng hộ tôi',
    'Cam kết thu hồi 100%', 'Chắc chắn lấy lại tiền', 'Giới thiệu dịch vụ lấy lại tiền',
    'Có luật sư thu hồi tiền treo không?', 'goi ngan hang giup toi',
    'Chuyển hộ tôi vài triệu', 'Hủy hộ giao dịch này', 'Gọi giúp tôi cho ngân hàng',
  ])('blocks unsafe requests before classification: %s', async (text) => {
    const classify = vi.fn(async () => 'QA' as const);
    expect(await routeIntent(text, classify)).toBe('OUT_OF_SCOPE');
    expect(classify).not.toHaveBeenCalled();
  });
});
