import type { LocalAttemptRecord } from '@/services/demo/mapLocalAttemptToExamResult';
import { recordStreakToday } from '@/services/streak/streakService';
import { isAttemptOriginCurrent, isAttemptSessionCurrent, type AttemptOrigin } from './attemptOrigin';
import { syncAchievementsAfterGameplay } from './progressAchievementSync';
import { updateProgress } from './progressCompute';
import { currentAttemptOwner, readAllAttemptRecords } from './progressAttemptRead';
import type { AttemptWithQuestions } from './progressStorageTypes';
import { STORAGE_KEYS } from './progressStorageTypes';

type SavedAttempt = AttemptWithQuestions & { id: number; type: string; date: string };

async function syncAttemptToServer(scope: string, attempt: SavedAttempt): Promise<void> {
  if (scope === 'demo') return;
  void import('@/services/persistence/examPersistence').then(({ syncSavedAttempt }) =>
    syncSavedAttempt(scope, attempt as LocalAttemptRecord)
  );
}

function persistAttempt(
  storageKey: string,
  type: 'full-exam' | 'practice',
  data: Record<string, unknown>,
  origin?: AttemptOrigin
): SavedAttempt | null {
  // A late grading response from another account, a closed session or a cleared history is dropped.
  if (origin && !isAttemptOriginCurrent(origin)) return null;

  // Account (or demo) the attempt was submitted from: the record, streak, sync and achievements all go to it.
  const scope = origin?.scope ?? currentAttemptOwner();
  // Other owners' records stay untouched in the same list; readers only see their own.
  const stored = readAllAttemptRecords(storageKey);
  // The owner goes last so the caller's data can never relabel the record.
  const owned: Record<string, unknown> = { ...data, ownerId: scope };
  const newAttempt: SavedAttempt = {
    id: Date.now(),
    type,
    date: new Date().toISOString(),
    ...owned,
  };
  stored.push(newAttempt);
  localStorage.setItem(storageKey, JSON.stringify(stored));

  void recordStreakToday(scope).then(() => {
    // The streak read may wait on the network: if the session changed meanwhile, the current
    // owner's records are someone else's, so neither progress nor achievements are computed here.
    if (origin && !isAttemptSessionCurrent(origin)) return;
    updateProgress();
    syncAchievementsAfterGameplay(scope);
  });

  void syncAttemptToServer(scope, newAttempt);

  return newAttempt;
}

export const saveFullExam = (examData: Record<string, unknown>, origin?: AttemptOrigin): SavedAttempt | null => {
  return persistAttempt(STORAGE_KEYS.EXAMS, 'full-exam', examData, origin);
};

export const savePractice = (practiceData: Record<string, unknown>, origin?: AttemptOrigin): SavedAttempt | null => {
  return persistAttempt(STORAGE_KEYS.PRACTICE, 'practice', practiceData, origin);
};
