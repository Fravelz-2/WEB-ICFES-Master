/**
 * ExamSupabaseService - Gestión de exámenes en Supabase (exam_results)
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { readPages, withReadTimeout } from './readPages';
import { supabase } from '@/config/supabase';

const TABLE = 'exam_results';

const LIST_COLUMNS = 'id, user_id, exam_type, completed_at, correct_answers, score, total_questions' as const;

const SUMMARY_COLUMNS = `${LIST_COLUMNS}, exam_mode:questions->>examMode` as const;
const DETAIL_COLUMNS = `${LIST_COLUMNS}, time_spent, questions` as const;

export interface ExamFilters {
  type?: string;
  limit?: number;
  /** Incluye columna `questions` (payload pesado). Default false en listados. */
  includeQuestions?: boolean;
}

function ensureSupabase() {
  if (!supabase) throw new Error('Supabase no configurado');
  return supabase;
}

export function readExamRows(sb: SupabaseClient, userId: string, filters: ExamFilters = {}) {
  return readPages<Record<string, unknown>>(
    'exámenes',
    ({ from, to, count, signal }) => {
      const table = sb.from(TABLE);
      const selected = filters.includeQuestions
        ? table.select(DETAIL_COLUMNS, { count })
        : table.select(SUMMARY_COLUMNS, { count });
      let query = selected.eq('user_id', userId);
      if (filters.type) query = query.eq('exam_type', filters.type);
      return query
        .order('completed_at', { ascending: false })
        .order('id')
        .range(from, to)
        .abortSignal(signal)
        .retry(false);
    },
    filters.limit
  );
}

const ExamSupabaseService = {
  async getByUserId(userId: string, filters: ExamFilters = {}): Promise<Record<string, unknown>[]> {
    return readExamRows(ensureSupabase(), userId, filters);
  },

  async getById(examId: string): Promise<Record<string, unknown> | null> {
    const sb = ensureSupabase();
    const { data, error } = await withReadTimeout((signal) =>
      sb.from(TABLE).select(DETAIL_COLUMNS).eq('id', examId).abortSignal(signal).retry(false).maybeSingle()
    );
    if (error) throw new Error(`Error leyendo examen: ${error.message}`);
    return data;
  },

  async resetUserExams(userId: string): Promise<{ success: boolean }> {
    const sb = ensureSupabase();
    const { error } = await sb.from(TABLE).delete().eq('user_id', userId);
    if (error) throw new Error(`Error eliminando exámenes: ${error.message}`);
    return { success: true };
  },

  /** Inserta un intento; no duplica si el ID ya existe. */
  async insertMigratedAttempt(row: Record<string, unknown>): Promise<boolean> {
    const id = String(row.id ?? '');
    if (!id) return false;

    const existing = await this.getById(id);
    if (existing) return false;

    const sb = ensureSupabase();
    const { error } = await sb.from(TABLE).insert(row).select().single();
    if (error) throw new Error(`Error guardando examen: ${error.message}`);
    return true;
  },
};

export default ExamSupabaseService;
