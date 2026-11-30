import type { Metadata } from 'next';
import { OpsWorkspace } from '@/components/ops/OpsWorkspace';

export const metadata: Metadata = {
  title: 'Phòng điều tra Ops | FinShield AI',
  description: 'Không gian chuyên viên Fraud Ops: hàng đợi cảnh báo, điều tra 3-agent và duyệt luật phòng vệ có con người ký.',
};

export default function OpsLayout({ children }: { children: React.ReactNode }) {
  return <OpsWorkspace>{children}</OpsWorkspace>;
}
