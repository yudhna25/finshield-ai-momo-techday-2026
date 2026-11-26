import type { Metadata } from 'next';
import { GuardianResponsePage } from '@/components/shield/GuardianResponsePage';

export const metadata: Metadata = {
  title: 'Người thân nhờ bạn kiểm tra giao dịch — FinShield AI',
  // Link chứa mã bí mật: không cho máy tìm kiếm lập chỉ mục, không gửi kèm khi bấm sang trang khác.
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

export default async function GuardianPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <GuardianResponsePage token={token} />;
}
