import { describe, it, expect } from 'vitest';
import {
  COOLING_OFF_SECONDS,
  DEFAULT_COOLING_OFF_QUESTIONS,
  getCoolingOffQuestions,
  secondsLeft,
  shouldOfferCoolingOff,
} from '@/components/shield/cooling-off';
import { DEMO_PRESETS, getMockVerdict } from '@/shared/mocks';

describe('Cognitive cooling-off (15s brake)', () => {
  it('is offered on non-receipt risky verdicts (>= CAUTION), never for SAFE or RECEIPT_CHECK', () => {
    expect(shouldOfferCoolingOff({ recommendedAction: 'PROCEED', riskLevel: 'SAFE' })).toBe(false);
    expect(shouldOfferCoolingOff({ recommendedAction: 'PROCEED' })).toBe(false);
    expect(shouldOfferCoolingOff({ recommendedAction: 'COOLING_OFF_15S', riskLevel: 'CAUTION' })).toBe(true);
    expect(shouldOfferCoolingOff({ recommendedAction: 'REQUIRE_GUARDIAN_COSIGN', riskLevel: 'HIGH' })).toBe(true);
    expect(shouldOfferCoolingOff({ recommendedAction: 'BLOCK_RECOMMENDED', riskLevel: 'CRITICAL' })).toBe(true);
    // RECEIPT_CHECK / FAKE_RECEIPT hides pre-transfer questions
    expect(
      shouldOfferCoolingOff(
        { recommendedAction: 'COOLING_OFF_15S', riskLevel: 'CRITICAL', typology: 'FAKE_RECEIPT' },
        'RECEIPT_CHECK',
      ),
    ).toBe(false);
    expect(
      shouldOfferCoolingOff({ recommendedAction: 'BLOCK_RECOMMENDED', riskLevel: 'HIGH' }, 'RECEIPT_CHECK'),
    ).toBe(false);

    const offered = DEMO_PRESETS.map((p) => [
      p.id,
      shouldOfferCoolingOff(getMockVerdict(p.request), p.request.channel),
    ]);
    expect(Object.fromEntries(offered)).toEqual({
      'shipper-4m-vneid': true,
      'quishing-qr': true,
      'fake-bill-8m5': false,
      'clean-lunch-250k': false,
    });
  });

  it('uses the questions from the verdict, falling back to the default pair', () => {
    expect(getCoolingOffQuestions({ coolingOffQuestions: ['Câu A?', 'Câu B?'] })).toEqual(['Câu A?', 'Câu B?']);
    expect(getCoolingOffQuestions({})).toEqual(DEFAULT_COOLING_OFF_QUESTIONS);
    expect(getCoolingOffQuestions({ coolingOffQuestions: ['  ', 'Câu B?'] })).toEqual([
      DEFAULT_COOLING_OFF_QUESTIONS[0],
      'Câu B?',
    ]);
  });

  it('counts down 15 seconds by wall clock, even if the tab was in the background', () => {
    const start = 1_000_000;
    expect(secondsLeft(start, start)).toBe(COOLING_OFF_SECONDS);
    expect(secondsLeft(start, start + 400)).toBe(15);
    expect(secondsLeft(start, start + 1_000)).toBe(14);
    expect(secondsLeft(start, start + 14_100)).toBe(1);
    expect(secondsLeft(start, start + 15_000)).toBe(0);
    expect(secondsLeft(start, start + 60_000)).toBe(0);
  });
});
