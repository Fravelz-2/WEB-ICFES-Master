import 'server-only';

import { unstable_cache } from 'next/cache';
import type { ExamQuestionDifficulty } from '@/features/exam/data/phaseSkipDifficulty';
import {
  getStaticQuestionsByRouteArea,
  getStaticQuestionsForFullExam,
} from '@/features/exam/data/examStaticPool.server';
import { FULL_EXAM_ROUTE_AREAS } from '@/features/exam/data/examAreas';
import { FULL_EXAM_MAX_QUESTIONS, capFullExamQuestionCount } from '@/features/exam/constants/fullExamLimits';
import { zeroCoverageForAreas } from '@/features/exam/utils/areaCoverage';
import { toPublicExamQuestion, type ExamQuestion, type ExamQuestionPublic } from '@/features/exam/types/question';
import { HOME_AREA_IDS } from '@/shared/constants/areaInfo';
import ExamQuestionsSupabaseService from '@/services/supabase/ExamQuestionsSupabaseService';
import { getExamQuestionsByIdsForGrading } from '@/services/supabase/ExamQuestionsServerService';
import { GradingSourceUnavailableError } from '@/features/exam/services/gradingErrors';

const CACHE_REVALIDATE_SECONDS = 20 * 60;

function toPublicList(questions: ExamQuestion[]): ExamQuestionPublic[] {
  return questions.map(toPublicExamQuestion);
}

async function loadFromDbByRouteArea(
  routeArea: string,
  limit?: number,
  difficulty?: ExamQuestionDifficulty | null
): Promise<ExamQuestionPublic[]> {
  const fromDb = await ExamQuestionsSupabaseService.getByRouteArea(routeArea, limit, difficulty);
  return fromDb.length > 0 ? toPublicList(fromDb) : [];
}

function fullExamTotal(coverage: Record<string, number>): number {
  return FULL_EXAM_ROUTE_AREAS.reduce((sum, area) => sum + (coverage[area] ?? 0), 0);
}

async function loadFromDbForFullExam(coverage: Record<string, number>): Promise<ExamQuestionPublic[]> {
  const total = fullExamTotal(coverage);
  if (total === 0) return [];
  if (total <= FULL_EXAM_MAX_QUESTIONS) {
    return toPublicList(
      await ExamQuestionsSupabaseService.getByRouteAreas(FULL_EXAM_ROUTE_AREAS, FULL_EXAM_MAX_QUESTIONS)
    );
  }

  // Un LIMIT global por orden alfabético dejaría materias fuera. Repartir el cupo antes de leer los textos.
  const limits = FULL_EXAM_ROUTE_AREAS.map(() => 0);
  let remaining = FULL_EXAM_MAX_QUESTIONS;
  for (let round = 0; remaining > 0; round++) {
    for (const [index, area] of FULL_EXAM_ROUTE_AREAS.entries()) {
      if (round >= (coverage[area] ?? 0)) continue;
      limits[index]++;
      if (--remaining === 0) break;
    }
  }
  const groups = await Promise.all(
    FULL_EXAM_ROUTE_AREAS.map((area, i) =>
      limits[i] > 0 ? ExamQuestionsSupabaseService.getByRouteArea(area, limits[i]) : []
    )
  );
  return toPublicList(groups.flat());
}

const getCachedDbQuestionsByRouteArea = (
  routeArea: string,
  limit?: number,
  difficulty?: ExamQuestionDifficulty | null
) =>
  unstable_cache(
    () => loadFromDbByRouteArea(routeArea, limit, difficulty),
    ['exam-questions-area', routeArea, String(limit ?? 'all'), difficulty ?? 'all'],
    { revalidate: CACHE_REVALIDATE_SECONDS }
  );

const getCachedDbQuestionsForFullExam = unstable_cache(loadFromDbForFullExam, ['exam-questions-full-exam-v2'], {
  revalidate: CACHE_REVALIDATE_SECONDS,
});

export async function fetchPublicQuestionsByRouteArea(
  routeArea: string,
  limit?: number,
  difficulty?: ExamQuestionDifficulty | null
): Promise<ExamQuestionPublic[]> {
  const fallback = getStaticQuestionsByRouteArea(routeArea);
  const filteredFallback =
    difficulty != null ? fallback.filter((question) => question.difficulty === difficulty) : fallback;
  const cappedFallback = limit != null && limit > 0 ? filteredFallback.slice(0, limit) : filteredFallback;

  try {
    const fromDb = await getCachedDbQuestionsByRouteArea(routeArea, limit, difficulty)();
    if (fromDb.length > 0) return fromDb;
  } catch (error) {
    console.warn('[examQuestionsServer] Supabase fallback for area', routeArea, error);
  }

  return toPublicList(cappedFallback);
}

export async function fetchFullExamQuestionCount(): Promise<number> {
  const published = fullExamTotal(await fetchPublishedCoverageByArea());
  return capFullExamQuestionCount(published || getStaticQuestionsForFullExam().length);
}

function interleaveAreas(questions: ExamQuestionPublic[]): ExamQuestionPublic[] {
  const groups = FULL_EXAM_ROUTE_AREAS.map((area) => questions.filter((q) => q.area === area));
  const selected: ExamQuestionPublic[] = [];
  for (let round = 0; groups.some((group) => group.length > round); round++) {
    for (const group of groups) {
      if (group[round]) selected.push(group[round]);
      if (selected.length === FULL_EXAM_MAX_QUESTIONS) return selected;
    }
  }
  return selected;
}

export async function fetchPublicQuestionsForFullExam(): Promise<ExamQuestionPublic[]> {
  try {
    const coverage = await getCachedPublishedCoverageByArea();
    const fromDb = await getCachedDbQuestionsForFullExam(coverage);
    if (fromDb.length > 0) return interleaveAreas(fromDb);
  } catch (error) {
    console.warn('[examQuestionsServer] Supabase fallback for full exam', error);
  }

  return interleaveAreas(toPublicList(getStaticQuestionsForFullExam()));
}

export async function loadQuestionsByIdsForGrading(ids: string[]): Promise<ExamQuestion[]> {
  const uniqueIds = [...new Set(ids)];
  const staticPool = getStaticQuestionsForFullExam();
  const staticMatches = staticPool.filter((q) => uniqueIds.includes(q.id));

  try {
    const fromDb = await getExamQuestionsByIdsForGrading(uniqueIds);
    const merged = new Map<string, ExamQuestion>();
    for (const question of [...staticMatches, ...fromDb]) {
      merged.set(question.id, question);
    }
    // IDs missing here were read successfully but are no longer published.
    return uniqueIds.map((id) => merged.get(id)).filter((q): q is ExamQuestion => Boolean(q));
  } catch (error) {
    if (staticMatches.length === uniqueIds.length) return staticMatches;
    throw new GradingSourceUnavailableError(error);
  }
}

async function loadPublishedCoverageByArea(): Promise<Record<string, number>> {
  return ExamQuestionsSupabaseService.countPublishedByRouteAreas([...HOME_AREA_IDS]);
}

const getCachedPublishedCoverageByArea = unstable_cache(loadPublishedCoverageByArea, ['exam-questions-coverage'], {
  revalidate: CACHE_REVALIDATE_SECONDS,
});

/** Conteos live del banco publicado por área (sin fallback estático de marketing). */
export async function fetchPublishedCoverageByArea(): Promise<Record<string, number>> {
  try {
    return await getCachedPublishedCoverageByArea();
  } catch (error) {
    console.warn('[examQuestionsServer] Supabase coverage count failed', error);
    return zeroCoverageForAreas(HOME_AREA_IDS);
  }
}
