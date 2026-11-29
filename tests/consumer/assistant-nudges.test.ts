import { describe, expect, it } from 'vitest';
import { NUDGES, nudgeSchedule } from '@/components/assistant/nudges';

describe('assistant nudges', () => {
  it('waits 20 seconds, shows for 6 seconds and rotates up to three prompts', () => {
    for (let shownCount = 0; shownCount < 3; shownCount++) {
      const next = nudgeSchedule({ reducedMotion: false, dismissed: false, shownCount });
      expect(next).toEqual({ delayMs: 20_000, visibleMs: 6_000, index: shownCount });
      expect(NUDGES[next!.index]).toBeTruthy();
    }
    expect(nudgeSchedule({ reducedMotion: false, dismissed: false, shownCount: 3 })).toBeNull();
    expect(nudgeSchedule({ reducedMotion: false, dismissed: false, shownCount: 4 })).toBeNull();
  });

  it('never schedules again after dismissal', () => {
    expect(nudgeSchedule({ reducedMotion: false, dismissed: true, shownCount: 0 })).toBeNull();
  });

  it('disables automatic bubbles when reduced motion is requested', () => {
    expect(nudgeSchedule({ reducedMotion: true, dismissed: false, shownCount: 0 })).toBeNull();
  });
});
