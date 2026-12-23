/**
 * Ownership of exam attempts against the real auth provider (Supabase mocked).
 * The auth account and the streak marker are updated at different moments here, as in production:
 * attempts must follow the authenticated session, never the streak marker.
 */
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth } from '@/features/auth/context/AuthContext';
import ProtectedPage from '@/components/ProtectedPage';
import { useUiSessionStore } from '@/store/uiSessionStore';
import { SettingsAccountPanel } from '@/features/user/components/settings/SettingsAccountPanel';
import { SettingsDeleteModal } from '@/features/user/components/settings/SettingsDeleteModal';
import { useUserSettingsAccountHandlers } from '@/features/user/hooks/useUserSettingsAccountHandlers';
import { FullExamPage } from '@/features/exam/pages/FullExamPage';
import { PracticePage } from '@/features/exam/pages/PracticePage';
import { savePendingFullExamConfig } from '@/features/exam/utils/fullExamConfigStorage';
import { loadPracticeSession, savePracticeSession } from '@/features/exam/utils/practiceSessionStorage';
import { getStoredExams, getStoredPractices } from '@/storage/progressAttemptRead';
import { getActiveStreakUserId, recordStreakToday } from '@/services/streak/streakService';
import { loadLocalStreakState } from '@/services/streak/streakLocalStorage';
import { syncAttemptToSupabase } from '@/services/exam/examSyncService';
import type { ExamConfig } from '@/features/exam/types';
import type { ExamQuestionPublic } from '@/features/exam/types/question';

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

type Mode = 'completo' | 'práctica';
type FakeSession = { user: { id: string; user_metadata: Record<string, unknown> }; access_token: string } | null;
type SettingsState = Parameters<typeof useUserSettingsAccountHandlers>[0];

const A = 'cuenta-A';
const B = 'cuenta-B';
const AREA = 'matematicas';
const LEVEL = 'básico';
const cfg: ExamConfig = { numQuestions: 1, useTimer: true, timePerQuestion: 1 };
const question = { id: 'a', text: 'a', options: ['x', 'y'] } as unknown as ExamQuestionPublic;
const gradedA = { ...question, questionId: 'a', userAnswer: 'x', correctAnswer: 'x', correct: true };

const h = vi.hoisted(() => ({
  uid: null as string | null,
  listener: null as null | ((event: string, session: unknown) => Promise<void> | void),
  initial: null as null | { promise: Promise<unknown> },
  migration: null as null | { promise: Promise<void> },
  steps: [] as string[],
  reset1: null as null | { promise: Promise<unknown> },
  reset2: null as null | { promise: Promise<unknown> },
  settingsCtx: null as unknown,
}));
const router = { replace: vi.fn(), push: vi.fn() };
const params = { area: AREA };
const query = new URLSearchParams('etapa=facil');
const session = (id: string | null): FakeSession =>
  id ? { user: { id, user_metadata: {} }, access_token: 'local-' + id } : null;

vi.mock('next/navigation', () => ({ useRouter: () => router, useParams: () => params, useSearchParams: () => query }));
vi.mock('@/features/auth/utils/isSupabaseAuthConfigured', () => ({ isSupabaseAuthConfigured: () => true }));
vi.mock('@/config/supabase', () => ({
  supabase: {
    auth: {
      getSession: async () => {
        if (h.initial) {
          const wait = h.initial;
          h.initial = null;
          return wait.promise;
        }
        const id = h.uid;
        return { data: { session: id ? { user: { id, user_metadata: {} }, access_token: 'local-' + id } : null } };
      },
      onAuthStateChange(fn: (event: string, session: unknown) => Promise<void> | void) {
        h.listener = fn;
        return { data: { subscription: { unsubscribe() {} } } };
      },
      signOut: async () => {
        h.uid = null;
        await h.listener?.('SIGNED_OUT', null);
      },
    },
  },
}));
vi.mock('@/features/user/context/UserSettingsContext', () => ({ useUserSettingsContext: () => h.settingsCtx }));
vi.mock('@/services/streak', async (orig) => ({
  ...(await orig<typeof import('@/services/streak')>()),
  mergeDemoStreakIntoUser: async () => {},
}));
vi.mock('@/services/studyTime', () => ({
  mergeDemoStudyTimeIntoUser: async (id: string) => {
    h.steps.push('migración ' + id);
    if (h.migration) await h.migration.promise;
  },
}));
vi.mock('@/services/achievements/achievementProgressService', () => ({ reconcileAchievementsWithoutRewards: vi.fn() }));
vi.mock('@/services/demo/migrateLocalAttemptsToSupabase', () => ({ migrateLocalAttemptsToSupabase: vi.fn() }));
vi.mock('@/features/lectura/services/lecturaReadPersistence', () => ({ mergeLecturaReadDemoIntoUser: vi.fn() }));
vi.mock('@/services/learning', () => ({ pushLearningProgressToRemote: vi.fn() }));
vi.mock('@/services/demo/mergeDemoMigrationSteps', () => ({
  migrateSkillLevel: vi.fn(),
  migrateGamificationBalances: vi.fn(),
  migrateAggregatedProgress: vi.fn(),
}));
vi.mock('@/services/referrals/applyStoredReferral', () => ({ applyStoredReferralIfNeeded: vi.fn() }));
vi.mock('@/services/supabase/UserSupabaseService', () => ({ default: { getByUserId: async () => ({ id: h.uid }) } }));
vi.mock('@/services/persistence/supabaseConfigured', () => ({ isSupabaseConfigured: () => true }));
vi.mock('@/services/supabase/ProgressSupabaseService', () => ({
  default: {
    getByUserId: async () => null,
    upsert: async (id: string) => {
      h.steps.push('progreso ' + id);
      return h.reset1?.promise;
    },
  },
}));
vi.mock('@/services/supabase/ExamSupabaseService', () => ({
  default: {
    resetUserExams: async (id: string) => {
      h.steps.push('exámenes ' + id);
      return h.reset2?.promise;
    },
  },
}));
vi.mock('@/services/exam/examSyncService', () => ({
  fetchRemoteAttempts: async () => [],
  mergeAttemptHistories: () => [],
  syncAttemptToSupabase: vi.fn(async () => {}),
  rebuildUserProgress: async (id: string) => {
    h.steps.push('reconstrucción ' + id);
  },
}));
vi.mock('@/services/supabase/GamificationSupabaseService', () => ({
  default: { getStreak: async () => null, updateStreak: async () => {} },
}));
vi.mock('@/services/persistence/streakShieldPersistence', () => ({
  getStreakShieldCount: async () => 0,
  consumeStreakShields: vi.fn(),
}));
vi.mock('@/services/streak/streakService', async (orig) => {
  const real = await orig<typeof import('@/services/streak/streakService')>();
  return { ...real, recordStreakToday: vi.fn(real.recordStreakToday) };
});
vi.mock('@/storage/progressCompute', () => ({ updateProgress: vi.fn() }));
vi.mock('@/storage/progressAchievementSync', () => ({ syncAchievementsAfterGameplay: vi.fn() }));
vi.mock('@/services/persistence', async () => ({
  ...(await import('@/storage/progressAttemptStorage')),
  ...(await import('@/services/persistence/examPersistence')),
  ...(await import('@/services/persistence/progressPersistence')),
  ...(await import('@/services/demo/mergeDemoIntoUser')),
  getAggregatedUserData: async () => ({}),
}));
vi.mock('@/features/user/utils/exportUserResults', () => ({ downloadUserResultsExport: vi.fn() }));
vi.mock('@/services/support/supportRequestService', () => ({ submitSupportRequest: vi.fn() }));
vi.mock('@/components/SignInRequiredBlock', () => ({ default: () => <p>Acceso restringido</p> }));
vi.mock('@/shared/components/LoadingState', () => ({ LoadingState: ({ label }: { label: string }) => <p>{label}</p> }));
vi.mock('@/utils/apiClientAuth', () => ({ getApiAuthHeaders: async () => ({}) }));
vi.mock('@/features/exam/services/examTimerClient', () => ({
  fetchSignedExamTimer: async () => ({ endsAt: Date.now() + 60_000, timerToken: 'reloj-local' }),
}));
vi.mock('@/lib/monitoring/examSentry', () => ({ captureExamRunnerError: vi.fn() }));
vi.mock('@/features/exam/components', () => ({
  ExamConfigModal: ({ onStart }: { onStart: (config: ExamConfig) => void }) => (
    <button onClick={() => onStart({ numQuestions: 1, useTimer: true, timePerQuestion: 1 })}>Iniciar</button>
  ),
}));
vi.mock('@/features/learning/components/routeTo500/RouteTo500ContextBanner', () => ({
  RouteTo500ContextBanner: () => null,
}));
vi.mock('@/shared/components/BreadcrumbNav', () => ({ BreadcrumbNav: () => null }));
vi.mock('@/shared/components/PageSkeletons', () => ({
  ExamPageSkeleton: () => <p>Cargando</p>,
  GradingSkeleton: () => <p>Calificando</p>,
}));

type ActiveProps = {
  questions: ExamQuestionPublic[];
  answers: Record<string, string>;
  onAnswer: (id: string, answer: string) => void;
  onFinish: () => void;
};
function Active({ questions, answers, onAnswer, onFinish }: ActiveProps) {
  const id = questions[0]?.id ?? '-';
  return (
    <div>
      {id}={answers[id] ?? '-'}
      <button onClick={() => onAnswer(id, 'x')}>Responder</button>
      <button onClick={onFinish}>Entregar</button>
    </div>
  );
}
function Results({ results }: { results: Array<{ question: { id: string } }> }) {
  return <p>calificada {results[0]?.question.id}</p>;
}
vi.mock('@/features/exam/components/practice/PracticeActiveView', () => ({
  PracticeActiveView: (props: ActiveProps) => <Active {...props} />,
}));
vi.mock('@/features/exam/components/fullExam/FullExamActiveView', () => ({
  FullExamActiveView: (props: ActiveProps) => <Active {...props} />,
}));
vi.mock('@/features/exam/components/practice/PracticeResultsView', () => ({
  PracticeResultsView: (props: { results: Array<{ question: { id: string } }> }) => <Results {...props} />,
}));
vi.mock('@/features/exam/components/fullExam/FullExamResultsView', () => ({
  FullExamResultsView: (props: { results: Array<{ question: { id: string } }> }) => <Results {...props} />,
}));

let root: Root;
let div: HTMLDivElement;
let auth: ReturnType<typeof useAuth>;
let report: ReturnType<typeof vi.fn>;
let bodies: Array<{ answers: Record<string, string> }>;
let gradeAuth: string[];
let gates: Deferred<Response>[];

const captureAuth = (value: ReturnType<typeof useAuth>) => {
  auth = value;
};
const captureSettings = (handlers: ReturnType<typeof useUserSettingsAccountHandlers>, state: SettingsState) => {
  h.settingsCtx = { ...state, ...handlers };
};
function Inspector({ onRender }: { onRender: typeof captureAuth }) {
  onRender(useAuth());
  return null;
}
function Settings({ onRender }: { onRender: typeof captureSettings }) {
  const [deleteMode, setDeleteMode] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState('');
  const [loading, setLoading] = useState(false);
  const state = {
    deleteMode,
    setDeleteMode,
    showDeleteModal,
    setShowDeleteModal,
    deleteConfirmation,
    setDeleteConfirmation,
    loading,
    setLoading,
    showMessage: report,
  } as unknown as SettingsState;
  onRender(useUserSettingsAccountHandlers(state), state);
  return (
    <>
      <SettingsAccountPanel />
      <SettingsDeleteModal />
    </>
  );
}

const tick = async (ms = 0) => {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
};
async function go(view: Mode | 'ajustes' | null) {
  const page =
    view === 'práctica' ? (
      <PracticePage />
    ) : view === 'completo' ? (
      <FullExamPage />
    ) : view === 'ajustes' ? (
      <Settings onRender={captureSettings} />
    ) : null;
  await act(async () =>
    root.render(
      <AuthProvider>
        <Inspector onRender={captureAuth} />
        {page ? <ProtectedPage>{page}</ProtectedPage> : null}
      </AuthProvider>
    )
  );
  await tick();
}
const findButton = (label: string) => [...div.querySelectorAll('button')].find((b) => b.textContent === label);
async function click(label: string) {
  const button = findButton(label);
  expect(button, 'falta ' + label + ' en ' + div.textContent).toBeTruthy();
  await act(async () => button!.click());
  await tick();
}
async function answer(mode: Mode) {
  if (mode === 'completo') savePendingFullExamConfig(cfg);
  await go(mode);
  if (mode === 'práctica') await click('Iniciar');
  await click('Responder');
}
async function submit(mode: Mode) {
  await answer(mode);
  await click('Entregar');
  expect(bodies.map((b) => b.answers)).toEqual([{ a: 'x' }]);
  expect(div.textContent).toBe('Calificando');
}
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
async function finish(status = 200, index = 0) {
  await act(async () => gates[index].resolve(json(status === 200 ? { results: [gradedA] } : { error: 'Fallo ' + status }, status)));
  await vi.dynamicImportSettled();
  await tick();
}
async function emit(event: string, id: string | null) {
  h.uid = id;
  await act(async () => {
    await h.listener?.(event, session(id));
  });
  await tick();
}
/** B (or A) signs in with demo data still being migrated: auth publishes the account first. */
async function migrationStart(id: string) {
  localStorage.setItem('icfes_demo_coins', '1');
  const gate = deferred<void>();
  h.migration = gate;
  h.uid = id;
  let pending: Promise<void> | void = undefined;
  await act(async () => {
    pending = h.listener?.('SIGNED_IN', session(id));
  });
  expect(h.steps).toContain('migración ' + id);
  expect(auth.user?.uid).toBe(id);
  expect(auth.loading).toBe(false);
  return async () => {
    await act(async () => {
      gate.resolve();
      await pending;
    });
    expect(getActiveStreakUserId()).toBe(id);
  };
}
async function confirmWipe() {
  await go('ajustes');
  await act(async () => (div.querySelector('[aria-label="Borrar mis Datos"]') as HTMLElement).click());
  const input = div.querySelector('[aria-label="Confirmación de borrado"]') as HTMLInputElement;
  await act(async () => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
    setter.call(input, 'BORRAR TODO');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await click('Confirmar');
  expect(h.steps).toEqual(['progreso ' + A]);
}
const wipeGates = () => {
  const r1 = deferred<unknown>();
  const r2 = deferred<unknown>();
  h.reset1 = r1;
  h.reset2 = r2;
  return { r1, r2 };
};
async function wipeAll() {
  const { r1, r2 } = wipeGates();
  await confirmWipe();
  await act(async () => r1.resolve({}));
  await tick();
  await act(async () => r2.resolve({ success: true }));
  await tick(1501);
  expect(report).toHaveBeenCalledWith('Todos tus datos han sido eliminados', 'success');
  // Only progress was erased: the account and its streak marker stay.
  expect(auth.user?.uid).toBe(A);
  expect(getActiveStreakUserId()).toBe(A);
  await go(null);
}

const observed = () => ({
  records: [...getStoredExams(), ...getStoredPractices()].map((t) => [(t as { type?: string }).type, (t as { answers?: unknown }).answers]),
  streak: vi.mocked(recordStreakToday).mock.calls.map((c) => c[0]),
  localStreak: [A, B, 'demo'].filter((k) => loadLocalStreakState(k).dates.length),
  sync: vi.mocked(syncAttemptToSupabase).mock.calls.map((c) => c[0]),
});
const nothingSaved = () => expect(observed()).toEqual({ records: [], streak: [], localStreak: [], sync: [] });
const savedOnceFor = (mode: Mode, owner: string) =>
  expect(observed()).toEqual({
    records: [[mode === 'completo' ? 'full-exam' : 'practice', { a: 'x' }]],
    streak: [owner],
    localStreak: [owner],
    sync: [owner],
  });

beforeEach(async () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  vi.useFakeTimers();
  vi.clearAllMocks();
  vi.stubGlobal('requestAnimationFrame', () => 1);
  vi.stubGlobal('cancelAnimationFrame', () => {});
  localStorage.clear();
  sessionStorage.clear();
  useUiSessionStore.getState().hydrateUiSession({ demoMode: false });
  div = document.createElement('div');
  root = createRoot(div);
  h.uid = A;
  h.steps = [];
  h.initial = null;
  h.migration = null;
  h.reset1 = null;
  h.reset2 = null;
  bodies = [];
  gradeAuth = [];
  gates = [];
  report = vi.fn();
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, options?: RequestInit) => {
      if (url.startsWith('/api/exam/questions/?')) return json({ questions: [question] });
      if (url === '/api/exam/grade/' && options?.method === 'POST') {
        bodies.push(JSON.parse(String(options.body)));
        gradeAuth.push(String((options.headers as Record<string, string>).Authorization));
        const gate = deferred<Response>();
        gates.push(gate);
        return gate.promise;
      }
      throw Error('Solicitud inesperada ' + url);
    })
  );
  await go(null);
  expect(auth.user?.uid).toBe(A);
  expect(getActiveStreakUserId()).toBe(A);
});

afterEach(() => {
  act(() => root.unmount());
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe.each<Mode>(['completo', 'práctica'])('%s · identidad del intento ligada a la sesión autenticada', (mode) => {
  it('misma cuenta y sesión: se guarda una vez para A, también tras salir y con otra notificación de A', async () => {
    await submit(mode);
    await go(null);
    await emit('SIGNED_IN', A);
    await finish();
    savedOnceFor(mode, A);
  });

  it('una entrega de B sigue siendo válida cuando termina su migración (la clave de racha pasa de ausente a B)', async () => {
    await act(async () => {
      await auth.logout();
    });
    const end = await migrationStart(B);
    expect(getActiveStreakUserId()).toBeNull();
    await submit(mode);
    expect(gradeAuth).toEqual(['Bearer local-' + B]);
    await end();
    await finish();
    savedOnceFor(mode, B);
    expect(div.textContent).toBe('calificada a');
  });

  it('cambio directo de A a B con la migración en curso: B no ve ni recibe el 200 de A', async () => {
    await submit(mode);
    const end = await migrationStart(B);
    // The streak marker still says A here; the attempt identity already says B.
    expect(getActiveStreakUserId()).toBe(A);
    await finish();
    expect(div.textContent).not.toContain('calificada');
    await end();
    nothingSaved();
  });

  for (const turn of ['sin cambios', 'misma cuenta notificada'] as const) {
    it('intento nuevo tras «Borrar mis Datos» · ' + turn + ': se guarda y sincroniza para A', async () => {
      await wipeAll();
      await submit(mode);
      expect(gradeAuth).toEqual(['Bearer local-' + A]);
      if (turn === 'misma cuenta notificada') await emit('SIGNED_IN', A);
      await finish();
      savedOnceFor(mode, A);
    });
  }

  it('intento nuevo tras «Borrar mis Datos» y cierre de sesión antes del 200: no reaparece como demo', async () => {
    await wipeAll();
    await submit(mode);
    await act(async () => {
      await auth.logout();
    });
    await finish();
    nothingSaved();
  });

  it('intento nuevo tras «Borrar mis Datos» con la clave de racha ausente y SIGNED_OUT remoto: se descarta', async () => {
    await wipeAll();
    localStorage.removeItem('icfes_active_streak_user');
    await submit(mode);
    await emit('SIGNED_OUT', null);
    await finish();
    nothingSaved();
  });

  it('cierre de sesión remoto con el POST pendiente: se descarta', async () => {
    await submit(mode);
    await go(null);
    await emit('SIGNED_OUT', null);
    await finish();
    nothingSaved();
  });

  it('la espera de la primera operación de «Borrar mis Datos» protege la entrega anterior', async () => {
    await submit(mode);
    const { r1, r2 } = wipeGates();
    await confirmWipe();
    await finish();
    nothingSaved();
    await act(async () => r1.resolve({}));
    await tick();
    await act(async () => r2.resolve({ success: true }));
    await tick(1501);
  });
});

describe('práctica · copia guardada ligada a su cuenta', () => {
  it('INITIAL_SESSION antes de getSession: la práctica vencida de A se envía y se guarda una vez', async () => {
    act(() => root.unmount());
    root = createRoot(div);
    localStorage.clear();
    savePracticeSession({
      state: 'in_progress',
      ownerId: A,
      areaSlug: AREA,
      difficulty: LEVEL,
      examConfig: cfg,
      questions: [question],
      answers: { a: 'x' },
      timerEndsAt: Date.now() - 400,
      timerToken: 'reloj-local',
    });
    const waiting = deferred<unknown>();
    h.initial = waiting;
    await go('práctica');
    expect(bodies).toHaveLength(0);
    await emit('INITIAL_SESSION', A);
    expect(bodies).toHaveLength(1);
    expect(getActiveStreakUserId()).toBeNull();
    await act(async () => waiting.resolve({ data: { session: session(A) } }));
    await tick();
    expect(getActiveStreakUserId()).toBe(A);
    await finish();
    savedOnceFor('práctica', A);
    expect(div.textContent).toBe('calificada a');
  });

  it('A respondió sin entregar y cerró sesión; B abre la misma etapa: no se restauran ni envían las respuestas de A', async () => {
    await answer('práctica');
    expect(loadPracticeSession(AREA, LEVEL)?.answers).toEqual({ a: 'x' });
    expect(loadPracticeSession(AREA, LEVEL)?.ownerId).toBe(A);
    await go(null);
    await act(async () => {
      await auth.logout();
    });
    await tick(61_000);
    await emit('SIGNED_IN', B);
    await go('práctica');
    await tick(61_000);
    expect(bodies).toHaveLength(0);
    expect(div.textContent).toContain('Iniciar');
    expect(div.textContent).not.toContain('a=x');
    nothingSaved();
  });

  it('copia sin dueño (formato anterior): no se restaura', async () => {
    savePracticeSession({
      state: 'in_progress',
      areaSlug: AREA,
      difficulty: LEVEL,
      examConfig: cfg,
      questions: [question],
      answers: { a: 'x' },
      timerEndsAt: Date.now() - 400,
      timerToken: 'reloj-local',
    });
    await go('práctica');
    await tick(1000);
    expect(bodies).toHaveLength(0);
    expect(div.textContent).toContain('Iniciar');
  });

  it('cambio directo de A a B con la página montada: sale de «Calificando» y muestra la configuración de B', async () => {
    await submit('práctica');
    await emit('SIGNED_IN', B);
    expect(div.textContent).toContain('Iniciar');
    await finish();
    expect(div.textContent).not.toContain('calificada');
    nothingSaved();
  });
});

describe('completo · reintento ligado a su cuenta', () => {
  it('A recibe 503 y se cambia a B con la página montada: B no puede reenviar las respuestas de A', async () => {
    await submit('completo');
    await finish(503);
    expect(findButton('Reintentar')).toBeTruthy();
    await emit('SIGNED_IN', B);
    expect(div.textContent).not.toContain('Calificando');
    expect(findButton('Reintentar')).toBeUndefined();
    expect(router.replace).toHaveBeenCalledWith('/simulacro-completo');
    expect(bodies).toHaveLength(1);
    expect(gradeAuth).toEqual(['Bearer local-' + A]);
    nothingSaved();
  });

  it('A recibe 503 y reintenta en la misma sesión: el segundo POST lleva sus respuestas y se guarda para A', async () => {
    await submit('completo');
    await finish(503);
    await click('Reintentar');
    expect(bodies.map((b) => b.answers)).toEqual([{ a: 'x' }, { a: 'x' }]);
    await finish(200, 1);
    savedOnceFor('completo', A);
  });

  it('cambio directo de A a B con el POST pendiente: sale de «Calificando» y el 200 de A no se muestra', async () => {
    await submit('completo');
    await emit('SIGNED_IN', B);
    expect(div.textContent).not.toContain('Calificando');
    await finish();
    expect(div.textContent).not.toContain('calificada');
    nothingSaved();
  });
});
