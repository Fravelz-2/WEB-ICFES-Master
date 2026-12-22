/**
 * LearningSupabaseService - Obtener contenido de aprendizaje desde Supabase
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { readPages, withReadTimeout } from './readPages';
import { supabase } from '@/config/supabase';
import {
  normalizeLessonPhase,
  phaseToSectionId,
  type LearningPhaseNumber,
} from '@/features/learning/constants/learningPhases';
import type { LearningPathLesson } from '@/features/learning/services/LearningService';
import type { AreaId } from '@/shared/constants';
import {
  groupRoadmapRowsByArea,
  LEARNING_ROADMAP_COLUMNS,
  mapRoadmapRowToLesson,
} from '@/services/learning/learningCatalogMap';
import { parseLessonVisuals } from '@/features/learning/roadmap/lessonVisualTypes';
import { stripQuizAnswersFromContent } from '@/utils/stripQuizAnswers';

const TABLE = 'learning_content';

const getSupabase = () => {
  if (!supabase) return null;
  return supabase;
};

const AREA_MAP = {
  matematicas: 'matematicas',
  mathematics: 'matematicas',
  'lectura-critica': 'lectura_critica',
  lenguaje: 'lectura_critica',
  'ciencias-naturales': 'ciencias_naturales',
  ciencias: 'ciencias_naturales',
  'sociales-ciudadanas': 'sociales',
  sociales: 'sociales',
  ingles: 'ingles',
};

function mapFullLessonRow(row: Record<string, unknown>) {
  const content = stripQuizAnswersFromContent((row.content || {}) as Record<string, unknown>);
  const lessonBody =
    typeof content.body === 'string' ? content.body : typeof content.content === 'string' ? content.content : undefined;

  const phase = normalizeLessonPhase(row.phase ?? content.phase ?? content.fase ?? content.difficulty);

  return {
    ...content,
    id: row.id,
    area: row.area,
    phase,
    title: (content.title as string) || row.id,
    summary: content.summary,
    body: lessonBody,
    visuals: parseLessonVisuals(content.visuals),
    performance_level: content.performance_level,
    competency: content.competency,
    evidence: content.evidence,
    questions: content.questions || [],
    quiz: content.quiz,
    type: content.type || 'lesson',
    order: row.order_index ?? 0,
    difficulty: phaseToSectionId(phase),
  };
}

export function readPublishedRoadmapRows(sb: SupabaseClient, phase?: LearningPhaseNumber, area?: string) {
  return readPages<Record<string, unknown>>(TABLE, ({ from, to, count, signal }) => {
    let query = sb.from(TABLE).select(LEARNING_ROADMAP_COLUMNS, { count }).eq('published', true);
    if (phase !== undefined) query = query.eq('phase', phase);
    if (area !== undefined) query = query.eq('area', area);
    return query.order('order_index').order('id').range(from, to).abortSignal(signal).retry(false);
  });
}

const LearningSupabaseService = {
  /** Catálogo ligero paginado (sin body/quiz); opcional filtro por fase. */
  async fetchPublishedRoadmapCatalog(
    phase?: LearningPhaseNumber
  ): Promise<Partial<Record<AreaId, LearningPathLesson[]>>> {
    const sb = getSupabase();
    if (!sb) return {};

    return groupRoadmapRowsByArea(await readPublishedRoadmapRows(sb, phase));
  },

  /** Resumen de las lecciones de un área. Para el detalle usar getLesson. */
  async getLessonsByArea(area: string, phase?: LearningPhaseNumber): Promise<Record<string, unknown>[]> {
    const sb = getSupabase();
    if (!sb) return [];
    const normalizedArea = (AREA_MAP as Record<string, string>)[area] ?? area.replace(/-/g, '_');

    const data = await readPublishedRoadmapRows(sb, phase, normalizedArea);

    return data
      .map((row, index) => mapRoadmapRowToLesson(row, index))
      .filter((lesson): lesson is NonNullable<typeof lesson> => lesson != null)
      .map((lesson) => ({
        id: lesson.id,
        title: lesson.title,
        summary: lesson.description,
        phase: lesson.phase,
        order: lesson.order,
        blockId: lesson.blockId,
        quiz: { rewards: lesson.rewards },
        type: 'lesson',
      }));
  },

  async getLesson(lessonId: string) {
    const sb = getSupabase();
    if (!sb) return null;
    const { data, error } = await withReadTimeout((signal) =>
      sb
        .from(TABLE)
        .select('id, area, phase, order_index, content')
        .eq('id', lessonId)
        .eq('published', true)
        .abortSignal(signal)
        .retry(false)
        .maybeSingle()
    );
    if (error) throw new Error(`Error leyendo lección: ${error.message}`);
    if (!data) return null;
    return mapFullLessonRow(data as Record<string, unknown>);
  },

  /** Roadmap ligero filtrado por área (sin query extra si el caller ya tiene el catálogo). */
  filterRoadmapCatalog(
    catalog: Partial<Record<AreaId, LearningPathLesson[]>>,
    areaId: AreaId,
    phase?: LearningPhaseNumber
  ): LearningPathLesson[] {
    const lessons = catalog[areaId] ?? [];
    if (phase === undefined) return [...lessons];
    return lessons.filter((lesson) => lesson.phase === phase);
  },

  mapRoadmapRowToLesson,
};

export default LearningSupabaseService;
