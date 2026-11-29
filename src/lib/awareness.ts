import { z } from 'zod';
import awarenessRaw from '../../data/awareness.json';

const IsoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be ISO YYYY-MM-DD');

const SourceSchema = z.object({
  name: z.string().min(1),
  url: z.string().url().refine((u) => u.startsWith('https://'), 'source url must use https://'),
  checkedAt: IsoDateSchema,
});

const LessonSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  summary: z.string().min(1),
  tips: z.array(z.string().min(1)).min(2).max(4),
  sources: z.array(SourceSchema).min(1),
});

const QuizQuestionSchema = z
  .object({
    id: z.string().min(1),
    question: z.string().min(1),
    options: z.array(z.string().min(1)).min(3).max(4),
    correctIndex: z.number().int().nonnegative(),
    explain: z.string().min(1),
  })
  .refine((q) => q.correctIndex < q.options.length, {
    message: 'correctIndex must point to one valid option',
  });

const AwarenessSchema = z.object({
  lessons: z.array(LessonSchema).min(6).max(8),
  quiz: z.array(QuizQuestionSchema).length(5),
});

export type AwarenessLesson = z.infer<typeof LessonSchema>;
export type AwarenessQuizQuestion = z.infer<typeof QuizQuestionSchema>;

const awareness = AwarenessSchema.parse(awarenessRaw);

/** Sourced short lessons shown in the "Nhận biết" area of /tu-ve. */
export function getAwarenessLessons(): AwarenessLesson[] {
  return awareness.lessons.map((lesson) => ({
    ...lesson,
    tips: [...lesson.tips],
    sources: lesson.sources.map((source) => ({ ...source })),
  }));
}

/** The fixed 5-question self-check quiz for /tu-ve. */
export function getAwarenessQuiz(): AwarenessQuizQuestion[] {
  return awareness.quiz.map((question) => ({ ...question, options: [...question.options] }));
}
