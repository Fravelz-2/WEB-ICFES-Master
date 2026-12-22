import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ExamGradingError, fetchGradedExamResults } from '@/features/exam/services/examGradingClient';
import { useFullExam } from '@/features/exam/hooks/useFullExam';
import { FullExamPage } from '@/features/exam/pages/FullExamPage';

vi.mock('@/config/supabase', () => ({ supabase: null }));
vi.mock('@/features/exam/hooks/useFullExam', () => ({ useFullExam: vi.fn() }));

type ActionProps = { actionLabel?: string; onAction?: () => void };

const retryGrading = vi.fn();
const resetExam = vi.fn();

function renderGradingError(gradingErrorStatus: number | null) {
  vi.mocked(useFullExam).mockReturnValue({
    loadingQuestions: false,
    questionsError: null,
    examConfig: {},
    isFinished: true,
    showResults: false,
    gradingError: 'Mensaje del servidor',
    gradingErrorStatus,
    retryGrading,
    resetExam,
  } as unknown as ReturnType<typeof useFullExam>);
  return (FullExamPage() as ReactElement<ActionProps>).props;
}

describe('FullExamPage: error al calificar', () => {
  it('ante un 409 ofrece un intento nuevo en vez de repetir el POST', () => {
    const props = renderGradingError(409);
    expect(props.actionLabel).toBe('Iniciar intento nuevo');
    expect(props.onAction).toBe(resetExam);
  });

  it.each([503, null])('ante %s mantiene "Reintentar"', (status) => {
    const props = renderGradingError(status);
    expect(props.actionLabel).toBe('Reintentar');
    expect(props.onAction).toBe(retryGrading);
  });
});

describe('fetchGradedExamResults', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('el error lleva el estado HTTP', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ error: 'Inicia un intento nuevo.' }), { status: 409 }))
    );
    const error = await fetchGradedExamResults({ q1: 'a' }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ExamGradingError);
    expect((error as ExamGradingError).status).toBe(409);
    expect((error as ExamGradingError).message).toBe('Inicia un intento nuevo.');
  });
});
