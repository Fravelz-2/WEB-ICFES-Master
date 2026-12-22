import type { ExamQuestionDifficulty } from '@/features/exam/data/phaseSkipDifficulty';
import type { ExamQuestionPublic } from '@/features/exam/types/question';
import { PRACTICE_AREA_QUESTIONS_FETCH_LIMIT } from '@/features/exam/constants/practiceQuestionLimits';
import { getApiAuthHeaders } from '@/utils/apiClientAuth';
import {
  clearExamQuestionsSessionCache,
  readExamQuestionsSessionCache,
  writeExamQuestionsSessionCache,
} from '@/features/exam/services/examQuestionsSessionCache';

async function fetchPublicQuestions(params: URLSearchParams): Promise<ExamQuestionPublic[]> {
  const response = await fetch(`/api/exam/questions/?${params.toString()}`, {
    headers: await getApiAuthHeaders(),
    credentials: 'same-origin',
  });
  const data = (await response.json()) as { questions?: ExamQuestionPublic[]; error?: string };

  if (!response.ok) {
    throw new Error(data.error ?? 'No se pudieron cargar las preguntas.');
  }

  return data.questions ?? [];
}

/** Bumped on each invalidation so a GET that started before it cannot refill the key. */
const cacheGenerations = new Map<string, number>();

function generationKey(routeArea: string, limit: number, difficulty?: ExamQuestionDifficulty | null): string {
  return `${routeArea}:${limit}:${difficulty ?? 'all'}`;
}

export async function fetchQuestionsByRouteArea(
  routeArea: string,
  limit = PRACTICE_AREA_QUESTIONS_FETCH_LIMIT,
  difficulty?: ExamQuestionDifficulty | null
): Promise<ExamQuestionPublic[]> {
  const cached = readExamQuestionsSessionCache(routeArea, limit, difficulty);
  if (cached) return cached;

  const key = generationKey(routeArea, limit, difficulty);
  const generation = cacheGenerations.get(key) ?? 0;
  const params = new URLSearchParams({ area: routeArea, limit: String(limit) });
  if (difficulty) params.set('difficulty', difficulty);
  const questions = await fetchPublicQuestions(params);
  if ((cacheGenerations.get(key) ?? 0) === generation) {
    writeExamQuestionsSessionCache(routeArea, limit, questions, difficulty);
  }
  return questions;
}

/** Drops the cached list so the next fetch reflects questions retired since it was stored. */
export function invalidateQuestionsByRouteArea(
  routeArea: string,
  limit = PRACTICE_AREA_QUESTIONS_FETCH_LIMIT,
  difficulty?: ExamQuestionDifficulty | null
): void {
  const key = generationKey(routeArea, limit, difficulty);
  cacheGenerations.set(key, (cacheGenerations.get(key) ?? 0) + 1);
  clearExamQuestionsSessionCache(routeArea, limit, difficulty);
}

export async function fetchQuestionsForFullExam(): Promise<ExamQuestionPublic[]> {
  return fetchPublicQuestions(new URLSearchParams({ full: '1' }));
}
