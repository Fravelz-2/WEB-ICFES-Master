import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ExamGradingError, fetchGradedExamResults } from '@/features/exam/services/examGradingClient';
import type { GradedExamAnswer } from '@/features/exam/services/examGradingServer';
import { savePractice } from '@/services/persistence';
import { usePracticeExam } from '@/features/exam/hooks/usePracticeExam';

const params = { area: 'matematicas' };
const searchParams = new URLSearchParams();
const auth = { user: null };

vi.mock('@/config/supabase', () => ({ supabase: null }));
vi.mock('next/navigation', () => ({ useParams: () => params, useSearchParams: () => searchParams }));
vi.mock('@/features/auth/context/AuthContext', () => ({ useAuth: () => auth }));
vi.mock('@/services/persistence', () => ({ savePractice: vi.fn() }));
vi.mock('@/lib/monitoring/examSentry', () => ({ captureExamRunnerError: vi.fn() }));
vi.mock('@/utils/apiClientAuth', () => ({ getApiAuthHeaders: vi.fn(async () => ({})) }));
vi.mock('@/features/exam/services/examTimerClient', () => ({
  fetchSignedExamTimer: vi.fn(async () => ({ endsAt: Date.now() + 60_000, timerToken: 'token' })),
}));
vi.mock('@/features/exam/services/examGradingClient', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/features/exam/services/examGradingClient')>()),
  fetchGradedExamResults: vi.fn(),
}));

type HookResult = ReturnType<typeof usePracticeExam>;
let hook: HookResult;
let root: Root;
/** Banco publicado que devuelve GET /api/exam/questions. */
let publishedIds: string[];
const questionRequests: string[] = [];

function Probe({ onRender }: { onRender: (result: HookResult) => void }) {
  onRender(usePracticeExam());
  return null;
}

const capture = (result: HookResult) => {
  hook = result;
};

function deferredGrade() {
  let resolve!: (value: { results: GradedExamAnswer[] }) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<{ results: GradedExamAnswer[] }>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  vi.mocked(fetchGradedExamResults).mockReturnValueOnce(promise);
  return { resolve, reject };
}

const graded = [
  { questionId: 'a', text: 'A', options: [], correctAnswer: 'x', correct: true, userAnswer: 'x' },
] as unknown as GradedExamAnswer[];
const config = { numQuestions: 1, useTimer: true, timePerQuestion: 1 };

const advance = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
const submit = () => act(() => hook.setShowResults(true));
const expireClock = () => advance(61_000);
const startAttempt = async () => {
  await act(async () => hook.handleExamStart(config));
  expect(hook.examConfig).not.toBeNull();
};

beforeEach(async () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  vi.useFakeTimers();
  sessionStorage.clear();
  localStorage.clear();
  publishedIds = ['a', 'b'];
  questionRequests.length = 0;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      questionRequests.push(url);
      const questions = publishedIds.map((id) => ({ id, text: id, options: [] }));
      return new Response(JSON.stringify({ questions }), { status: 200 });
    })
  );
  vi.mocked(fetchGradedExamResults).mockReset();
  vi.mocked(savePractice).mockReset();
  root = createRoot(document.createElement('div'));
  await act(async () => root.render(<Probe onRender={capture} />));
  await advance(0);
  expect(hook.loadingQuestions).toBe(false);
});

afterEach(() => {
  act(() => root.unmount());
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('usePracticeExam: una sola calificación por intento', () => {
  it('si el reloj vence con el POST en curso, el 409 tardío se muestra', async () => {
    await startAttempt();
    const grade = deferredGrade();
    submit();
    await expireClock();
    expect(hook.isFinished).toBe(true);

    await act(async () => grade.reject(new ExamGradingError('Inicia un intento nuevo.', 409)));

    expect(hook.gradingErrorStatus).toBe(409);
    expect(hook.gradingError).toBe('Inicia un intento nuevo.');
    expect(fetchGradedExamResults).toHaveBeenCalledTimes(1);
  });

  it('si el reloj vence con el POST en curso, el 200 tardío muestra y guarda el resultado', async () => {
    await startAttempt();
    const grade = deferredGrade();
    submit();
    await expireClock();

    await act(async () => grade.resolve({ results: graded }));

    expect(hook.results).toHaveLength(1);
    expect(savePractice).toHaveBeenCalledTimes(1);
    expect(fetchGradedExamResults).toHaveBeenCalledTimes(1);
  });

  it('si el 409 llega antes del vencimiento, no se reenvía al vencer', async () => {
    await startAttempt();
    const grade = deferredGrade();
    submit();
    await act(async () => grade.reject(new ExamGradingError('Inicia un intento nuevo.', 409)));
    expect(hook.gradingErrorStatus).toBe(409);

    await expireClock();

    expect(fetchGradedExamResults).toHaveBeenCalledTimes(1);
    expect(hook.gradingErrorStatus).toBe(409);
  });
});

describe('usePracticeExam: pregunta retirada tras un 409', () => {
  it('pide preguntas vigentes y la retirada no reaparece en el intento nuevo', async () => {
    await startAttempt();
    expect(hook.questions.map((q) => q.id)).toEqual(['a']);
    expect(questionRequests).toHaveLength(1);

    publishedIds = ['b'];
    const grade = deferredGrade();
    act(() => hook.handleAnswer('a', 'x'));
    submit();
    await act(async () => grade.reject(new ExamGradingError('Inicia un intento nuevo.', 409)));
    expect(hook.gradingErrorStatus).toBe(409);

    // El 409 ya retiró la lista de la configuración y pidió la vigente, sin esperar al botón.
    expect(hook.allQuestions.map((q) => q.id)).not.toContain('a');

    act(() => hook.startFreshAttempt());
    expect(hook.examConfig).toBeNull();
    expect(hook.allQuestions.map((q) => q.id)).not.toContain('a');

    await advance(0);
    // Una sola petición nueva: el botón no repite la que lanzó el 409.
    expect(questionRequests).toHaveLength(2);
    expect(hook.allQuestions.map((q) => q.id)).toEqual(['b']);

    await startAttempt();
    expect(hook.questions.map((q) => q.id)).toEqual(['b']);
    expect(hook.gradingError).toBeNull();
  });

  it('la caché de sesión no devuelve la lista con la pregunta retirada', async () => {
    await startAttempt();
    publishedIds = ['b'];
    const grade = deferredGrade();
    submit();
    await act(async () => grade.reject(new ExamGradingError('Inicia un intento nuevo.', 409)));
    act(() => hook.startFreshAttempt());
    await advance(0);

    // Una página nueva que lea la caché ya no ve la pregunta retirada.
    act(() => root.unmount());
    root = createRoot(document.createElement('div'));
    await act(async () => root.render(<Probe onRender={capture} />));
    await advance(0);
    expect(hook.allQuestions.map((q) => q.id)).toEqual(['b']);
  });
});
