import { describe, expect, it } from 'vitest';
import { parseCourseProgress, readCourseAttempt } from './courseProgress';
import type { CourseSubject } from './types';

const lesson: CourseSubject['lesson'] = {
  id: 'proporciones-01',
  title: 'Proporciones',
  objective: 'Comparar dos razones',
  minutes: 5,
  blocks: [],
  questions: [
    { id: 'q1', prompt: 'Enunciado 1', stimulus: [], options: [{ id: 'a', blocks: [] }] },
    { id: 'q2', prompt: 'Enunciado 2', stimulus: [], options: [{ id: 'b', blocks: [] }] },
  ],
};

describe('course progress', () => {
  it('starts at the first question when saved data is unreadable', () => {
    expect(readCourseAttempt(parseCourseProgress('{"broken":'), lesson)).toEqual({
      questionId: 'q1',
      answers: {},
      submitted: false,
      completed: false,
    });
  });

  it('drops deleted questions and stale choices before deciding whether an attempt is submitted', () => {
    expect(
      readCourseAttempt(
        {
          [lesson.id]: {
            questionId: 'old',
            submitted: true,
            answers: { q1: 'a', q2: 'obsolete', old: 'a' },
          },
        },
        lesson
      )
    ).toEqual({ questionId: 'q1', answers: { q1: 'a' }, submitted: false, completed: false });
  });

  it('restores the last question and valid choices for the current lesson', () => {
    expect(
      readCourseAttempt(
        {
          [lesson.id]: { questionId: 'q2', answers: { q1: 'a' }, completed: true },
          'otras-01': { questionId: 'untouched' },
        },
        lesson
      )
    ).toEqual({ questionId: 'q2', answers: { q1: 'a' }, submitted: false, completed: true });
  });
});
