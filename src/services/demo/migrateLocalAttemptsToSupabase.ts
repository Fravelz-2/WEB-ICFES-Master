import { mapLocalAttemptToExamResult, type LocalAttemptRecord } from '@/services/demo/mapLocalAttemptToExamResult';
import { rebuildUserProgress } from '@/services/exam/examSyncService';
import { isSupabaseConfigured } from '@/services/persistence/supabaseConfigured';
import ExamSupabaseService from '@/services/supabase/ExamSupabaseService';
import { getStoredExams, getStoredPractices } from '@/storage/progressStorage';
import { readAllAttemptRecords } from '@/storage/progressAttemptRead';
import { STORAGE_KEYS } from '@/storage/progressStorageTypes';

/** The guest attempts now belong to `userId`: they are shown for it and never migrated to another account. */
function claimDemoAttempts(userId: string): void {
  for (const key of [STORAGE_KEYS.EXAMS, STORAGE_KEYS.PRACTICE]) {
    const records = readAllAttemptRecords(key);
    if (!records.some((record) => record.ownerId === 'demo')) continue;
    const claimed = records.map((record) => (record.ownerId === 'demo' ? { ...record, ownerId: userId } : record));
    localStorage.setItem(key, JSON.stringify(claimed));
  }
}

/**
 * Sube a `exam_results` los intentos locales del modo demo (IDs deterministas, idempotente).
 * Nunca sube intentos de otra cuenta ni registros heredados sin dueño.
 */
export async function migrateLocalAttemptsToSupabase(userId: string): Promise<number> {
  if (!isSupabaseConfigured()) return 0;

  const attempts = [...getStoredExams('demo'), ...getStoredPractices('demo')] as LocalAttemptRecord[];
  if (attempts.length === 0) return 0;
  claimDemoAttempts(userId);

  const results = await Promise.all(
    attempts.map(async (attempt) => {
      try {
        const row = mapLocalAttemptToExamResult(userId, attempt);
        return (await ExamSupabaseService.insertMigratedAttempt(row)) ? 1 : 0;
      } catch (err) {
        console.warn('No se pudo migrar un intento del demo:', err);
        return 0;
      }
    })
  );
  const inserted = results.reduce<number>((total, count) => total + count, 0);

  if (attempts.length > 0) {
    await rebuildUserProgress(userId);
  }

  return inserted;
}
