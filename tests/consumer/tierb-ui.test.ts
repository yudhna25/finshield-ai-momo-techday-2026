import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { DEMO_PRESETS } from '@/shared/mocks';
import { sniffImageMime } from '@/components/consumer/ImageCompressor';
import { CONSUMER_DEMO_PRESETS, MARKETPLACE_SCAM_PRESET } from '@/components/consumer/extra-presets';
import { resolveShieldPulse } from '@/components/consumer/shield-pulse';
import { STORY_CHAPTERS, STORY_TOTAL_READ_SECONDS } from '@/components/consumer/story-chapters';
import {
  SAFETY_LOCK_DISCLOSURE_VI,
  SAFETY_LOCK_DURATION_MS,
  SAFETY_LOCK_STORAGE_KEY,
  clearStoredSafetyLock,
  createSafetyLockState,
  formatSafetyLockCountdown,
  getSafetyLockRemainingMs,
  isSafetyLockActive,
  readStoredSafetyLock,
  shouldOfferSafetyLock,
  writeStoredSafetyLock,
} from '@/components/shield/safety-lock';
import {
  SIMO_FIELD_MAPPINGS,
  SIMO_PROPOSED_DISCLAIMER_VI,
  buildSimoProposedEnvelopeExample,
} from '@/components/developers/simo-mapping';
import { MARKETPLACE_SAMPLE_FILE } from './generate-samples';

function makeMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (key: string) => map.get(key) ?? null,
    key: (index: number) => Array.from(map.keys())[index] ?? null,
    removeItem: (key: string) => {
      map.delete(key);
    },
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
  };
}

describe('B1: /story 5-chapter scrollytelling (IntersectionObserver + CSS, zero extra libs)', () => {
  it('defines 5 chapters sized for a 60–90s read with cited sources and zero MoMo brand misuse', () => {
    expect(STORY_CHAPTERS).toHaveLength(5);
    expect(STORY_TOTAL_READ_SECONDS).toBeGreaterThanOrEqual(60);
    expect(STORY_TOTAL_READ_SECONDS).toBeLessThanOrEqual(90);

    for (const ch of STORY_CHAPTERS) {
      expect(ch.metrics.length).toBeGreaterThanOrEqual(3);
      for (const m of ch.metrics) {
        expect(m.source.trim().length).toBeGreaterThan(2);
      }
      const combined = `${ch.title} ${ch.summary} ${ch.points.join(' ')}`.toLowerCase();
      expect(combined).not.toContain('momo');
    }
  });

  it('uses IntersectionObserver, respects prefers-reduced-motion, links to /trust, and is linked from /', () => {
    const storySrc = readFileSync(join(process.cwd(), 'src/components/consumer/StoryExperience.tsx'), 'utf8');
    const storyCss = readFileSync(join(process.cwd(), 'src/components/consumer/StoryExperience.module.css'), 'utf8');
    const consumerSrc = readFileSync(join(process.cwd(), 'src/app/(consumer)/kiem-tra/page.tsx'), 'utf8');
    const storyPageSrc = readFileSync(join(process.cwd(), 'src/app/(consumer)/story/page.tsx'), 'utf8');

    expect(storySrc).toContain('IntersectionObserver');
    expect(storySrc).toContain('prefers-reduced-motion: reduce');
    expect(storySrc).toContain('href="/trust"');
    expect(storyCss).toContain('prefers-reduced-motion: reduce');
    expect(consumerSrc).toContain('href="/story"');
    expect(storyPageSrc).toContain('StoryExperience');
  });
});

describe('B2 UI: Synthetic marketplace scam listing sample & component-layer 5th preset', () => {
  it('generates a valid PNG sample-marketplace-listing.png without touching frozen DEMO_PRESETS', async () => {
    expect(DEMO_PRESETS).toHaveLength(4);
    expect(CONSUMER_DEMO_PRESETS).toHaveLength(5);
    expect(CONSUMER_DEMO_PRESETS[4].id).toBe(MARKETPLACE_SCAM_PRESET.id);

    const filePath = join(process.cwd(), 'public/samples', MARKETPLACE_SAMPLE_FILE);
    expect(existsSync(filePath)).toBe(true);
    expect(statSync(filePath).size).toBeGreaterThan(5_000);

    const bytes = new Uint8Array(readFileSync(filePath));
    expect(sniffImageMime(bytes)).toBe('image/png');
    const meta = await sharp(filePath).metadata();
    expect(meta.width).toBe(720);
    expect(meta.height).toBe(1280);
  });

  it('wires the 5th preset cleanly in QuickSampleStrip', () => {
    const stripSrc = readFileSync(join(process.cwd(), 'src/components/consumer/QuickSampleStrip.tsx'), 'utf8');
    expect(stripSrc).toContain('CONSUMER_DEMO_PRESETS');
    expect(stripSrc).toContain('marketplace-cheap-deposit');
    expect(MARKETPLACE_SCAM_PRESET.sampleImagePath).toBe(`/samples/${MARKETPLACE_SAMPLE_FILE}`);
  });
});

describe('B4: Hero Shield Pulse cadence & reduced-motion guard', () => {
  it('accelerates pulse tempo strictly from SAFE/idle to CAUTION to HIGH to CRITICAL', () => {
    const idle = resolveShieldPulse({ isRunning: false, riskLevel: null });
    const safe = resolveShieldPulse({ isRunning: false, riskLevel: 'SAFE' });
    const scanning = resolveShieldPulse({ isRunning: true, riskLevel: null });
    const caution = resolveShieldPulse({ isRunning: false, riskLevel: 'CAUTION' });
    const high = resolveShieldPulse({ isRunning: false, riskLevel: 'HIGH' });
    const critical = resolveShieldPulse({ isRunning: false, riskLevel: 'CRITICAL' });
    const callPreview = resolveShieldPulse({ isRunning: false, riskLevel: null, isOnSuspiciousCall: true });

    expect(idle.durationSec).toBeGreaterThanOrEqual(3);
    expect(safe.durationSec).toBe(idle.durationSec);
    expect(scanning.durationSec).toBeLessThan(safe.durationSec);
    expect(caution.durationSec).toBeLessThan(safe.durationSec);
    expect(high.durationSec).toBeLessThan(caution.durationSec);
    expect(critical.durationSec).toBeLessThan(high.durationSec);
    expect(critical.ringCount).toBe(3);
    expect(callPreview.durationSec).toBeLessThan(idle.durationSec);
  });

  it('disables pulse animations under prefers-reduced-motion and renders on /', () => {
    const css = readFileSync(join(process.cwd(), 'src/components/consumer/ShieldPulse.module.css'), 'utf8');
    const consumerSrc = readFileSync(join(process.cwd(), 'src/app/(consumer)/kiem-tra/page.tsx'), 'utf8');
    expect(css).toContain('prefers-reduced-motion: reduce');
    expect(css).toContain('animation: none !important');
    expect(consumerSrc).toContain('ShieldPulseHero');
  });
});

describe('B5: Simulated 30-minute Safety Lock (CRITICAL + active call)', () => {
  it('offers the 30-minute lock ONLY when verdict is CRITICAL and user is on a suspicious call', () => {
    expect(shouldOfferSafetyLock({ riskLevel: 'CRITICAL' }, true)).toBe(true);
    expect(shouldOfferSafetyLock({ riskLevel: 'CRITICAL' }, false)).toBe(false);
    expect(shouldOfferSafetyLock({ riskLevel: 'HIGH' }, true)).toBe(false);
    expect(shouldOfferSafetyLock({ riskLevel: 'CAUTION' }, true)).toBe(false);
    expect(shouldOfferSafetyLock({ riskLevel: 'SAFE' }, true)).toBe(false);
    expect(shouldOfferSafetyLock(null, true)).toBe(false);
  });

  it('persists countdown state in storage, formats MM:SS, and cleans up once expired', () => {
    const storage = makeMemoryStorage();
    const t0 = 1_700_000_000_000;
    const state = createSafetyLockState('vrd-crit-1', t0);
    expect(state.expiresAt - state.activatedAt).toBe(SAFETY_LOCK_DURATION_MS);
    expect(SAFETY_LOCK_DURATION_MS).toBe(30 * 60 * 1000);

    writeStoredSafetyLock(state, storage);
    expect(storage.getItem(SAFETY_LOCK_STORAGE_KEY)).toBeTruthy();

    const loaded = readStoredSafetyLock(storage, t0 + 61_000);
    expect(loaded).toEqual(state);
    expect(isSafetyLockActive(loaded, t0 + 61_000)).toBe(true);
    expect(formatSafetyLockCountdown(getSafetyLockRemainingMs(loaded, t0 + 61_000))).toBe('28:59');
    expect(formatSafetyLockCountdown(SAFETY_LOCK_DURATION_MS)).toBe('30:00');
    expect(formatSafetyLockCountdown(0)).toBe('00:00');

    // Once expired, read cleans storage and returns null
    expect(readStoredSafetyLock(storage, t0 + SAFETY_LOCK_DURATION_MS + 1000)).toBeNull();
    expect(storage.getItem(SAFETY_LOCK_STORAGE_KEY)).toBeNull();

    writeStoredSafetyLock(state, storage);
    clearStoredSafetyLock(storage);
    expect(storage.getItem(SAFETY_LOCK_STORAGE_KEY)).toBeNull();
  });

  it('displays the required simulation disclosure and wires into Consumer page', () => {
    expect(SAFETY_LOCK_DISCLOSURE_VI).toBe('Mô phỏng — trong ứng dụng thật sẽ khoá ở tầng ví');
    const cardSrc = readFileSync(join(process.cwd(), 'src/components/shield/SafetyLockCard.tsx'), 'utf8');
    const consumerSrc = readFileSync(join(process.cwd(), 'src/app/(consumer)/kiem-tra/page.tsx'), 'utf8');
    expect(cardSrc).toContain('Khoá chuyển tiền 30 phút');
    expect(cardSrc).toContain('SAFETY_LOCK_DISCLOSURE_VI');
    expect(consumerSrc).toContain('SafetyLockCard');
    expect(consumerSrc).toContain('ActiveSafetyLockBanner');
  });
});

describe('SIMO-ready section on /developers', () => {
  it('exposes proposed interbank signal format without claiming live integration', () => {
    const sample = buildSimoProposedEnvelopeExample();
    expect(sample.proposedFormat).toBe(true);
    expect(sample.liveInterbankIntegration).toBe(false);
    expect(sample.assessment.riskLevel).toBe('CRITICAL');
    expect(sample.assessment.typology).toBeTruthy();
    expect(sample.assessment.matchedPolicyIds.length).toBeGreaterThan(0);
    expect(sample.pseudonymizedEntities.hashAlgorithm).toBe('HMAC-SHA256');
    expect(sample.pseudonymizedEntities.maskedAccount).toMatch(/^••••\d{4}$/);
    expect(SIMO_FIELD_MAPPINGS).toHaveLength(4);
    expect(SIMO_PROPOSED_DISCLAIMER_VI.toLowerCase()).toContain('định dạng đề xuất');
    expect(SIMO_PROPOSED_DISCLAIMER_VI.toLowerCase()).toContain('không tuyên bố đã tích hợp');

    const devPageSrc = readFileSync(join(process.cwd(), 'src/app/(developers)/developers/page.tsx'), 'utf8');
    const simoCardSrc = readFileSync(join(process.cwd(), 'src/components/developers/SimoInterbankCard.tsx'), 'utf8');
    expect(devPageSrc).toContain('SimoInterbankCard');
    expect(simoCardSrc).toContain('SIMO_PROPOSED_DISCLAIMER_VI');
    expect(simoCardSrc.toLowerCase()).not.toContain('momo');
  });
});
