import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'API đối tác | FinShield AI',
  description: 'Nhúng lá chắn chống lừa đảo vào ví và ngân hàng bằng một REST call: khoá sandbox, bàn thử trực tiếp, snippet tích hợp.',
};

export default function DevelopersLayout({ children }: { children: React.ReactNode }) {
  return children;
}
