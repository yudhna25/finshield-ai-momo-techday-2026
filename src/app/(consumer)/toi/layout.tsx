import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Tôi | FinShield AI',
  description: 'Nhóm người dùng, lịch sử kiểm tra trên máy này và chế độ Dễ đọc.',
};

export default function ToiLayout({ children }: { children: React.ReactNode }) {
  return children;
}
