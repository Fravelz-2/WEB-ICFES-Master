'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/features/auth/context/AuthContext';
import { isDemoUserId } from '@/services/demo/demoCoins';
import { savePractice } from '@/services/persistence';
import {
  ExamGradingError,
  fetchGradedExamResults,
  gradedToExamQuestion,
} from '@/features/exam/services/examGradingClient';
import type { GradedExamAnswer } from '@/features/exam/services/examGradingServer';
import { invalidateQuestionsByRouteArea } from '@/features/exam/services/QuestionService';
import type { ExamQuestionDifficulty } from '@/features/exam/data/phaseSkipDifficulty';
import type { ExamConfig } from '@/features/exam/types';
import type { ExamQuestion, ExamQuestionPublic } from '@/features/exam/types/question';
import { captureExamRunnerError } from '@/lib/monitoring/examSentry';
import {
  captureAttemptOrigin,
  isAttemptIdentityCurrent,
  isAttemptSessionCurrent,
  type AttemptIdentity,
} from '@/storage/attemptOrigin';

type GradingParams = {
  /** False while the hook still holds the state of another area or difficulty. */
  enabled: boolean;
  /** Account and session the attempt belongs to; nothing is sent once they are no longer current. */
  owner: AttemptIdentity | null;
  isFinished: boolean;
  showResults: boolean;
  questions: ExamQuestionPublic[];
  answers: Record<string, string>;
  examConfig: ExamConfig | null;
  areaStr: string;
  areaName: string;
  difficulty: ExamQuestionDifficulty | null;
  timerToken: string | null;
};

/** One POST in flight; `showInView` and `save` are switched off independently. */
type PendingGrading = { showInView: boolean; save: boolean };

export function usePracticeExamGrading({
  enabled,
  owner,
  isFinished,
  showResults,
  questions,
  answers,
  examConfig,
  areaStr,
  areaName,
  difficulty,
  timerToken,
}: GradingParams) {
  const { user } = useAuth();
  const [gradedResults, setGradedResults] = useState<GradedExamAnswer[] | null>(null);
  const [gradingError, setGradingError] = useState<string | null>(null);
  const [gradingErrorStatus, setGradingErrorStatus] = useState<number | null>(null);
  const gradingStartedRef = useRef(false);
  const pendingRef = useRef<PendingGrading | null>(null);

  // Manual submit (showResults) and timer expiry (isFinished) share one grading per attempt.
  // No cleanup: the clock expiring mid-request must not orphan the in-flight POST.
  useEffect(() => {
    if (!enabled) return;
    if (!(isFinished || showResults) || questions.length === 0) return;
    if (gradingStartedRef.current) return;
    // These answers belong to another account or a closed session: never send them.
    if (!owner || !isAttemptIdentityCurrent(owner)) return;

    gradingStartedRef.current = true;
    const pending: PendingGrading = { showInView: true, save: true };
    pendingRef.current = pending;
    // Late responses never reach another account or a closed session, even after unmount.
    const origin = captureAttemptOrigin('practice', owner);
    const sameSession = () => isAttemptSessionCurrent(origin);
    const originArea = areaStr;
    const originDifficulty = difficulty;

    const attemptId = Date.now();

    void fetchGradedExamResults(
      answers,
      {
        awardActivity:
          user?.uid && !isDemoUserId(user.uid)
            ? { attemptType: 'practice', attemptId, timerToken: timerToken ?? undefined }
            : undefined,
      },
      // Abandoned or reset attempts (save switched off) are not sent either.
      { uid: owner.uid, isCurrent: () => pending.save && sameSession() }
    )
      .then(({ results }) => {
        if (!sameSession()) return;
        if (pending.showInView) {
          setGradedResults(results);
          setGradingError(null);
          setGradingErrorStatus(null);
        }
        if (!pending.save) return;

        const fullQuestions: ExamQuestion[] = results.map(gradedToExamQuestion);
        const correctCount = results.filter((r) => r.correct).length;
        const percentage = Math.round((correctCount / results.length) * 100);

        savePractice(
          {
            id: attemptId,
            practiceArea: originArea,
            areaName,
            examMode: 'area-general',
            questions: fullQuestions,
            answers,
            correctCount,
            percentage,
            totalQuestions: results.length,
            config: examConfig,
            completedAt: new Date().toISOString(),
          },
          origin
        );
      })
      .catch((error: unknown) => {
        // 409: an answered question was retired. Drop the cached list of the origin key right away,
        // so leaving without pressing the button cannot bring the retired question back.
        if (error instanceof ExamGradingError && error.status === 409) {
          invalidateQuestionsByRouteArea(originArea, undefined, originDifficulty);
        }
        if (!pending.showInView || !sameSession()) return;
        // gradingStartedRef stays set: only resetGrading (a new attempt) may grade again.
        captureExamRunnerError(error, { phase: 'submit', area: originArea });
        setGradingError(error instanceof Error ? error.message : 'Error al calificar el examen');
        setGradingErrorStatus(error instanceof ExamGradingError ? error.status : null);
      });
  }, [
    enabled,
    owner,
    isFinished,
    showResults,
    questions,
    answers,
    examConfig,
    areaStr,
    areaName,
    difficulty,
    user?.uid,
    timerToken,
  ]);

  const clearGradingView = useCallback(() => {
    setGradedResults(null);
    setGradingError(null);
    setGradingErrorStatus(null);
    gradingStartedRef.current = false;
  }, []);

  /** New attempt or abandon: the pending request neither shows nor saves. */
  const resetGrading = useCallback(() => {
    if (pendingRef.current) {
      pendingRef.current.showInView = false;
      pendingRef.current.save = false;
      pendingRef.current = null;
    }
    clearGradingView();
  }, [clearGradingView]);

  /**
   * Switching to another area or difficulty: the pending request stops touching this view but
   * still saves its own attempt, as if the page had been left.
   */
  const detachGrading = useCallback(() => {
    if (pendingRef.current) {
      pendingRef.current.showInView = false;
      pendingRef.current = null;
    }
    clearGradingView();
  }, [clearGradingView]);

  const results =
    gradedResults?.map((graded) => ({
      question: gradedToExamQuestion(graded),
      correct: graded.correct,
      userAnswer: graded.userAnswer,
    })) ?? [];

  const correctCount = results.filter((r) => r.correct).length;
  const percentage = results.length > 0 ? Math.round((correctCount / results.length) * 100) : 0;

  return {
    gradedResults,
    gradingError,
    gradingErrorStatus,
    results,
    correctCount,
    percentage,
    resetGrading,
    detachGrading,
  };
}
