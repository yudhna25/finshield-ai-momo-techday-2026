import { describe, it, expect } from 'vitest';
import { getCoolingOffQuestions, isRedFlagAnswer, isVerificationQuestion } from '@/components/shield/cooling-off';
import { DEMO_PRESETS, getMockVerdict } from '@/shared/mocks';

describe('Cooling-off question polarity ("đã … chưa?" vs "có ai … không?")', () => {
  it('treats "Chưa" as the red flag for verification questions and "Có" for pressure questions', () => {
    const verify = 'Bạn đã tự mở ứng dụng ngân hàng hoặc ứng dụng chính thức để kiểm tra lại chưa?';
    const pressure = 'Có ai đang gọi điện giục bạn làm ngay hoặc dọa mất tiền, phạt nguội không?';
    expect(isVerificationQuestion(verify)).toBe(true);
    expect(isVerificationQuestion(pressure)).toBe(false);
    expect(isRedFlagAnswer(verify, 'no')).toBe(true); // chưa kiểm tra -> đáng lo
    expect(isRedFlagAnswer(verify, 'yes')).toBe(false); // đã kiểm tra -> tốt
    expect(isRedFlagAnswer(pressure, 'yes')).toBe(true); // có người giục -> đáng lo
    expect(isRedFlagAnswer(pressure, 'no')).toBe(false);
  });

  it('every question pair shipped today has exactly one question of each kind', () => {
    const pairs = [
      getCoolingOffQuestions({}),
      ...DEMO_PRESETS.map((p) => getMockVerdict(p.request)).filter((v) => v.coolingOffQuestions).map((v) => getCoolingOffQuestions(v)),
      ['Bạn đã tự xác minh người nhận chưa?', 'Có ai đang thúc giục bạn chuyển tiền không?'], // src/lib/ai/fallback.ts
    ];
    for (const pair of pairs) {
      expect(pair.filter(isVerificationQuestion)).toHaveLength(1);
    }
  });
});
