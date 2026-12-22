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
vi.mock('@/services/supabase/ExamQuestionsServerService', () => ({ getExamQuestionsByIdsForGrading: vi.fn() }));

import { fetchFullExamQuestionCount, fetchPublicQuestionsForFullExam } from './examQuestionsServer';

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
