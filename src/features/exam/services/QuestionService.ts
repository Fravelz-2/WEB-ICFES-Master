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
const invalidationListeners = new Set<(key: string) => void>();
/** GET in flight per key and generation: concurrent readers of the same generation share it. */
const inflightGets = new Map<string, { generation: number; promise: Promise<ExamQuestionPublic[]> }>();
/** A GET overtaken by this many invalidations in a row gives up instead of looping. */
const MAX_STALE_REFETCHES = 3;

function generationKey(routeArea: string, limit: number, difficulty?: ExamQuestionDifficulty | null): string {
  return `${routeArea}:${limit}:${difficulty ?? 'all'}`;
}

/** Current generation of a key; a list fetched under an older one may hold retired questions. */
export function getQuestionsGeneration(
  routeArea: string,
  limit = PRACTICE_AREA_QUESTIONS_FETCH_LIMIT,
  difficulty?: ExamQuestionDifficulty | null
): number {
  return cacheGenerations.get(generationKey(routeArea, limit, difficulty)) ?? 0;
}

/** Notifies `listener` when the list of that key is invalidated, so a list already read can be dropped. */
export function subscribeQuestionsInvalidation(
  routeArea: string,
  limit: number = PRACTICE_AREA_QUESTIONS_FETCH_LIMIT,
  difficulty: ExamQuestionDifficulty | null | undefined,
  listener: () => void
): () => void {
  const key = generationKey(routeArea, limit, difficulty);
  const onInvalidate = (invalidated: string) => {
    if (invalidated === key) listener();
  };
  invalidationListeners.add(onInvalidate);
  return () => {
    invalidationListeners.delete(onInvalidate);
  };
}

/** Like fetchQuestionsByRouteArea, plus the generation the returned list belongs to. */
export async function fetchQuestionsByRouteAreaVersioned(
  routeArea: string,
  limit = PRACTICE_AREA_QUESTIONS_FETCH_LIMIT,
  difficulty?: ExamQuestionDifficulty | null
): Promise<{ questions: ExamQuestionPublic[]; generation: number }> {
  for (let attempt = 0; attempt <= MAX_STALE_REFETCHES; attempt++) {
    const generation = getQuestionsGeneration(routeArea, limit, difficulty);
    const cached = readExamQuestionsSessionCache(routeArea, limit, difficulty);
    if (cached) return { questions: cached, generation };

    const params = new URLSearchParams({ area: routeArea, limit: String(limit) });
    if (difficulty) params.set('difficulty', difficulty);
    const key = generationKey(routeArea, limit, difficulty);
    let inflight = inflightGets.get(key);
    if (!inflight || inflight.generation !== generation) {
      const promise = fetchPublicQuestions(params).finally(() => {
        if (inflightGets.get(key)?.promise === promise) inflightGets.delete(key);
      });
      inflight = { generation, promise };
      inflightGets.set(key, inflight);
    }
    const questions = await inflight.promise;
    // Invalidated while in flight: the list may hold a retired question, so neither cache nor return it.
    if (getQuestionsGeneration(routeArea, limit, difficulty) === generation) {
      writeExamQuestionsSessionCache(routeArea, limit, questions, difficulty);
      return { questions, generation };
    }
  }
  throw new Error('No se pudieron cargar las preguntas.');
}

export async function fetchQuestionsByRouteArea(
  routeArea: string,
  limit = PRACTICE_AREA_QUESTIONS_FETCH_LIMIT,
  difficulty?: ExamQuestionDifficulty | null
): Promise<ExamQuestionPublic[]> {
  return (await fetchQuestionsByRouteAreaVersioned(routeArea, limit, difficulty)).questions;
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
  for (const listener of [...invalidationListeners]) listener(key);
}

export async function fetchQuestionsForFullExam(): Promise<ExamQuestionPublic[]> {
  return fetchPublicQuestions(new URLSearchParams({ full: '1' }));
}
