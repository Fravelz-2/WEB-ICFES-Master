import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ExamSupabaseService from '@/services/supabase/ExamSupabaseService';
import { resetUserExams, syncSavedAttempt } from '@/services/persistence/examPersistence';
import { setActiveStreakUserId } from '@/services/streak/streakService';
import { captureAttemptOrigin, setAttemptIdentity } from '@/storage/attemptOrigin';
import { getStoredExams, getStoredPractices } from '@/storage/progressAttemptRead';
import { saveFullExam, savePractice } from '@/storage/progressAttemptStorage';

vi.mock('@/config/supabase', () => ({ supabase: null }));
vi.mock('@/services/persistence/supabaseConfigured', () => ({ isSupabaseConfigured: () => true }));
vi.mock('@/services/supabase/ExamSupabaseService', () => ({ default: { resetUserExams: vi.fn() } }));
vi.mock('@/services/exam/examSyncService', () => ({
  fetchRemoteAttempts: vi.fn(),
  mergeAttemptHistories: vi.fn(),
  syncAttemptToSupabase: vi.fn(),
  rebuildUserProgress: vi.fn(async () => {}),
}));
vi.mock('@/services/persistence/examPersistence', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/services/persistence/examPersistence')>()),
  syncSavedAttempt: vi.fn(async () => {}),
}));
vi.mock('@/storage/progressCompute', () => ({ updateProgress: vi.fn() }));
vi.mock('@/storage/progressAchievementSync', () => ({ syncAchievementsAfterGameplay: vi.fn() }));
vi.mock('@/services/streak/streakService', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/services/streak/streakService')>()),
  recordStreakToday: vi.fn(async () => {}),
}));

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  setAttemptIdentity('usuario-A');
  setActiveStreakUserId('usuario-A');
});

afterEach(() => {
  localStorage.clear();
});

describe('resetUserExams y respuestas de calificación tardías', () => {
  it.each([
    ['completo', () => captureAttemptOrigin('full-exam'), saveFullExam],
    ['práctica', () => captureAttemptOrigin('practice'), savePractice],
  ] as const)('%s · un 200 que llega durante el borrado remoto no se guarda ni se sincroniza', async (_mode, capture, save) => {
    const origin = capture();
    let finishDelete!: (value: { success: boolean }) => void;
    vi.mocked(ExamSupabaseService.resetUserExams).mockReturnValueOnce(
      new Promise((resolve) => {
        finishDelete = resolve;
      })
    );

    const reset = resetUserExams('usuario-A');
    expect(save({ answers: { a: 'x' } }, origin)).toBeNull();
    finishDelete({ success: true });
    await reset;
    await vi.dynamicImportSettled();

    expect([...getStoredExams(), ...getStoredPractices()]).toHaveLength(0);
    expect(syncSavedAttempt).not.toHaveBeenCalled();
  });
});
