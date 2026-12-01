import { describe, it, expect } from 'vitest';
import { STORY_CHAPTERS } from '@/components/consumer/story-chapters';
import { STORY_PLAIN, plainChapter } from '@/components/consumer/story-plain';

// Thuật ngữ không được xuất hiện trong chữ hiển thị của /story (người đọc là sinh viên, người lớn tuổi).
const JARGON =
  /\b(ELA|EXIF|HMAC|PII|SHA-256|VietQR|EMVCo|CRC|APK|holdout|prompt injection|Agents?|Agentic|DRAFT_BY_AI|Realtime|FPR|Recall|CRITICAL|HIGH|p95|ms|API|SIMO|Fraud Ops|X-Ray|Kill-Chain|ADR-\d+|mule|Vision|L[1-5])\b/i;

describe('/story lời thường (story-plain.ts)', () => {
  it('covers every chapter with the same number of metrics and a cited source', () => {
    expect(Object.keys(STORY_PLAIN)).toEqual(STORY_CHAPTERS.map((ch) => ch.id));
    for (const ch of STORY_CHAPTERS) {
      const plain = plainChapter(ch);
      expect(plain.metrics).toHaveLength(ch.metrics.length);
      expect(plain.points).toHaveLength(ch.points.length);
      for (const m of plain.metrics) expect(m.source.trim().length).toBeGreaterThan(2);
    }
  });

  it('uses no technical jargon and no MoMo branding in visible copy', () => {
    for (const ch of STORY_CHAPTERS) {
      const p = plainChapter(ch);
      const text = [p.toc, p.title, p.summary, ...p.points, ...p.metrics.flatMap((m) => [m.value, m.label, m.source])].join(' ');
      expect(text).not.toMatch(JARGON);
      expect(text.toLowerCase()).not.toContain('momo');
    }
  });

  it('keeps the published evaluation numbers unchanged', () => {
    const last = plainChapter(STORY_CHAPTERS[4]).metrics.map((m) => m.value).join(' ');
    for (const n of ['6/6', '0/17', '19/20', '~14']) expect(last).toContain(n);
  });
});
