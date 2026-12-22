import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockRange = vi.fn();
const mockAbortSignal = vi.fn();
const mockIn = vi.fn();
const mockEq = vi.fn();
const mockOrder = vi.fn();
const mockSelect = vi.fn();
const mockFrom = vi.fn();

function buildQueryChain() {
  const chain = {
    select: mockSelect.mockReturnThis(),
    eq: mockEq.mockReturnThis(),
    in: mockIn.mockReturnThis(),
    order: mockOrder.mockReturnThis(),
    range: mockRange.mockReturnThis(),
    retry: vi.fn().mockReturnThis(),
    abortSignal: mockAbortSignal,
  };
  mockFrom.mockReturnValue(chain);
  mockOrder.mockImplementation(() => chain);
  return chain;
}

vi.mock('@/config/supabase', () => ({
  supabase: {
    from: (...args: unknown[]) => mockFrom(...args),
  },
}));

import ExamQuestionsSupabaseService from './ExamQuestionsSupabaseService';

describe('ExamQuestionsSupabaseService.getByRouteAreas', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    buildQueryChain();
    mockAbortSignal.mockResolvedValue({
      count: 1,
      data: [{ id: 'q1', area: 'lectura_critica', text: 'Test', options: [], published: true, order_index: 0 }],
      error: null,
    });
  });

  it('uses a single .in() query for multiple route areas', async () => {
    const result = await ExamQuestionsSupabaseService.getByRouteAreas(
      ['matematicas', 'lectura-critica', 'ciencias-naturales'],
      278
    );

    expect(mockFrom).toHaveBeenCalledWith('exam_questions_public');
    expect(mockIn).toHaveBeenCalledTimes(1);
    expect(mockIn).toHaveBeenCalledWith('area', ['matematicas', 'lectura_critica', 'ciencias_naturales']);
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ id: 'q1', area: 'lectura-critica' });
    expect(mockRange).toHaveBeenCalledWith(0, 277);
    expect(mockAbortSignal).toHaveBeenCalledWith(expect.any(AbortSignal));
  });

  it('keeps the final area when the API returns fewer rows than the requested range', async () => {
    mockAbortSignal
      .mockResolvedValueOnce({ data: [{ id: 'a', area: 'matematicas' }], error: null, count: 2 })
      .mockResolvedValueOnce({ data: [{ id: 'b', area: 'ingles' }], error: null, count: null });
    const result = await ExamQuestionsSupabaseService.getByRouteAreas(['matematicas', 'ingles'], 278);
    expect(result.map((item) => item.area)).toEqual(['matematicas', 'ingles']);
    expect(mockRange.mock.calls).toEqual([
      [0, 277],
      [1, 1],
    ]);
  });

  it('returns empty array when route areas are unknown', async () => {
    const result = await ExamQuestionsSupabaseService.getByRouteAreas(['unknown-area'], 278);
    expect(mockFrom).not.toHaveBeenCalled();
    expect(result).toEqual([]);
  });
});

describe('ExamQuestionsSupabaseService.countPublishedByRouteAreas', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFrom.mockImplementation(() => {
      let dbArea: string | null = null;
      const chain = {
        select: (...args: unknown[]) => {
          mockSelect(...args);
          return chain;
        },
        eq: (column: string, value: string) => {
          mockEq(column, value);
          if (column === 'area') dbArea = value;
          return chain;
        },
        retry: vi.fn().mockReturnThis(),
        abortSignal: (signal: AbortSignal) => {
          expect(signal).toBeInstanceOf(AbortSignal);
          const count = dbArea === 'matematicas' ? 12 : dbArea === 'ingles' ? 0 : 3;
          return Promise.resolve({ count, error: null, data: null });
        },
      };
      return chain;
    });
  });

  it('counts published questions per route area with head queries', async () => {
    const result = await ExamQuestionsSupabaseService.countPublishedByRouteAreas(['matematicas', 'ingles']);

    expect(mockFrom).toHaveBeenCalledWith('exam_questions_public');
    expect(mockSelect).toHaveBeenCalledWith('id', { count: 'exact', head: true });
    expect(result).toEqual({ matematicas: 12, ingles: 0 });
  });

  it('returns zeros without querying when areas are unknown', async () => {
    const result = await ExamQuestionsSupabaseService.countPublishedByRouteAreas(['unknown-area']);
    expect(mockFrom).not.toHaveBeenCalled();
    expect(result).toEqual({ 'unknown-area': 0 });
  });
});
