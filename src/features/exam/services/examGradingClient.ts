import { supabase } from '@/config/supabase';
import type { GradedExamAnswer } from '@/features/exam/services/examGradingServer';
import type { ActivityAttemptType } from '@/services/exam/activityXpServer';

export type ExamGradeOptions = {
  awardActivity?: {
    attemptType: ActivityAttemptType;
    attemptId: number;
    /** Server-signed timer from POST /api/exam/timer — required for league XP. */
    timerToken?: string;
  };
};

export type ExamGradeResponse = {
  results: GradedExamAnswer[];
  activityXp?: { awarded: boolean; xp: number; points: number };
};

/** Keeps the HTTP status so callers can tell a stale attempt (409) from a transient failure. */
export class ExamGradingError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
    this.name = 'ExamGradingError';
  }
}

/** Account the answers belong to, and a check that its attempt and session are still current. */
export type ExamGradeOwner = { uid: string | null; isCurrent: () => boolean };

/** The answers were not sent: the session changed, closed or does not belong to the attempt's owner. */
export class ExamGradingCancelledError extends Error {
  constructor() {
    super('La sesión cambió antes de enviar el examen. No se enviaron tus respuestas.');
    this.name = 'ExamGradingCancelledError';
  }
}

async function getAuthHeaders(owner?: ExamGradeOwner): Promise<HeadersInit> {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  const session = (await supabase?.auth.getSession())?.data?.session;

  // Checked after the session read, right before the POST: another account's token, a closed
  // session or a superseded attempt never carries these answers.
  if (owner && ((session?.user?.id ?? null) !== owner.uid || !owner.isCurrent())) {
    throw new ExamGradingCancelledError();
  }

  if (session?.access_token) {
    headers.Authorization = `Bearer ${session.access_token}`;
  }

  return headers;
}

export async function fetchGradedExamResults(
  answers: Record<string, string>,
  options?: ExamGradeOptions,
  owner?: ExamGradeOwner
): Promise<ExamGradeResponse> {
  const headers = await getAuthHeaders(owner);
  // Last synchronous check before the request leaves.
  if (owner && !owner.isCurrent()) throw new ExamGradingCancelledError();
  const response = await fetch('/api/exam/grade/', {
    method: 'POST',
    headers,
    body: JSON.stringify({ answers, awardActivity: options?.awardActivity }),
  });

  const data = (await response.json()) as ExamGradeResponse & { error?: string };

  if (!response.ok) {
    throw new ExamGradingError(data.error ?? 'No se pudo calificar el examen', response.status);
  }

  return {
    results: data.results ?? [],
    activityXp: data.activityXp,
  };
}

export function gradedToExamQuestion(graded: GradedExamAnswer) {
  return {
    id: graded.questionId,
    text: graded.text,
    options: graded.options,
    correctAnswer: graded.correctAnswer,
    explanation: graded.explanation,
  };
}
