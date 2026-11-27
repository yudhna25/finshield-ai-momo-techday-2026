import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Trạng thái hệ thống — FinShield AI',
  description: 'Tình trạng hoạt động của lá chắn người dùng, trang người thân, không gian Ops và Public API v1.',
};

export default function StatusLayout({ children }: { children: React.ReactNode }) {
  return children;
}
