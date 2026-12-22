/**
 * Lectura de exam_questions con service role — solo servidor (calificación, scripts).
 */
import { routeAreaToDbArea } from '@/features/exam/data/examAreas';
import type { ExamQuestion } from '@/features/exam/types/question';
import type { QuestionOption } from '@/features/exam/types/question';
import { readPages } from './readPages';
import { createServiceRoleClient } from '@/config/supabaseServiceRole';

const TABLE = 'exam_questions';

const GRADING_COLUMNS =
  'id, area, text, options, correct_answer, explanation, difficulty, published, order_index' as const;

export interface ExamQuestionRow {
  id: string;
  area: string;
  text: string;
  options: QuestionOption[] | unknown;
  correct_answer: string;
  explanation: string | null;
  difficulty: string | null;
  published: boolean;
  order_index: number;
  /** Populated when SELECT includes version (post-migration). */
  version?: number | null;
}

function rowToExamQuestion(row: ExamQuestionRow): ExamQuestion {
  const options = Array.isArray(row.options) ? (row.options as QuestionOption[]) : [];

  return {
    id: row.id,
    text: row.text,
    options,
    correctAnswer: row.correct_answer ?? '',
    explanation: row.explanation ?? undefined,
    difficulty: row.difficulty ?? undefined,
    version: typeof row.version === 'number' && row.version >= 1 ? row.version : 1,
  };
}

export async function getExamQuestionsByIdsForGrading(ids: string[]): Promise<ExamQuestion[]> {
  if (ids.length === 0) return [];
  const sb = createServiceRoleClient();
  if (!sb) throw new Error('Supabase service role is not configured');

  const uniqueIds = [...new Set(ids)];
  // Limit URL size when a full exam contains hundreds of question IDs.
  const batches = [];
  for (let i = 0; i < uniqueIds.length; i += 100) {
    const batch = uniqueIds.slice(i, i + 100);
    batches.push(
      readPages<ExamQuestionRow>(
        TABLE,
        ({ from, to, count, signal }) =>
          sb
            .from(TABLE)
            .select(GRADING_COLUMNS, { count })
            .in('id', batch)
            .eq('published', true)
            .order('id')
            .range(from, to)
            .retry(false)
            .abortSignal(signal),
        batch.length
      )
    );
  }
  return (await Promise.all(batches)).flat().map(rowToExamQuestion);
}

async function getExamQuestionsByRouteAreaForGrading(routeArea: string): Promise<ExamQuestion[]> {
  const sb = createServiceRoleClient();
  if (!sb) return [];

  const dbArea = routeAreaToDbArea(routeArea);
  if (!dbArea) return [];

  const { data, error } = await sb
    .from(TABLE)
    .select(GRADING_COLUMNS)
    .eq('area', dbArea)
    .eq('published', true)
    .order('order_index', { ascending: true });

  if (error) throw new Error(`Error leyendo exam_questions (grading): ${error.message}`);
  return ((data ?? []) as ExamQuestionRow[]).map(rowToExamQuestion);
}
