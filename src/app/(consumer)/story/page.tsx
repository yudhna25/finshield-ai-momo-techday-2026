import React from 'react';
import type { Metadata } from 'next';
import { StoryExperience } from '@/components/consumer/StoryExperience';

export const metadata: Metadata = {
  title: 'Câu chuyện 60 giây — FinShield AI',
  description:
    'Hành trình 5 chương về FinShield AI: vấn đề thao túng tâm lý, bằng chứng X-Ray & Kill-Chain, mạng an toàn gia đình, vòng lặp Agentic Ops và Trust Center.',
};

export default function StoryPage() {
  return <StoryExperience />;
}
