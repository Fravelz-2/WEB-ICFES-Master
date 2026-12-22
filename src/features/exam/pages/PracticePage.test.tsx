import type { ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { usePracticeExam } from '@/features/exam/hooks/usePracticeExam';
import { PracticePage } from '@/features/exam/pages/PracticePage';

vi.mock('@/config/supabase', () => ({ supabase: null }));
vi.mock('@/features/exam/hooks/usePracticeExam', () => ({ usePracticeExam: vi.fn() }));

type ErrorProps = { message: string; onRetry?: () => void };

const resetExam = vi.fn();
const startFreshAttempt = vi.fn();

function renderGradingError(gradingErrorStatus: number | null) {
  vi.mocked(usePracticeExam).mockReturnValue({
    loadingQuestions: false,
    questionsError: null,
    examConfig: {},
    isFinished: true,
    showResults: false,
    gradingError: 'Mensaje del servidor',
    gradingErrorStatus,
    resetExam,
    startFreshAttempt,
  } as unknown as ReturnType<typeof usePracticeExam>);
  return (PracticePage() as ReactElement<ErrorProps>).props;
}

describe('PracticePage: error al calificar', () => {
  it('ante un 409 recarga las preguntas antes del intento nuevo', () => {
    expect(renderGradingError(409).onRetry).toBe(startFreshAttempt);
  });

  it.each([503, null])('ante %s mantiene la acción anterior', (status) => {
    expect(renderGradingError(status).onRetry).toBe(resetExam);
  });
});
