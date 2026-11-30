import React from 'react';
import type { Metadata } from 'next';
import { StoryExperience } from '@/components/consumer/StoryExperience';

export const metadata: Metadata = {
  title: 'Câu chuyện | FinShield AI',
  description:
    'Câu chuyện 5 chương về FinShield AI: vì sao người bị lừa vẫn tự chuyển tiền, cách chỉ rõ lý do cảnh báo, người thân cùng xem, chuyên viên chặn kẻ gian và kết quả thử nghiệm.',
};

export default function StoryPage() {
  return <StoryExperience />;
}
