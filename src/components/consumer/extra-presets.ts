import { DEMO_PRESETS } from '@/shared/mocks';
import type { DemoPreset } from '@/shared/types';

/**
 * B2 UI (ADR-008 Tier B): Preset thứ 5 khai báo ở tầng component consumer,
 * không sửa `src/shared/mocks.ts` (FROZEN).
 * Lấy cảm hứng từ Starling Scam Intelligence — ảnh chụp tin rao bán hàng giá rẻ bất thường.
 */
export const MARKETPLACE_SCAM_PRESET: DemoPreset = {
  id: 'marketplace-cheap-deposit',
  label: 'Tin rao bán điện thoại giá rẻ bất thường, ép cọc gấp',
  subtitle: 'Giảm 75%, không cho COD/kiểm hàng, ép nhắn Zalo riêng chuyển cọc trước',
  badge: 'Mua bán online',
  sampleImagePath: '/samples/sample-marketplace-listing.png',
  request: {
    channel: 'TRANSFER',
    presetId: 'marketplace-cheap-deposit',
    amountVnd: 2_000_000,
    recipientName: 'TRAN VAN BAN HANG DEMO',
    recipientAccount: '9704150000007742',
    bankCode: '970415',
    isOnSuspiciousCall: false,
    text: 'Tin rao thanh lý Smartphone Pro Max giá rẻ bất thường chỉ 4,9 triệu (giảm 75% so với thị trường). Người bán bảo chỉ còn 1 sản phẩm, không cho COD, không cho kiểm hàng, ép chuyển sang Zalo riêng và yêu cầu chuyển tiền đặt cọc trước 2.000.000đ ngay trong 15 phút để giữ hàng.',
  },
};

export const CONSUMER_DEMO_PRESETS: DemoPreset[] = [...DEMO_PRESETS, MARKETPLACE_SCAM_PRESET];
