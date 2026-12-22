/** Máximo de preguntas del simulacro integral (todas las áreas). */
export const FULL_EXAM_MAX_QUESTIONS = 278;
export const PRACTICE_MAX_QUESTIONS = 200;
export const EXAM_MAX_DURATION_SEC = 4 * 60 * 60;

export function examDurationSeconds(questionCount: number, minutesPerQuestion = 2): number {
  return Math.min(questionCount * minutesPerQuestion * 60, EXAM_MAX_DURATION_SEC);
}

export function capFullExamQuestionCount(poolSize: number): number {
  if (!Number.isFinite(poolSize) || poolSize <= 0) return 0;
  return Math.min(poolSize, FULL_EXAM_MAX_QUESTIONS);
}
