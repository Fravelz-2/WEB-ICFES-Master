/**
 * Exámenes / intentos — Supabase sync + fallback local.
 */
import ExamSupabaseService from '@/services/supabase/ExamSupabaseService';
import { isDemoUserId } from '@/services/demo/demoCoins';
import {
  fetchRemoteAttempts,
  mergeAttemptHistories,
  syncAttemptToSupabase,
  rebuildUserProgress,
} from '@/services/exam/examSyncService';
import type { LocalAttemptRecord } from '@/services/demo/mapLocalAttemptToExamResult';
import {
  getStoredExams,
  getStoredPractices,
  clearExamsOnly,
  type AttemptWithQuestions,
} from '@/storage/progressStorage';
import { localAttemptOwnerFor } from '@/storage/progressAttemptRead';
import { bumpAttemptHistoryEpoch } from '@/storage/attemptOrigin';
import { isSupabaseConfigured } from './supabaseConfigured';

function shouldSyncExamsWithSupabase(userId: string | undefined): userId is string {
  return Boolean(userId && isSupabaseConfigured() && !isDemoUserId(userId));
}

export { syncAttemptToSupabase, rebuildUserProgress };

export async function getExamById(examId: string, userId: string | undefined): Promise<unknown> {
  if (shouldSyncExamsWithSupabase(userId)) {
    const remote = await ExamSupabaseService.getById(examId);
    if (remote) return remote;
  }
  const owner = localAttemptOwnerFor(userId);
  const exams = getStoredExams(owner);
  const practices = getStoredPractices(owner);
  return [...exams, ...practices].find((e: AttemptWithQuestions) => String(e.id) === examId) ?? null;
}

export async function resetUserExams(userId: string | undefined): Promise<void> {
  // exam_results holds both kinds; drop pending late saves before the remote delete, not after it.
  bumpAttemptHistoryEpoch('full-exam');
  bumpAttemptHistoryEpoch('practice');
  if (shouldSyncExamsWithSupabase(userId)) {
    await ExamSupabaseService.resetUserExams(userId);
    await rebuildUserProgress(userId);
  }
  clearExamsOnly();
}

export async function getUserExamsList(userId: string | undefined): Promise<unknown> {
  const owner = localAttemptOwnerFor(userId);
  if (!shouldSyncExamsWithSupabase(userId)) {
    return getStoredExams(owner);
  }

  const remote = await fetchRemoteAttempts(userId);
  const local = getStoredExams(owner);
  return mergeAttemptHistories(userId, local, remote).filter((a) => (a as { type?: string }).type === 'full-exam');
}

export async function getMergedAttemptHistory(
  userId: string,
  scope: 'recent' | 'all' = 'recent'
): Promise<AttemptWithQuestions[]> {
  const limit = scope === 'all' ? Infinity : 50;
  const owner = localAttemptOwnerFor(userId);
  if (!shouldSyncExamsWithSupabase(userId)) {
    const exams = getStoredExams(owner);
    const practices = getStoredPractices(owner);
    return [...exams, ...practices]
      .sort((a, b) => new Date(b.date ?? 0).getTime() - new Date(a.date ?? 0).getTime())
      .slice(0, limit);
  }

  const remote = await fetchRemoteAttempts(userId, limit);
  const local = [...getStoredExams(owner), ...getStoredPractices(owner)];
  return mergeAttemptHistories(userId, local, remote, limit);
}

export async function syncSavedAttempt(userId: string | undefined, attempt: LocalAttemptRecord): Promise<void> {
  if (!shouldSyncExamsWithSupabase(userId)) return;
  await syncAttemptToSupabase(userId, attempt);
}
