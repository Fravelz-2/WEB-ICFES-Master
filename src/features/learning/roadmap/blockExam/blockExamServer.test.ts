import { describe, expect, it } from 'vitest';
import type { NormalizedQuizQuestion } from '@/features/learning/roadmap/lessonQuiz/quizTypes';
import {
  pickBlockExamQuestionCount,
  pickBlockExamQuestions,
} from '@/features/learning/roadmap/blockExam/blockExamServer';

function q(id: string): NormalizedQuizQuestion {
  return {
    id,
    question: `Pregunta ${id}`,
    options: [
      { id: 'a', text: 'A' },
      { id: 'b', text: 'B' },
    ],
    correctAnswer: 'a',
    explanation: '',
    difficulty: 'facil',
  };
}

describe('pickBlockExamQuestions', () => {
  it('elige entre 5 y 8 preguntas según el tamaño del bloque', () => {
    expect(pickBlockExamQuestionCount(3)).toBe(5);
    expect(pickBlockExamQuestionCount(10)).toBe(8);
    expect(pickBlockExamQuestionCount(6)).toBe(6);
  });

  it('da vueltas por las lecciones hasta agotar las preguntas, sin repetir', () => {
    const map = new Map<string, NormalizedQuizQuestion[]>([
      ['l1', [q('q1'), q('q1b')]],
      ['l2', [q('q2')]],
      ['l3', [q('q3')]],
    ]);

    const picked = pickBlockExamQuestions(map, ['l1', 'l2', 'l3']);
    const lessonSources = picked.map((question) => question.id.split('__')[0]);

    expect(new Set(lessonSources.slice(0, 3)).size).toBe(3);
    expect(picked.map((question) => question.id).sort()).toEqual(['l1__q1', 'l1__q1b', 'l2__q2', 'l3__q3']);
  });

  it('se detiene en el objetivo aunque haya pocas lecciones', () => {
    const pool = Array.from({ length: 8 }, (_, i) => q(`q${i}`));
    const picked = pickBlockExamQuestions(
      new Map([
        ['l1', pool],
        ['l2', pool],
        ['l3', pool],
      ]),
      ['l1', 'l2', 'l3']
    );
    expect(picked).toHaveLength(5);
    expect(new Set(picked.map((question) => question.id)).size).toBe(5);
  });
});
