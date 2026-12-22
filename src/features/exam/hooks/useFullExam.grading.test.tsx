import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ExamGradingError, fetchGradedExamResults } from '@/features/exam/services/examGradingClient';
import type { GradedExamAnswer } from '@/features/exam/services/examGradingServer';
import { saveFullExam } from '@/services/persistence';
import { useFullExam } from '@/features/exam/hooks/useFullExam';

const router = { push: vi.fn(), replace: vi.fn() };
const searchParams = new URLSearchParams();
const auth = { user: null };

vi.mock('@/config/supabase', () => ({ supabase: null }));
vi.mock('next/navigation', () => ({ useRouter: () => router, useSearchParams: () => searchParams }));
vi.mock('@/features/auth/context/AuthContext', () => ({ useAuth: () => auth }));
vi.mock('@/services/persistence', () => ({ saveFullExam: vi.fn() }));
vi.mock('@/features/exam/services/examTimerClient', () => ({
  fetchSignedExamTimer: vi.fn(async () => ({ endsAt: Date.now() + 60_000, timerToken: 'token' })),
}));
vi.mock('@/features/exam/services/QuestionService', () => ({
  fetchQuestionsForFullExam: vi.fn(async () => [{ id: 'a', text: 'A', options: [] }]),
}));
vi.mock('@/features/exam/utils/fullExamConfigStorage', () => ({
  consumePendingFullExamConfig: vi.fn(() => ({ numQuestions: 1, useTimer: true, timePerQuestion: 1 })),
}));
vi.mock('@/features/exam/services/examGradingClient', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/features/exam/services/examGradingClient')>()),
  fetchGradedExamResults: vi.fn(),
}));

type HookResult = ReturnType<typeof useFullExam>;
let hook: HookResult;
let root: Root;

function Probe({ onRender }: { onRender: (result: HookResult) => void }) {
  onRender(useFullExam());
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

const advance = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));

beforeEach(async () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  vi.useFakeTimers();
  vi.mocked(fetchGradedExamResults).mockReset();
  vi.mocked(saveFullExam).mockReset();
  root = createRoot(document.createElement('div'));
  await act(async () => root.render(<Probe onRender={capture} />));
  await advance(0);
  expect(hook.examConfig).not.toBeNull();
});

afterEach(() => {
  act(() => root.unmount());
  vi.useRealTimers();
});

const submit = () => act(() => hook.setShowResults(true));
const expireClock = () => advance(61_000);

describe('useFullExam: una sola calificación por intento', () => {
  it('si el reloj vence con el POST en curso, el 409 tardío se muestra', async () => {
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
    const grade = deferredGrade();
    submit();
    await expireClock();

    await act(async () => grade.resolve({ results: graded }));

    expect(hook.gradedResults).toEqual(graded);
    expect(saveFullExam).toHaveBeenCalledTimes(1);
    expect(fetchGradedExamResults).toHaveBeenCalledTimes(1);
  });

  it('si el 409 llega antes del vencimiento, no se reenvía al vencer', async () => {
    const grade = deferredGrade();
    submit();
    await act(async () => grade.reject(new ExamGradingError('Inicia un intento nuevo.', 409)));
    expect(hook.gradingErrorStatus).toBe(409);

    await expireClock();

    expect(fetchGradedExamResults).toHaveBeenCalledTimes(1);
    expect(hook.gradingErrorStatus).toBe(409);
  });

  it('tras un 503 solo "Reintentar" vuelve a enviar', async () => {
    const first = deferredGrade();
    submit();
    await act(async () => first.reject(new ExamGradingError('Servicio no disponible', 503)));
    await expireClock();
    expect(fetchGradedExamResults).toHaveBeenCalledTimes(1);

    const second = deferredGrade();
    act(() => hook.retryGrading());
    await act(async () => second.resolve({ results: graded }));

    expect(fetchGradedExamResults).toHaveBeenCalledTimes(2);
    expect(hook.gradedResults).toEqual(graded);
    expect(hook.gradingError).toBeNull();
  });
});
