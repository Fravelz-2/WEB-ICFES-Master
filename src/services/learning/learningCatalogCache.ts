import { supabase } from '@/config/supabase';
import { isSupabaseConfigured } from '@/services/persistence/supabaseConfigured';
import type { LearningPathLesson } from '@/features/learning/services/LearningService';
import type { LearningPhaseNumber } from '@/features/learning/constants/learningPhases';
import type { AreaId } from '@/shared/constants';
import LearningSupabaseService from '@/services/supabase/LearningSupabaseService';

const CACHE_STORAGE_KEY = 'icfes_learning_catalog_v3';
const CACHE_TTL_MS = 20 * 60 * 1000;

type CatalogCachePayload = {
  fetchedAt: number;
  phase?: LearningPhaseNumber;
  lessonsByArea: Partial<Record<AreaId, LearningPathLesson[]>>;
};

const memoryCache = new Map<LearningPhaseNumber | undefined, CatalogCachePayload>();
const inFlight = new Map<LearningPhaseNumber | undefined, Promise<CatalogCachePayload['lessonsByArea']>>();

function readSessionCache(): CatalogCachePayload | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(CACHE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CatalogCachePayload;
    if (!parsed?.fetchedAt || !parsed.lessonsByArea) return null;
    if (Date.now() - parsed.fetchedAt > CACHE_TTL_MS) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeSessionCache(payload: CatalogCachePayload): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // quota exceeded — memory cache sigue válido
  }
}

function isCacheFresh(cache: CatalogCachePayload | null, phase?: LearningPhaseNumber): cache is CatalogCachePayload {
  return Boolean(cache && Date.now() - cache.fetchedAt <= CACHE_TTL_MS && cache.phase === phase);
}

async function fetchCatalogFromSupabase(
  phase?: LearningPhaseNumber
): Promise<Partial<Record<AreaId, LearningPathLesson[]>>> {
  if (!isSupabaseConfigured() || !supabase) return {};
  return LearningSupabaseService.fetchPublishedRoadmapCatalog(phase);
}

/** Invalida cache en memoria y sessionStorage (p. ej. tras publicar contenido en admin). */
export function invalidateLearningCatalogCache(): void {
  memoryCache.clear();
  inFlight.clear();
  if (typeof window !== 'undefined') {
    try {
      sessionStorage.removeItem(CACHE_STORAGE_KEY);
    } catch {
      // ignore
    }
  }
}

/** Catálogo paginado y agrupado por área, con caché por fase durante 20 min. */
export async function fetchLearningCatalog(
  options: { phase?: LearningPhaseNumber } = {}
): Promise<Partial<Record<AreaId, LearningPathLesson[]>>> {
  const { phase } = options;

  const cached = memoryCache.get(phase) ?? null;
  if (isCacheFresh(cached, phase)) return cached.lessonsByArea;

  const session = readSessionCache();
  if (isCacheFresh(session, phase)) {
    memoryCache.set(phase, session);
    return session.lessonsByArea;
  }

  const pending = inFlight.get(phase);
  if (pending) return pending;

  const request = fetchCatalogFromSupabase(phase);
  inFlight.set(phase, request);
  try {
    const lessonsByArea = await request;
    if (inFlight.get(phase) === request) {
      const payload = { fetchedAt: Date.now(), phase, lessonsByArea };
      memoryCache.set(phase, payload);
      writeSessionCache(payload);
    }
    return lessonsByArea;
  } finally {
    if (inFlight.get(phase) === request) inFlight.delete(phase);
  }
}

export async function getLearningPathFromCatalog(
  areaId: AreaId,
  phase?: LearningPhaseNumber
): Promise<LearningPathLesson[]> {
  const catalog = await fetchLearningCatalog({ phase });
  const lessons = catalog[areaId] ?? [];
  if (phase === undefined) return [...lessons];
  return lessons.filter((lesson) => lesson.phase === phase);
}
