/**
 * ExamQuestionsSupabaseService — banco de preguntas ICFES desde Supabase
 */
import { dbAreaToRouteArea, routeAreaToDbArea, type ExamQuestionDbArea } from '@/features/exam/data/examAreas';
import type { ExamQuestionDifficulty } from '@/features/exam/data/phaseSkipDifficulty';
import type { ExamQuestion, QuestionOption } from '@/features/exam/types/question';
import { supabase } from '@/config/supabase';
import { readPages, withReadTimeout } from './readPages';

const PUBLIC_VIEW = 'exam_questions_public';
const QUERY_TIMEOUT_MS = 5000;

/** Columnas expuestas al cliente (sin respuesta correcta). */
const PUBLIC_COLUMNS = 'id, area, text, options, explanation, difficulty, published, order_index' as const;

export interface ExamQuestionPublicRow {
  id: string;
  area: string;
  text: string;
  options: QuestionOption[] | unknown;
  explanation: string | null;
  difficulty: string | null;
  published: boolean;
  order_index: number;
  /** Present after migration + view update; defaults to 1 in mapper. */
  version?: number | null;
}

const getSupabase = () => {
  if (!supabase) return null;
  return supabase;
};

function rowToPublicExamQuestion(row: ExamQuestionPublicRow): ExamQuestion {
  const options = Array.isArray(row.options) ? (row.options as QuestionOption[]) : [];

  return {
    id: row.id,
    area: dbAreaToRouteArea(row.area),
    text: row.text,
    options,
    correctAnswer: '',
    explanation: row.explanation ?? undefined,
    difficulty: row.difficulty ?? undefined,
    version: typeof row.version === 'number' && row.version >= 1 ? row.version : 1,
  };
}

async function readPublishedQuestions(filters: {
  areas?: ExamQuestionDbArea[];
  difficulty?: ExamQuestionDifficulty | null;
  ids?: string[];
  limit?: number;
}): Promise<ExamQuestion[]> {
  const sb = getSupabase();
  if (!sb || filters.areas?.length === 0 || filters.ids?.length === 0) return [];

  const rows = await readPages<ExamQuestionPublicRow>(
    PUBLIC_VIEW,
    ({ from, to, count, signal }) => {
      let query = sb.from(PUBLIC_VIEW).select(PUBLIC_COLUMNS, { count }).eq('published', true);
      if (filters.areas?.length === 1) query = query.eq('area', filters.areas[0]);
      else if (filters.areas) query = query.in('area', filters.areas);
      if (filters.difficulty) query = query.eq('difficulty', filters.difficulty);
      if (filters.ids) query = query.in('id', filters.ids);
      return query.order('area').order('order_index').order('id').range(from, to).retry(false).abortSignal(signal);
    },
    filters.limit,
    QUERY_TIMEOUT_MS
  );

  return rows.map(rowToPublicExamQuestion);
}

const ExamQuestionsSupabaseService = {
  async getByRouteArea(
    routeArea: string,
    limit?: number,
    difficulty?: ExamQuestionDifficulty | null
  ): Promise<ExamQuestion[]> {
    const area = routeAreaToDbArea(routeArea);
    if (!area) return [];
    return readPublishedQuestions({ areas: [area], limit, difficulty });
  },

  async getByRouteAreas(routeAreas: string[], limit: number): Promise<ExamQuestion[]> {
    const areas = [
      ...new Set(routeAreas.map(routeAreaToDbArea).filter((area): area is ExamQuestionDbArea => area != null)),
    ];
    return readPublishedQuestions({ areas, limit });
  },

  async getByIds(ids: string[]): Promise<ExamQuestion[]> {
    return readPublishedQuestions({ ids });
  },

  async getAllPublished(): Promise<ExamQuestion[]> {
    return readPublishedQuestions({});
  },

  /** Conteos live de preguntas publicadas por slug de ruta (`HOME_AREA_IDS`). */
  async countPublishedByRouteAreas(routeAreas: string[]): Promise<Record<string, number>> {
    const counts: Record<string, number> = Object.fromEntries(routeAreas.map((area) => [area, 0]));
    const sb = getSupabase();
    if (!sb || routeAreas.length === 0) return counts;

    const pairs = routeAreas
      .map((routeArea) => {
        const dbArea = routeAreaToDbArea(routeArea);
        return dbArea ? { routeArea, dbArea } : null;
      })
      .filter((pair): pair is { routeArea: string; dbArea: ExamQuestionDbArea } => pair != null);

    await Promise.all(
      pairs.map(async ({ routeArea, dbArea }) => {
        const { count, error } = await withReadTimeout(
          (signal) =>
            sb
              .from(PUBLIC_VIEW)
              .select('id', { count: 'exact', head: true })
              .eq('area', dbArea)
              .eq('published', true)
              .retry(false)
              .abortSignal(signal),
          QUERY_TIMEOUT_MS
        );

        if (error) throw new Error(`Error contando exam_questions: ${error.message}`);
        counts[routeArea] = count ?? 0;
      })
    );

    return counts;
  },
};

export default ExamQuestionsSupabaseService;
