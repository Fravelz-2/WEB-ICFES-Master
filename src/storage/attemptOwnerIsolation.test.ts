/**
 * Local attempt records belong to the account (or demo) that saved them.
 * A finished attempt of A must never reach B on the same browser: history, detail, progress,
 * export, demo migration and achievements only see the records of the current owner.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ExamSupabaseService from '@/services/supabase/ExamSupabaseService';
import ProgressSupabaseService from '@/services/supabase/ProgressSupabaseService';
import { syncAchievementsFromGameplay } from '@/services/achievements/achievementProgressService';
import { getExamById, getMergedAttemptHistory, getUserExamsList } from '@/services/persistence/examPersistence';
import { loadProgressViewState } from '@/services/persistence/progressPersistence';
import { migrateLocalAttemptsToSupabase } from '@/services/demo/migrateLocalAttemptsToSupabase';
import { migrateAggregatedProgress } from '@/services/demo/mergeDemoMigrationSteps';
import { buildUserResultsExport } from '@/features/user/utils/exportUserResults';
import { setActiveStreakUserId } from '@/services/streak/streakService';
import { captureAttemptOrigin, setAttemptIdentity, type AttemptHistoryKind } from '@/storage/attemptOrigin';
import { saveFullExam, savePractice } from '@/storage/progressAttemptStorage';
import { updateProgress } from '@/storage/progressCompute';
import { getProgress } from '@/storage/progressMaintenance';

vi.mock('@/config/supabase', () => ({ supabase: null }));
vi.mock('@/services/persistence/supabaseConfigured', () => ({ isSupabaseConfigured: () => true }));
vi.mock('@/services/supabase/ExamSupabaseService', () => ({
  default: {
    insertMigratedAttempt: vi.fn(async () => true),
    getById: vi.fn(async () => null),
    getByUserId: vi.fn(async () => []),
    resetUserExams: vi.fn(async () => ({ success: true })),
  },
}));
vi.mock('@/services/supabase/ProgressSupabaseService', () => ({
  default: { getByUserId: vi.fn(async () => null), upsert: vi.fn(async () => ({})) },
}));
vi.mock('@/services/exam/examSyncService', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/services/exam/examSyncService')>()),
  fetchRemoteAttempts: vi.fn(async () => []),
  syncAttemptToSupabase: vi.fn(async () => true),
  rebuildUserProgress: vi.fn(async () => {}),
}));
const streakRead = vi.hoisted(() => ({ gate: null as null | Promise<null> }));
vi.mock('@/services/supabase/GamificationSupabaseService', () => ({
  default: {
    getStreak: async () => (streakRead.gate ? streakRead.gate : null),
    updateStreak: async () => {},
  },
}));
vi.mock('@/services/persistence/streakShieldPersistence', () => ({
  getStreakShieldCount: async () => 0,
  consumeStreakShields: vi.fn(),
}));
vi.mock('@/services/achievements/achievementProgressService', () => ({
  syncAchievementsFromGameplay: vi.fn(async () => ({ progressChanged: false, hadNewUnlocks: false })),
  reconcileAchievementsWithoutRewards: vi.fn(async () => {}),
}));

const A = 'cuenta-A';
const B = 'cuenta-B';
const C = 'cuenta-C';

const flush = async () => {
  await vi.dynamicImportSettled();
  for (let i = 0; i < 5; i++) await new Promise((resolve) => setTimeout(resolve, 0));
};

let nextId = 1000;
/** Saves a graded attempt as `uid` (null = demo), like the hooks do after a 200. */
async function saveAs(uid: string | null, kind: AttemptHistoryKind = 'practice') {
  setAttemptIdentity(uid);
  setActiveStreakUserId(uid);
  const save = kind === 'practice' ? savePractice : saveFullExam;
  const saved = save(
    {
      id: nextId++,
      ...(kind === 'practice' ? { practiceArea: 'matematicas', areaName: 'Matemáticas' } : {}),
      questions: [{ id: 'a', correctAnswer: 'x', areaLabel: 'Matemáticas' }],
      answers: { a: 'x-' + (uid ?? 'demo') },
      correctCount: 1,
      percentage: 100,
      totalQuestions: 1,
      completedAt: new Date().toISOString(),
    },
    captureAttemptOrigin(kind)
  );
  await flush();
  expect(saved).not.toBeNull();
  return saved!;
}

/** Ordinary sign-out of the current account, then sign-in of `uid` on the same browser. */
function switchTo(uid: string) {
  setAttemptIdentity(null);
  setActiveStreakUserId(null);
  setAttemptIdentity(uid);
  setActiveStreakUserId(uid);
}

const answersOf = (records: unknown[]) => records.map((r) => (r as { answers?: unknown }).answers);

beforeEach(() => {
  streakRead.gate = null;
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
});

afterEach(() => {
  localStorage.clear();
});

describe.each<AttemptHistoryKind>(['full-exam', 'practice'])('%s · historial terminado de A tras un cierre ordinario', (kind) => {
  it('B no ve el intento de A en historial, detalle, lista, vista de progreso, progreso local ni exportación', async () => {
    const saved = await saveAs(A, kind);
    switchTo(B);

    expect(await getMergedAttemptHistory(B, 'all')).toEqual([]);
    expect(await getExamById(String(saved.id), B)).toBeNull();
    expect(await getUserExamsList(B)).toEqual([]);
    expect((await loadProgressViewState(B)).attemptHistory).toEqual([]);
    expect(getProgress().totalAttempts).toBe(0);
    expect(updateProgress().totalAttempts).toBe(0);

    const exported = buildUserResultsExport();
    expect(exported.practices).toEqual([]);
    expect(exported.exams).toEqual([]);
    expect(exported.progress?.totalAttempts ?? 0).toBe(0);
    expect(JSON.stringify(exported)).not.toContain('x-' + A);
  });

  it('control: A vuelve a entrar y recupera su propio intento', async () => {
    const saved = await saveAs(A, kind);
    switchTo(B);
    switchTo(A);
    expect(answersOf(await getMergedAttemptHistory(A, 'all'))).toEqual([{ a: 'x-' + A }]);
    expect(await getExamById(String(saved.id), A)).toMatchObject({ id: saved.id });
    expect(answersOf([...buildUserResultsExport().practices, ...buildUserResultsExport().exams])).toEqual([
      { a: 'x-' + A },
    ]);
  });
});

describe('migración demo al entrar B', () => {
  it('solo sube intentos de demo, nunca los de A, y no los vuelve a subir para otra cuenta', async () => {
    await saveAs(A);
    setAttemptIdentity(null);
    setActiveStreakUserId(null);
    const demo = await saveAs(null);
    localStorage.setItem('demoMode', 'true');
    localStorage.setItem('icfes_demo_coins', '120');

    setAttemptIdentity(B);
    await migrateLocalAttemptsToSupabase(B);
    const inserted = vi.mocked(ExamSupabaseService.insertMigratedAttempt).mock.calls.map((c) => c[0]);
    expect(inserted.map((row) => row.user_id)).toEqual([B]);
    expect(inserted.map((row) => row.id)).toEqual(['migrated_' + B + '_' + demo.id]);
    expect(JSON.stringify(inserted)).not.toContain('x-' + A);

    // The demo attempt now belongs to B, the account that brought it in.
    expect(answersOf(await getMergedAttemptHistory(B, 'all'))).toEqual([{ a: 'x-demo' }]);

    vi.mocked(ExamSupabaseService.insertMigratedAttempt).mockClear();
    switchTo(C);
    await migrateLocalAttemptsToSupabase(C);
    expect(ExamSupabaseService.insertMigratedAttempt).not.toHaveBeenCalled();
  });

  it('el progreso agregado que se sube para B no incluye los intentos de A', async () => {
    await saveAs(A);
    setAttemptIdentity(null);
    setAttemptIdentity(B);
    await migrateAggregatedProgress(B);
    expect(ProgressSupabaseService.upsert).not.toHaveBeenCalled();
  });

  it('control: el progreso agregado de demo sí se sube para B', async () => {
    setAttemptIdentity(null);
    await saveAs(null);
    setAttemptIdentity(B);
    await migrateAggregatedProgress(B);
    expect(ProgressSupabaseService.upsert).toHaveBeenCalledWith(B, expect.objectContaining({ totalAttempts: 1 }));
  });
});

describe('registros heredados sin dueño', () => {
  it('no se muestran, exportan ni migran para ninguna cuenta, y siguen en el dispositivo', async () => {
    const legacy = [{ id: 7, type: 'practice', answers: { a: 'heredado' }, questions: [], date: '2026-01-01' }];
    localStorage.setItem('icfes_practice', JSON.stringify(legacy));
    localStorage.setItem('demoMode', 'true');
    setAttemptIdentity(B);

    expect(await getMergedAttemptHistory(B, 'all')).toEqual([]);
    expect(await getExamById('7', B)).toBeNull();
    expect(buildUserResultsExport().practices).toEqual([]);
    await migrateLocalAttemptsToSupabase(B);
    expect(ExamSupabaseService.insertMigratedAttempt).not.toHaveBeenCalled();
    expect(JSON.parse(localStorage.getItem('icfes_practice') ?? '[]')).toEqual(legacy);
  });
});

describe('logros tras guardar', () => {
  it('se calculan para la cuenta que guardó, aunque la clave de racha siga en otra cuenta', async () => {
    setAttemptIdentity(B);
    setActiveStreakUserId(A);
    savePractice(
      { id: 1, questions: [], answers: { a: 'x' }, correctCount: 0, percentage: 0, totalQuestions: 1 },
      captureAttemptOrigin('practice')
    );
    await flush();
    expect(vi.mocked(syncAchievementsFromGameplay).mock.calls.map((c) => c[0])).toEqual([B]);
  });
});

describe('logros con la racha remota en espera', () => {
  it('A guarda, se cambia a B mientras se lee la racha remota de A: no se piden logros ni progreso con los datos de B', async () => {
    switchTo(B);
    await saveAs(B);
    vi.mocked(syncAchievementsFromGameplay).mockClear();
    let release!: (value: null) => void;
    streakRead.gate = new Promise<null>((resolve) => {
      release = resolve;
    });
    switchTo(A);
    savePractice(
      { id: 1, questions: [], answers: { a: 'x' }, correctCount: 0, percentage: 0, totalQuestions: 1 },
      captureAttemptOrigin('practice')
    );
    switchTo(B);
    release(null);
    await flush();
    expect(syncAchievementsFromGameplay).not.toHaveBeenCalled();
    expect(localStorage.getItem('icfes_progress') ?? '').not.toContain('"ownerId":"' + A + '"');
  });
});
