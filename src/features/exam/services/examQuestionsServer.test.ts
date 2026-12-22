// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ExamQuestion } from '../types/question';

const db = vi.hoisted(() => ({
  countPublishedByRouteAreas: vi.fn(),
  getByRouteAreas: vi.fn(),
  getByRouteArea: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn }));
vi.mock('@/services/supabase/ExamQuestionsSupabaseService', () => ({ default: db }));
const grading = vi.hoisted(() => ({ getExamQuestionsByIdsForGrading: vi.fn() }));
vi.mock('@/services/supabase/ExamQuestionsServerService', () => grading);

import { getStaticQuestionsForFullExam } from '../data/examStaticPool.server';
import { GradingSourceUnavailableError } from './gradingErrors';
import {
  fetchFullExamQuestionCount,
  fetchPublicQuestionsForFullExam,
  loadQuestionsByIdsForGrading,
} from './examQuestionsServer';

const areas = ['lectura-critica', 'matematicas', 'ciencias-naturales', 'sociales-ciudadanas', 'ingles'];

function questions(area: string, count: number): ExamQuestion[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `${area}-${i}`,
    area,
    text: 'Pregunta',
    options: [],
    correctAnswer: 'a',
  }));
}

describe('full exam data', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    db.countPublishedByRouteAreas.mockResolvedValue(Object.fromEntries(areas.map((area) => [area, 10])));
  });

  it('counts all five areas without reading the question bank on the setup screen', async () => {
    expect(await fetchFullExamQuestionCount()).toBe(50);
    expect(db.getByRouteAreas).not.toHaveBeenCalled();
    expect(db.getByRouteArea).not.toHaveBeenCalled();
  });

  it('interleaves grouped results including English and keeps the answer key private', async () => {
    db.getByRouteAreas.mockResolvedValue(areas.flatMap((area) => questions(area, 10)));
    const result = await fetchPublicQuestionsForFullExam();
    expect(db.getByRouteAreas).toHaveBeenCalledWith(areas, 278);
    expect(result.slice(0, 5).map((q) => q.area)).toEqual(areas);
    expect(result.every((q) => !('correctAnswer' in q))).toBe(true);
  });

  it('limits remote reads to 278 and redistributes unused slots across areas', async () => {
    db.countPublishedByRouteAreas.mockResolvedValue({ matematicas: 900, ingles: 2, 'lectura-critica': 900 });
    db.getByRouteArea.mockImplementation(questions);
    const result = await fetchPublicQuestionsForFullExam();
    expect(result).toHaveLength(278);
    expect(db.getByRouteAreas).not.toHaveBeenCalled();
    expect(db.getByRouteArea.mock.calls).toEqual([
      ['lectura-critica', 138],
      ['matematicas', 138],
      ['ingles', 2],
    ]);
    expect(result.slice(0, 3).map((q) => q.area)).toEqual(['lectura-critica', 'matematicas', 'ingles']);
  });

  it('keeps setup and the five-area static fallback consistent when Supabase times out', async () => {
    db.countPublishedByRouteAreas.mockRejectedValue(new Error('timeout'));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const count = await fetchFullExamQuestionCount();
      const result = await fetchPublicQuestionsForFullExam();
      expect(result).toHaveLength(count);
      expect(result.slice(0, 5).map((q) => q.area)).toEqual(areas);
      expect(result.every((q) => !('correctAnswer' in q))).toBe(true);
    } finally {
      warn.mockRestore();
    }
  });
});

describe('loading questions for grading', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('skips IDs that are no longer published when the bank read succeeds', async () => {
    grading.getExamQuestionsByIdsForGrading.mockResolvedValue(questions('matematicas', 1));
    const result = await loadQuestionsByIdsForGrading(['matematicas-0', 'unpublished-id']);
    expect(result.map((q) => q.id)).toEqual(['matematicas-0']);
  });

  it('fails as unavailable when the bank read fails and only static matches remain', async () => {
    const staticId = getStaticQuestionsForFullExam()[0].id;
    grading.getExamQuestionsByIdsForGrading.mockRejectedValue(new Error('timeout'));
    await expect(loadQuestionsByIdsForGrading([staticId, 'db-only-id'])).rejects.toBeInstanceOf(
      GradingSourceUnavailableError
    );
  });

  it('still grades fully static attempts when the bank read fails', async () => {
    const staticId = getStaticQuestionsForFullExam()[0].id;
    grading.getExamQuestionsByIdsForGrading.mockRejectedValue(new Error('timeout'));
    const result = await loadQuestionsByIdsForGrading([staticId]);
    expect(result.map((q) => q.id)).toEqual([staticId]);
  });
});
