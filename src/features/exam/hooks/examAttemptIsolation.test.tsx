import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ExamGradingError, fetchGradedExamResults } from '@/features/exam/services/examGradingClient';
import type { GradedExamAnswer } from '@/features/exam/services/examGradingServer';
import { readExamQuestionsSessionCache } from '@/features/exam/services/examQuestionsSessionCache';
import type { ExamQuestionDifficulty } from '@/features/exam/data/phaseSkipDifficulty';
import { savePendingFullExamConfig } from '@/features/exam/utils/fullExamConfigStorage';
import { loadPracticeSession, savePracticeSession } from '@/features/exam/utils/practiceSessionStorage';
import { useFullExam } from '@/features/exam/hooks/useFullExam';
import { fetchSignedExamTimer, type ExamTimerIssue } from '@/features/exam/services/examTimerClient';
import { usePracticeExam } from '@/features/exam/hooks/usePracticeExam';
import { syncSavedAttempt } from '@/services/persistence/examPersistence';
import { recordStreakToday, setActiveStreakUserId } from '@/services/streak/streakService';
import { getStoredExams, getStoredPractices } from '@/storage/progressAttemptRead';
import { clearAllData } from '@/storage/progressMaintenance';
import { setAttemptIdentity } from '@/storage/attemptOrigin';

const params = { area: 'matematicas' };
let searchParams = new URLSearchParams('etapa=facil');
let auth: { user: { uid: string } | null } = { user: null };
const router = { push: vi.fn(), replace: vi.fn() };

vi.mock('@/config/supabase', () => ({ supabase: null }));
vi.mock('next/navigation', () => ({
  useParams: () => params,
  useSearchParams: () => searchParams,
  useRouter: () => router,
}));
vi.mock('@/features/auth/context/AuthContext', () => ({ useAuth: () => auth }));
vi.mock('@/utils/apiClientAuth', () => ({ getApiAuthHeaders: vi.fn(async () => ({})) }));
vi.mock('@/lib/monitoring/examSentry', () => ({ captureExamRunnerError: vi.fn() }));
vi.mock('@/features/exam/services/examTimerClient', () => ({
  fetchSignedExamTimer: vi.fn(async () => ({ endsAt: Date.now() + 60_000, timerToken: 'token' })),
}));
vi.mock('@/features/exam/services/examGradingClient', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/features/exam/services/examGradingClient')>()),
  fetchGradedExamResults: vi.fn(),
}));
// Real local history and origin checks; only the remote side effects are stubbed.
vi.mock('@/services/persistence', () => import('@/storage/progressAttemptStorage'));
vi.mock('@/services/persistence/examPersistence', () => ({ syncSavedAttempt: vi.fn(async () => {}) }));
vi.mock('@/storage/progressCompute', () => ({ updateProgress: vi.fn() }));
vi.mock('@/storage/progressAchievementSync', () => ({ syncAchievementsAfterGameplay: vi.fn() }));
vi.mock('@/services/streak/streakService', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/services/streak/streakService')>()),
  recordStreakToday: vi.fn(async () => {}),
}));

const MATH = 'matematicas';
const EASY: ExamQuestionDifficulty = 'básico';
const HARD: ExamQuestionDifficulty = 'avanzado';
const config = { numQuestions: 1, useTimer: true, timePerQuestion: 1 };

type PracticeHook = ReturnType<typeof usePracticeExam>;
type FullHook = ReturnType<typeof useFullExam>;
let practice: PracticeHook;
let full: FullHook;
let root: Root | null = null;
let published = 'a';
let pendingGet: Deferred<Response> | null = null;
const questionRequests: string[] = [];

type Deferred<T> = { promise: Promise<T>; resolve: (value: T) => void; reject: (error: unknown) => void };
function deferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const question = (id: string) => ({ id, text: id, options: [] });
const questionsResponse = (id: string) => new Response(JSON.stringify({ questions: [question(id)] }), { status: 200 });
const graded = (id: string) =>
  [{ questionId: id, text: id, options: ['x', 'y'], correctAnswer: 'x', correct: true, userAnswer: 'x' }] as unknown as GradedExamAnswer[];

const grades: Deferred<{ results: GradedExamAnswer[] }>[] = [];
const gradedAnswers = () => vi.mocked(fetchGradedExamResults).mock.calls.map(([answers]) => answers);

const capturePractice = (result: PracticeHook) => {
  practice = result;
};
const captureFull = (result: FullHook) => {
  full = result;
};
function PracticeProbe({ onRender }: { onRender: (result: PracticeHook) => void }) {
  onRender(usePracticeExam());
  return null;
}
function FullProbe({ onRender }: { onRender: (result: FullHook) => void }) {
  onRender(useFullExam());
  return null;
}
const probe = (mode: Mode) =>
  mode === 'completo' ? <FullProbe onRender={captureFull} /> : <PracticeProbe onRender={capturePractice} />;

const tick = (ms = 0) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
async function mount(mode: Mode) {
  if (mode === 'completo') savePendingFullExamConfig(config);
  root = createRoot(document.createElement('div'));
  await act(async () => root!.render(probe(mode)));
  await tick();
}
async function rerender(mode: Mode) {
  await act(async () => root!.render(probe(mode)));
  await tick();
}
function unmount() {
  if (!root) return;
  const current = root;
  root = null;
  act(() => current.unmount());
}
const saved = () => [...getStoredExams(), ...getStoredPractices()] as Array<{ practiceArea?: string; answers?: unknown }>;
const cachedIds = (difficulty: ExamQuestionDifficulty = EASY) =>
  readExamQuestionsSessionCache(MATH, 50, difficulty)?.map((q) => q.id) ?? null;
/** Like the auth provider: the session identity is published before the view sees the account. */
const switchAccount = (uid: string | null) => {
  setAttemptIdentity(uid);
  auth = { user: uid ? { uid } : null };
  setActiveStreakUserId(uid);
};
const seedSession = (difficulty: ExamQuestionDifficulty, id: string, msLeft: number) =>
  savePracticeSession({
    state: 'in_progress',
    areaSlug: MATH,
    difficulty,
    examConfig: config,
    questions: [question(id)],
    answers: { [id]: 'x' },
    timerEndsAt: Date.now() + msLeft,
    timerToken: null,
    ownerId: 'usuario-A',
  });

type Mode = 'completo' | 'práctica';
const hookOf = (mode: Mode) => (mode === 'completo' ? full : practice);

/** Mounts, starts, answers and submits; the grading POST stays pending. */
async function submitPending(mode: Mode) {
  await mount(mode);
  if (mode === 'práctica') await act(async () => practice.handleExamStart(config));
  act(() => hookOf(mode).handleAnswer('a', 'x'));
  act(() => hookOf(mode).setShowResults(true));
  await tick();
  expect(fetchGradedExamResults).toHaveBeenCalledTimes(1);
}

async function resolveGrade(index: number, id: string) {
  await act(async () => grades[index].resolve({ results: graded(id) }));
  await vi.dynamicImportSettled();
  await tick();
}
async function rejectGrade(index: number, status: number) {
  await act(async () => grades[index].reject(new ExamGradingError('Fallo ' + status, status)));
  await tick();
}

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  vi.useFakeTimers();
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  searchParams = new URLSearchParams('etapa=facil');
  published = 'a';
  pendingGet = null;
  questionRequests.length = 0;
  grades.length = 0;
  switchAccount('usuario-A');
  vi.mocked(fetchGradedExamResults).mockImplementation(() => {
    const grade = deferred<{ results: GradedExamAnswer[] }>();
    grades.push(grade);
    return grade.promise;
  });
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      questionRequests.push(decodeURIComponent(url));
      if (pendingGet) {
        const gate = pendingGet;
        pendingGet = null;
        return gate.promise;
      }
      return questionsResponse(published);
    })
  );
});

afterEach(() => {
  unmount();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe.each<Mode>(['completo', 'práctica'])('%s · 200 tardío ligado a la cuenta, la sesión y el historial', (mode) => {
  it('misma sesión tras salir: se guarda una vez para A', async () => {
    await submitPending(mode);
    unmount();
    await resolveGrade(0, 'a');

    expect(saved()).toHaveLength(1);
    expect(recordStreakToday).toHaveBeenCalledExactlyOnceWith('usuario-A');
    expect(syncSavedAttempt).toHaveBeenCalledExactlyOnceWith('usuario-A', expect.anything());
  });

  it('solo cambia la clave de racha (ausente y luego A): la entrega de A se conserva', async () => {
    await submitPending(mode);
    setActiveStreakUserId(null);
    setActiveStreakUserId('usuario-A');
    await resolveGrade(0, 'a');

    expect(hookOf(mode).results).toHaveLength(1);
    expect(saved()).toHaveLength(1);
    expect(syncSavedAttempt).toHaveBeenCalledExactlyOnceWith('usuario-A', expect.anything());
  });

  it('cambio de cuenta tras salir: no se guarda ni se sincroniza para B', async () => {
    await submitPending(mode);
    unmount();
    switchAccount('usuario-B');
    await resolveGrade(0, 'a');

    expect(saved()).toHaveLength(0);
    expect(recordStreakToday).not.toHaveBeenCalled();
    expect(syncSavedAttempt).not.toHaveBeenCalled();
  });

  it('cambio de cuenta sin desmontar: B no ve ni recibe el resultado de A', async () => {
    await submitPending(mode);
    switchAccount('usuario-B');
    await rerender(mode);
    await resolveGrade(0, 'a');

    expect(hookOf(mode).results).toHaveLength(0);
    expect(saved()).toHaveLength(0);
    expect(syncSavedAttempt).not.toHaveBeenCalled();
  });

  it('cierre de sesión: no se guarda como demo', async () => {
    await submitPending(mode);
    unmount();
    switchAccount(null);
    await resolveGrade(0, 'a');

    expect(saved()).toHaveLength(0);
    expect(recordStreakToday).not.toHaveBeenCalled();
  });

  it('cierre de sesión y nuevo inicio con la misma cuenta: la sesión de origen ya terminó', async () => {
    await submitPending(mode);
    unmount();
    switchAccount(null);
    switchAccount('usuario-A');
    await resolveGrade(0, 'a');

    expect(saved()).toHaveLength(0);
    expect(syncSavedAttempt).not.toHaveBeenCalled();
  });

  it('borrado del historial: la respuesta tardía no vuelve a escribir', async () => {
    await submitPending(mode);
    unmount();
    clearAllData();
    await resolveGrade(0, 'a');

    expect(saved()).toHaveLength(0);
    expect(syncSavedAttempt).not.toHaveBeenCalled();
  });

  it('borrado del historial con la página abierta: se muestra el resultado pero no se guarda', async () => {
    await submitPending(mode);
    clearAllData();
    await resolveGrade(0, 'a');

    expect(hookOf(mode).results).toHaveLength(1);
    expect(saved()).toHaveLength(0);
  });
});

describe('práctica · hidratación aislada por área y dificultad', () => {
  /** A (fácil) queda con el POST pendiente y la misma instancia pasa a la etapa difícil. */
  async function switchToHardWithPendingA() {
    await submitPending('práctica');
    searchParams = new URLSearchParams('etapa=dificil');
    published = 'b';
    await rerender('práctica');
  }

  it('B activa: conserva su copia, muestra B y califica solo las respuestas de B', async () => {
    seedSession(HARD, 'b', 40_000);
    await switchToHardWithPendingA();

    expect(loadPracticeSession(MATH, HARD)).not.toBeNull();
    expect(practice.questions.map((q) => q.id)).toEqual(['b']);
    expect(practice.showResults).toBe(false);

    await resolveGrade(0, 'a');
    expect(practice.results).toHaveLength(0);
    expect(practice.showResults).toBe(false);
    // A sigue guardándose como si se hubiera salido de la página.
    expect(saved().map((s) => s.practiceArea)).toEqual([MATH]);
    expect(saved()[0].answers).toEqual({ a: 'x' });
    expect(loadPracticeSession(MATH, HARD)).not.toBeNull();

    act(() => practice.setShowResults(true));
    await tick();
    expect(gradedAnswers()).toEqual([{ a: 'x' }, { b: 'x' }]);
    await resolveGrade(1, 'b');
    expect(practice.results.map((r) => r.question.id)).toEqual(['b']);
    expect(saved()).toHaveLength(2);
  });

  it('B vencida: se califica B con sus respuestas y no aparece el resultado de A', async () => {
    seedSession(HARD, 'b', -1_000);
    await switchToHardWithPendingA();

    expect(gradedAnswers()).toEqual([{ a: 'x' }, { b: 'x' }]);
    await resolveGrade(0, 'a');
    expect(practice.results).toHaveLength(0);

    await resolveGrade(1, 'b');
    expect(practice.questions.map((q) => q.id)).toEqual(['b']);
    expect(practice.results.map((r) => r.question.id)).toEqual(['b']);
  });

  it('B sin sesión previa: muestra la configuración y el error de A no aparece', async () => {
    await switchToHardWithPendingA();

    expect(practice.examConfig).toBeNull();
    await rejectGrade(0, 409);
    expect(practice.gradingError).toBeNull();
    expect(practice.examConfig).toBeNull();
    expect(gradedAnswers()).toEqual([{ a: 'x' }]);
    // El 409 de A invalida la clave de A, no la de B.
    expect(cachedIds(EASY)).toBeNull();
    expect(cachedIds(HARD)).toEqual(['b']);
  });

  it('B sin sesión previa e inicio nuevo antes del 200 de A: cada intento guarda lo suyo', async () => {
    await switchToHardWithPendingA();
    await act(async () => practice.handleExamStart(config));
    await resolveGrade(0, 'a');
    expect(practice.results).toHaveLength(0);
    expect(practice.questions.map((q) => q.id)).toEqual(['b']);

    act(() => practice.handleAnswer('b', 'x'));
    act(() => practice.setShowResults(true));
    await tick();
    await resolveGrade(1, 'b');
    expect(practice.results.map((r) => r.question.id)).toEqual(['b']);
    expect(saved().map((s) => s.answers)).toEqual([{ a: 'x' }, { b: 'x' }]);
  });
});

describe('práctica · la pregunta retirada no vuelve tras un 409', () => {
  it('salir sin pulsar «Reintentar»: la clave de origen ya se invalidó', async () => {
    await submitPending('práctica');
    published = 'b';
    await rejectGrade(0, 409);
    expect(practice.gradingErrorStatus).toBe(409);
    // La configuración abierta ya pidió la lista vigente tras el 409.
    expect(cachedIds()).toEqual(['b']);
    unmount();

    await mount('práctica');
    expect(questionRequests).toHaveLength(2);
    expect(practice.allQuestions.map((q) => q.id)).toEqual(['b']);
  });

  it('el 409 llega después de salir: también se invalida', async () => {
    await submitPending('práctica');
    published = 'b';
    unmount();
    await rejectGrade(0, 409);
    expect(cachedIds()).toBeNull();

    await mount('práctica');
    expect(practice.allQuestions.map((q) => q.id)).toEqual(['b']);
  });

  it('un GET anterior que termina después de la recarga no vuelve a llenar la caché', async () => {
    seedSession(EASY, 'a', 40_000);
    const slowGet = deferred<Response>();
    pendingGet = slowGet;
    await mount('práctica');
    act(() => practice.setShowResults(true));
    await tick();
    published = 'b';
    await rejectGrade(0, 409);

    act(() => practice.startFreshAttempt());
    await tick();
    expect(cachedIds()).toEqual(['b']);

    await act(async () => slowGet.resolve(questionsResponse('a')));
    await tick();
    expect(cachedIds()).toEqual(['b']);
    expect(practice.allQuestions.map((q) => q.id)).toEqual(['b']);
  });

  it('503 no invalida la caché y «Reintentar» sigue sin otro GET', async () => {
    await submitPending('práctica');
    await rejectGrade(0, 503);
    expect(cachedIds()).toEqual(['a']);
    act(() => practice.resetExam());
    await tick();
    expect(questionRequests).toHaveLength(1);
  });
});

describe('práctica · volver a la misma etapa antes de que llegue el 409', () => {
  it('lista ya leída por la configuración: se descarta y se inicia con la vigente', async () => {
    await submitPending('práctica');
    unmount();
    await mount('práctica');
    expect(practice.allQuestions.map((q) => q.id)).toEqual(['a']);

    published = 'b';
    await rejectGrade(0, 409);
    expect(practice.allQuestions.map((q) => q.id)).toEqual(['b']);

    await act(async () => practice.handleExamStart(config));
    expect(practice.questions.map((q) => q.id)).toEqual(['b']);
    expect(loadPracticeSession(MATH, EASY)?.questions.map((q) => q.id)).toEqual(['b']);
  });

  it('GET de la configuración que termina después del 409: su lista no se usa ni se guarda en caché', async () => {
    await submitPending('práctica');
    unmount();
    sessionStorage.clear();
    const slowGet = deferred<Response>();
    pendingGet = slowGet;
    await mount('práctica');

    published = 'b';
    await rejectGrade(0, 409);
    await act(async () => slowGet.resolve(questionsResponse('a')));
    await tick();

    expect(practice.allQuestions.map((q) => q.id)).toEqual(['b']);
    expect(cachedIds()).toEqual(['b']);
    await act(async () => practice.handleExamStart(config));
    expect(practice.questions.map((q) => q.id)).toEqual(['b']);
  });
});

describe('práctica · un solo inicio a la vez', () => {
  type Issued = ExamTimerIssue;
  const issue = (timerToken: string): Issued => ({
    timerToken,
    startedAt: Date.now(),
    endsAt: Date.now() + 60_000,
    questionCount: 1,
    attemptType: 'practice',
  });

  it('doble clic en «Comenzar simulacro»: el segundo inicio se ignora y la entrega se guarda', async () => {
    const first = deferred<Issued>();
    vi.mocked(fetchSignedExamTimer).mockReturnValueOnce(first.promise);
    await mount('práctica');

    let starts!: Promise<void>[];
    act(() => {
      starts = [practice.handleExamStart(config), practice.handleExamStart(config)];
    });
    await act(async () => first.resolve(issue('primero')));
    await act(async () => void (await Promise.all(starts)));
    expect(fetchSignedExamTimer).toHaveBeenCalledTimes(1);

    act(() => practice.handleAnswer('a', 'x'));
    act(() => practice.setShowResults(true));
    await tick();
    await resolveGrade(0, 'a');

    expect(gradedAnswers()).toEqual([{ a: 'x' }]);
    expect(practice.results).toHaveLength(1);
    expect(saved().map((s) => s.answers)).toEqual([{ a: 'x' }]);
  });

  it('temporizador superado por abandonar antes de recibirlo: no inicia ni repone la copia', async () => {
    const first = deferred<Issued>();
    vi.mocked(fetchSignedExamTimer).mockReturnValueOnce(first.promise);
    await mount('práctica');

    let start!: Promise<void>;
    act(() => {
      start = practice.handleExamStart(config);
    });
    act(() => practice.resetExam());
    await act(async () => first.resolve(issue('tarde')));
    await act(async () => void (await start));

    expect(practice.examConfig).toBeNull();
    expect(loadPracticeSession(MATH, EASY)).toBeNull();
  });

  it('un inicio que falla deja volver a intentarlo', async () => {
    vi.mocked(fetchSignedExamTimer).mockRejectedValueOnce(new Error('sin reloj'));
    await mount('práctica');
    await act(async () => practice.handleExamStart(config));
    expect(practice.startError).toBe('sin reloj');

    await act(async () => practice.handleExamStart(config));
    expect(practice.examConfig).not.toBeNull();
    expect(practice.startError).toBeNull();
  });
});
