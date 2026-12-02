import type { CourseSubject } from './types';

type Lesson = CourseSubject['lesson'];

export type CourseAttempt = {
  questionId: string;
  answers: Record<string, string>;
  submitted: boolean;
  completed: boolean;
};

const storageKey = 'icfes-course-preview-progress-v1';
const localChangeEvent = 'icfes-course-preview-progress';
const emptySnapshot = '{}';
let temporarySnapshot: string | undefined;

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

export function parseCourseProgress(snapshot: string) {
  try {
    return asRecord(JSON.parse(snapshot));
  } catch {
    return {};
  }
}

export function readCourseAttempt(progress: Record<string, unknown>, lesson: Lesson): CourseAttempt {
  const stored = asRecord(progress[lesson.id]);
  const selections = asRecord(stored.answers);
  const answers: Record<string, string> = {};

  for (const question of lesson.questions) {
    const selection = selections[question.id];
    if (typeof selection === 'string' && question.options.some((option) => option.id === selection)) {
      answers[question.id] = selection;
    }
  }

  const submitted = stored.submitted === true && lesson.questions.every(({ id }) => answers[id]);

  return {
    questionId: lesson.questions.find(({ id }) => id === stored.questionId)?.id ?? lesson.questions[0].id,
    answers,
    submitted,
    completed: stored.completed === true || submitted,
  };
}

export function courseProgressSnapshot() {
  if (temporarySnapshot !== undefined) return temporarySnapshot;

  try {
    return window.localStorage.getItem(storageKey) ?? emptySnapshot;
  } catch {
    return emptySnapshot;
  }
}

export function emptyCourseProgressSnapshot() {
  return emptySnapshot;
}

export function subscribeCourseProgress(onChange: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key === storageKey || event.key === null) onChange();
  }

  window.addEventListener('storage', onStorage);
  window.addEventListener(localChangeEvent, onChange);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(localChangeEvent, onChange);
  };
}

export function storeCourseAttempt(lesson: Lesson, update: (previous: CourseAttempt) => CourseAttempt) {
  const progress = parseCourseProgress(courseProgressSnapshot());
  const next = JSON.stringify({ ...progress, [lesson.id]: update(readCourseAttempt(progress, lesson)) });

  try {
    window.localStorage.setItem(storageKey, next);
    temporarySnapshot = undefined;
  } catch {
    temporarySnapshot = next;
  }

  window.dispatchEvent(new Event(localChangeEvent));
}
