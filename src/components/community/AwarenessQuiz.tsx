'use client';

import React, { useState } from 'react';
import { Check, X } from 'lucide-react';
import type { AwarenessQuizQuestion } from '@/lib/awareness';

export interface AwarenessQuizProps {
  questions: AwarenessQuizQuestion[];
}

/**
 * Quiz tự kiểm tra "Thử sức: 5 câu hỏi" trong tab Tự vệ.
 * Mỗi câu chọn một đáp án; sau khi chọn khoá câu đó và hiện Đúng/Chưa đúng kèm giải thích.
 * Chạy hoàn toàn trên máy, không gọi AI, không lưu kết quả đi đâu.
 */
export function AwarenessQuiz({ questions }: AwarenessQuizProps) {
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const answeredCount = Object.keys(answers).length;
  const correctCount = questions.filter((q) => answers[q.id] === q.correctIndex).length;

  const choose = (questionId: string, optionIndex: number) => {
    setAnswers((prev) => (questionId in prev ? prev : { ...prev, [questionId]: optionIndex }));
  };

  return (
    <div>
      <ol className="space-y-5">
        {questions.map((question, questionIndex) => {
          const chosen = answers[question.id];
          const isAnswered = chosen !== undefined;
          const isCorrect = isAnswered && chosen === question.correctIndex;
          return (
            <li
              key={question.id}
              className="rounded-[var(--fs-radius-card-sm)] border border-[var(--fs-border-subtle)] bg-[var(--fs-surface)] p-4"
            >
              <p className="text-base font-semibold leading-snug text-[var(--fs-ink-strong)]">
                <span className="fs-num mr-2 text-[var(--fs-ink-muted)]">{questionIndex + 1}.</span>
                {question.question}
              </p>

              <div className="mt-3 grid gap-2" role="group" aria-label={`Đáp án câu ${questionIndex + 1}`}>
                {question.options.map((option, optionIndex) => {
                  const isChosen = chosen === optionIndex;
                  const isRightOption = optionIndex === question.correctIndex;
                  return (
                    <button
                      key={optionIndex}
                      type="button"
                      disabled={isAnswered}
                      aria-pressed={isChosen}
                      onClick={() => choose(question.id, optionIndex)}
                      className={`pressable zen-focus flex min-h-[48px] items-start gap-3 rounded-[var(--fs-radius-control)] border bg-[var(--fs-surface-subtle)] p-3 text-left text-base leading-snug text-[var(--fs-ink-strong)] transition-colors ${
                        isAnswered && (isChosen || isRightOption)
                          ? 'border-[var(--fs-border-strong)]'
                          : 'border-[var(--fs-border-subtle)] hover:border-[var(--fs-border-strong)] disabled:opacity-70'
                      }`}
                    >
                      {isAnswered && isRightOption && (
                        <Check className="mt-0.5 h-5 w-5 shrink-0 text-[var(--fs-safe-ink)]" aria-hidden="true" />
                      )}
                      {isAnswered && isChosen && !isCorrect && (
                        <X className="mt-0.5 h-5 w-5 shrink-0 text-[var(--fs-danger-ink)]" aria-hidden="true" />
                      )}
                      <span>{option}</span>
                    </button>
                  );
                })}
              </div>

              {isAnswered && (
                <div
                  className="mt-3 rounded-[var(--fs-radius-control)] bg-[var(--fs-surface-subtle)] p-3 text-base leading-relaxed text-[var(--fs-ink-base)]"
                  role="status"
                >
                  <strong className={`font-bold ${isCorrect ? 'text-[var(--fs-safe-ink)]' : 'text-[var(--fs-warn-ink)]'}`}>
                    {isCorrect ? 'Đúng. ' : 'Chưa đúng. '}
                  </strong>
                  {question.explain}
                </div>
              )}
            </li>
          );
        })}
      </ol>

      <p className="mt-4 text-base text-[var(--fs-ink-muted)]" role="status">
        Đã trả lời <span className="fs-num font-semibold text-[var(--fs-ink-strong)]">{answeredCount}/{questions.length}</span>
        {' '}câu · Đúng <span className="fs-num font-semibold text-[var(--fs-ink-strong)]">{correctCount}</span>
      </p>
    </div>
  );
}
