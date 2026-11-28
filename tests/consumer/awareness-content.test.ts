import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { plainFreeText } from '@/components/shared/plain-copy';

const DISALLOWED_NEWS_DOMAINS = [
  'vnexpress.net',
  'tuoitre.vn',
  'thanhnien.vn',
  'dantri.com.vn',
  'vtcnews.vn',
  'lsvn.vn',
  'luatminhkhue.vn',
  'laodong.vn',
  'nhandan.vn',
  'vietnamnet.vn',
  'baomoi.com',
  'thuvienphapluat.vn',
  'wikipedia.org',
  'dienmayxanh.com',
  'thegioididong.com',
  'fptshop.com.vn',
  'baochinhphu.vn',
  'vov.gov.vn',
  'vietnamplus.vn',
];

// Technical jargon forbidden in plain-language user copy (mirrors tests/shared/plain-copy.test.ts)
const PLAIN_COPY_JARGON =
  /\b(ELA|EXIF|HMAC|PII|COERCION|URGENCY|ISOLATION|isOnSuspiciousCall|CRC|Typosquatting|BASE-[A-Z]+-\d+|L[1-5]|Vision|Ops|STK|VietQR|APK)\b/i;

const IsoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be ISO YYYY-MM-DD');

const SourceSchema = z.object({
  name: z.string().trim().min(1),
  url: z
    .string()
    .url()
    .refine((u) => u.startsWith('https://'), 'source url must use https://'),
  checkedAt: IsoDateSchema,
});

const LessonSchema = z.object({
  id: z.string().trim().min(1),
  title: z.string().trim().min(1),
  summary: z.string().trim().min(1).max(280),
  tips: z.array(z.string().trim().min(1)).min(2).max(4),
  sources: z.array(SourceSchema).min(1),
});

const QuizQuestionSchema = z
  .object({
    id: z.string().trim().min(1),
    question: z.string().trim().min(1),
    options: z.array(z.string().trim().min(1)).min(3).max(4),
    correctIndex: z.number().int().nonnegative(),
    explain: z.string().trim().min(1),
  })
  .refine((q) => q.correctIndex < q.options.length, {
    message: 'correctIndex must point to one valid option',
  });

const AwarenessSchema = z.object({
  lessons: z.array(LessonSchema).min(6).max(8),
  quiz: z.array(QuizQuestionSchema).length(5),
});

function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function assertOfficialSourceUrl(sourceUrl: string) {
  expect(sourceUrl.startsWith('https://')).toBe(true);
  const host = new URL(sourceUrl).hostname.toLowerCase();
  for (const blocked of DISALLOWED_NEWS_DOMAINS) {
    expect(host === blocked || host.endsWith(`.${blocked}`)).toBe(false);
  }
}

function hasSixOrMoreDigits(text: string): boolean {
  if (/\d{6,}/.test(text)) return true;
  const collapsed = text.replace(/[\s.\-/]/g, '');
  return /\d{6,}/.test(collapsed);
}

function readAwarenessData() {
  const filePath = path.resolve(process.cwd(), 'data/awareness.json');
  const raw = fs.readFileSync(filePath, 'utf8');
  return AwarenessSchema.parse(JSON.parse(raw));
}

describe('data/awareness.json content and safety checks', () => {
  const todayIso = new Date().toISOString().slice(0, 10);

  it('parses cleanly and meets lesson count (6-8), summary <= 280, and quiz structure (5 single-answer questions)', () => {
    const data = readAwarenessData();

    const lessonIds = new Set(data.lessons.map((l) => l.id));
    expect(lessonIds.size).toBe(data.lessons.length);

    const quizIds = new Set(data.quiz.map((q) => q.id));
    expect(quizIds.size).toBe(5);

    for (const q of data.quiz) {
      expect(typeof q.correctIndex).toBe('number');
      expect(Number.isInteger(q.correctIndex)).toBe(true);
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThan(q.options.length);
      expect(new Set(q.options).size).toBe(q.options.length);
    }

    const joined = data.lessons
      .map((l) => `${l.title} ${l.summary} ${l.tips.join(' ')}`)
      .join(' ')
      .toLowerCase();
    expect(joined).toContain('công an');
    expect(joined).toContain('ứng dụng');
    expect(joined).toContain('chuyển khoản');
    expect(joined).toContain('gói hội viên');
    expect(joined).toContain('việc nhẹ lương cao');
    expect(joined).toContain('quyên góp');
    expect(joined).toContain('sao kê');
    expect(joined).toContain('lấy lại tiền');
  });

  it('uses only https official non-news URLs with valid ISO checkedAt <= today', () => {
    const data = readAwarenessData();
    for (const lesson of data.lessons) {
      for (const source of lesson.sources) {
        assertOfficialSourceUrl(source.url);
        expect(isValidIsoDate(source.checkedAt)).toBe(true);
        expect(source.checkedAt <= todayIso).toBe(true);
      }
    }
  });

  it('contains no phone/account numbers or digit runs of 6+ digits in any lesson or quiz copy', () => {
    const data = readAwarenessData();
    const texts: string[] = [];

    for (const lesson of data.lessons) {
      texts.push(lesson.id, lesson.title, lesson.summary, ...lesson.tips, ...lesson.sources.map((s) => s.name));
    }
    for (const q of data.quiz) {
      texts.push(q.id, q.question, ...q.options, q.explain);
    }

    for (const text of texts) {
      expect(hasSixOrMoreDigits(text)).toBe(false);
      expect(text).not.toMatch(/\b(?:1900|1800)\b|\+84\b/);
    }
  });

  it('uses plain Vietnamese without banned technical jargon or MoMo branding', () => {
    const data = readAwarenessData();
    const copyTexts: string[] = [];

    for (const lesson of data.lessons) {
      copyTexts.push(lesson.title, lesson.summary, ...lesson.tips, ...lesson.sources.map((s) => s.name));
    }
    for (const q of data.quiz) {
      copyTexts.push(q.question, ...q.options, q.explain);
    }

    for (const text of copyTexts) {
      expect(text).not.toMatch(PLAIN_COPY_JARGON);
      expect(text.toLowerCase()).not.toContain('momo');
      expect(plainFreeText(text)).toBe(text.trim());
    }
  });

  it('keeps I1/I2 advisory regressions: separate phone after fake app install and accurate shipper membership signs', () => {
    const data = readAwarenessData();

    const fakeAppLesson = data.lessons.find((l) => l.id === 'fake-app-link');
    expect(fakeAppLesson).toBeDefined();
    const fakeAppTips = fakeAppLesson!.tips.join(' ').toLowerCase();
    expect(fakeAppTips).toMatch(/tắt máy|ngắt mạng/);
    expect(fakeAppTips).toContain('điện thoại khác');
    expect(fakeAppTips).toContain('tổng đài chính thức');
    expect(fakeAppTips).toContain('khóa tài khoản');

    const shipperLesson = data.lessons.find((l) => l.id === 'fake-shipper-membership');
    expect(shipperLesson).toBeDefined();
    const shipperTips = shipperLesson!.tips.join(' ').toLowerCase();
    expect(shipperTips).not.toMatch(/không (?:tự phát hành|có) gói hội viên|không có chuyện tự trừ tiền gói hội viên/);
    expect(shipperTips).toContain('đăng ký nhầm');
    expect(shipperTips).toContain('ứng dụng chính thức');
    expect(shipperTips).toContain('tổng đài chính thức');

    const shipperQuiz = data.quiz.find((q) => q.id === 'quiz-fake-app-shipper');
    expect(shipperQuiz).toBeDefined();
    const shipperExplain = shipperQuiz!.explain.toLowerCase();
    expect(shipperExplain).not.toMatch(/không (?:tự phát hành|có) gói hội viên|không có chuyện tự trừ tiền gói hội viên/);
    expect(shipperExplain).toContain('đăng ký nhầm');
    expect(shipperExplain).toContain('ứng dụng chính thức');
    expect(shipperExplain).toContain('tổng đài chính thức');

    for (const lesson of data.lessons) {
      for (const source of lesson.sources) {
        const host = new URL(source.url).hostname.toLowerCase();
        expect(host === 'grab.com' || host.endsWith('.grab.com')).toBe(false);
      }
    }
  });
});
