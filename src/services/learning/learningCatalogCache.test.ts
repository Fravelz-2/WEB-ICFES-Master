import { beforeEach, describe, expect, it, vi } from 'vitest';
import LearningSupabaseService from '@/services/supabase/LearningSupabaseService';
import { fetchLearningCatalog, invalidateLearningCatalogCache } from './learningCatalogCache';

vi.mock('@/config/supabase', () => ({ supabase: {} }));
vi.mock('@/services/persistence/supabaseConfigured', () => ({ isSupabaseConfigured: () => true }));
vi.mock('@/services/supabase/LearningSupabaseService', () => ({ default: { fetchPublishedRoadmapCatalog: vi.fn() } }));

const fetchCatalog = vi.mocked(LearningSupabaseService.fetchPublishedRoadmapCatalog);

describe('learning catalog cache', () => {
  beforeEach(() => {
    fetchCatalog.mockReset();
    invalidateLearningCatalogCache();
  });

  it('shares pending and completed reads within each phase', async () => {
    const first = { ingles: [] };
    const second = { matematicas: [] };
    fetchCatalog.mockResolvedValueOnce(first).mockResolvedValueOnce(second);
    const results = await Promise.all([1, 2, 1].map((phase) => fetchLearningCatalog({ phase: phase as 1 | 2 })));
    expect(results).toEqual([first, second, first]);
    expect(await fetchLearningCatalog({ phase: 1 })).toBe(first);
    expect(fetchCatalog).toHaveBeenCalledTimes(2);
  });

  it('does not repopulate stale results after invalidation', async () => {
    let finish!: (catalog: { ingles: [] }) => void;
    fetchCatalog.mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      })
    );
    const oldRequest = fetchLearningCatalog();
    invalidateLearningCatalogCache();
    const current = { matematicas: [] };
    fetchCatalog.mockResolvedValueOnce(current);
    await fetchLearningCatalog();
    finish({ ingles: [] });
    await oldRequest;
    expect(await fetchLearningCatalog()).toBe(current);
    expect(fetchCatalog).toHaveBeenCalledTimes(2);
  });
});
