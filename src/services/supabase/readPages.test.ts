// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import LearningSupabaseService from './LearningSupabaseService';
import ExamSupabaseService from './ExamSupabaseService';
import { mapExamResultRowToAttempt } from '@/services/exam/examSyncService';
import { getExamQuestionsByIdsForGrading } from './ExamQuestionsServerService';
import { readPages } from './readPages';
import { getMergedAttemptHistory } from '@/services/persistence/examPersistence';

vi.mock('@/services/persistence/supabaseConfigured', () => ({ isSupabaseConfigured: () => true }));
vi.mock('@/storage/progressStorage', () => ({ getStoredPractices: () => [], getStoredExams: () => [] }));

const request = vi.hoisted(() => vi.fn<typeof fetch>());

vi.mock('@/config/supabase', async () => {
  const { createClient } = await import('@supabase/supabase-js');
  return {
    supabase: createClient('https://example.invalid', 'test-only', {
      global: { fetch: request },
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    }),
  };
});

vi.mock('@/config/supabaseServiceRole', async () => {
  const { supabase } = await import('@/config/supabase');
  return { createServiceRoleClient: () => supabase };
});

function page(rows: unknown[], range?: string) {
  return Response.json(rows, { headers: range ? { 'content-range': range } : {} });
}

function params(index: number) {
  return new URL(String(request.mock.calls[index][0])).searchParams;
}

describe('Supabase reads', () => {
  beforeEach(() => {
    request.mockReset();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('continues after an API cap smaller than 500, keeps filters and counts just once', async () => {
    const row = { area: 'ingles', phase: 2, order_index: 1 };
    request
      .mockResolvedValueOnce(
        page(
          [
            { ...row, id: 'a' },
            { ...row, id: 'b' },
          ],
          '0-1/3'
        )
      )
      .mockResolvedValueOnce(page([{ ...row, id: 'c' }], '2-2/*'));
    const catalog = await LearningSupabaseService.fetchPublishedRoadmapCatalog(2);
    expect(catalog.ingles?.map((lesson) => lesson.id)).toEqual(['a', 'b', 'c']);
    expect(request).toHaveBeenCalledTimes(2);
    expect(params(0).get('limit')).toBe('500');
    expect(params(1).get('offset')).toBe('2');
    expect(params(1).get('limit')).toBe('1');
    expect(params(1).get('phase')).toBe('eq.2');
    expect(params(1).get('published')).toBe('eq.true');
    expect(params(1).get('order')).toBe('order_index.asc,id.asc');
    expect(params(0).get('select')).toBe(
      'id,area,phase,order_index,title:content->>title,summary:content->>summary,block:content->>block'
    );
    expect(request.mock.calls[0][1]?.signal).toBe(request.mock.calls[1][1]?.signal);
    expect(new Headers(request.mock.calls[0][1]?.headers).get('prefer')).toContain('count=exact');
    expect(new Headers(request.mock.calls[1][1]?.headers).get('prefer')).toBeNull();
  });

  it('respects a history limit and preserves phase skips without loading question bodies', async () => {
    request
      .mockResolvedValueOnce(page([{ id: 'a', exam_type: 'ingles', exam_mode: 'phase-skip' }], '0-0/10'))
      .mockResolvedValueOnce(page([{ id: 'b', exam_type: 'ingles' }], '1-1/*'));
    const rows = await ExamSupabaseService.getByUserId('user', { limit: 2, type: 'ingles' });
    expect(rows).toHaveLength(2);
    expect(mapExamResultRowToAttempt(rows[0]).examMode).toBe('phase-skip');
    expect(params(0).get('limit')).toBe('2');
    expect(params(1).get('limit')).toBe('1');
    expect(params(1).get('order')).toBe('completed_at.desc,id.asc');
    expect(params(1).get('user_id')).toBe('eq.user');
    expect(params(1).get('exam_type')).toBe('eq.ingles');
    const columns = params(0).get('select')?.split(',');
    expect(columns).toContain('exam_mode:questions->>examMode');
    expect(columns).not.toContain('questions');
    expect(columns).not.toContain('*');
  });

  it('counts older attempts for profile totals while keeping the history screen capped', async () => {
    const rows = Array.from({ length: 51 }, (_, index) => ({ id: String(index), exam_type: 'ingles' }));
    request.mockResolvedValueOnce(page(rows.slice(0, 50), '0-49/51')).mockResolvedValueOnce(page(rows, '0-50/51'));
    expect(await getMergedAttemptHistory('user')).toHaveLength(50);
    expect(await getMergedAttemptHistory('user', 'all')).toHaveLength(51);
    expect(params(0).get('limit')).toBe('50');
    expect(params(1).get('limit')).toBe('500');
  });

  it('keeps explicit detail columns for progress rebuilds and handles a missing count', async () => {
    request.mockResolvedValueOnce(page([{ id: 'a', questions: { answers: {} } }])).mockResolvedValueOnce(page([]));
    const rows = await ExamSupabaseService.getByUserId('user', { includeQuestions: true });
    expect(rows).toEqual([{ id: 'a', questions: { answers: {} } }]);
    expect(params(0).get('select')?.split(',')).toContain('questions');
    expect(params(0).get('select')).not.toContain('*');
    expect(params(1).get('offset')).toBe('1');
  });

  it('batches and pages published questions for grading a full exam', async () => {
    const ids = Array.from({ length: 278 }, (_, i) => `q${i}`);
    request.mockImplementation(async (input) => {
      const params = new URL(String(input)).searchParams;
      const batch = params.get('id')!.slice(4, -1).split(',');
      expect(batch.length).toBeLessThanOrEqual(100);
      expect(params.get('published')).toBe('eq.true');
      const from = Number(params.get('offset'));
      const rows = batch.slice(from, from + 60).map((id) => ({ id, correct_answer: 'a', options: [] }));
      return page(rows, `${from}-${from + rows.length - 1}/${batch.length}`);
    });
    const results = await getExamQuestionsByIdsForGrading(ids);
    expect(results.map((q) => q.id)).toEqual(ids);
    expect(request).toHaveBeenCalledTimes(6);
  });

  it('rejects incomplete histories rather than rebuilding progress from partial rows', async () => {
    request.mockResolvedValueOnce(page([{ id: 'a' }], '0-0/2')).mockResolvedValueOnce(page([]));
    await expect(ExamSupabaseService.getByUserId('user')).rejects.toThrow('Lectura incompleta');
  });

  it('shares one deadline across pages including a stalled session lookup', async () => {
    vi.useFakeTimers();
    let lastSignal: AbortSignal | undefined;
    const result = readPages('test', async ({ from, signal }) => {
      lastSignal = signal;
      if (from > 0) return new Promise<never>(() => {});
      await new Promise((resolve) => setTimeout(resolve, 6000));
      return { data: [1], count: 2, error: null };
    });
    const check = expect(result).rejects.toThrow('Se agotó el tiempo');
    await vi.advanceTimersByTimeAsync(7999);
    expect(lastSignal?.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    await check;
    expect(lastSignal?.aborted).toBe(true);
  });

  it('bounds individual reads without imposing the read deadline on deletes', async () => {
    vi.useFakeTimers();
    request.mockImplementation(() => new Promise((resolve) => setTimeout(() => resolve(page([])), 9000)));
    const lesson = expect(LearningSupabaseService.getLesson('a')).rejects.toThrow('Se agotó el tiempo');
    const exam = expect(ExamSupabaseService.getById('b')).rejects.toThrow('Se agotó el tiempo');
    const write = ExamSupabaseService.resetUserExams('user');
    await vi.advanceTimersByTimeAsync(9000);
    await Promise.all([lesson, exam]);
    expect(await write).toEqual({ success: true });
  });
});
