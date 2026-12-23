'use client';

import { useCallback, useEffect, useState } from 'react';
import type { ExamQuestionDifficulty } from '@/features/exam/data/phaseSkipDifficulty';
import {
  fetchQuestionsByRouteAreaVersioned,
  getQuestionsGeneration,
  invalidateQuestionsByRouteArea,
  subscribeQuestionsInvalidation,
} from '@/features/exam/services/QuestionService';
import type { ExamQuestionPublic } from '@/features/exam/types/question';
import { captureExamRunnerError } from '@/lib/monitoring/examSentry';

export function usePracticeExamQuestions(areaStr: string, difficulty?: ExamQuestionDifficulty | null) {
  const [allQuestions, setAllQuestions] = useState<ExamQuestionPublic[]>([]);
  /** Generation `allQuestions` was fetched under; null while there is no list. */
  const [questionsGeneration, setQuestionsGeneration] = useState<number | null>(null);
  const [loadingQuestions, setLoadingQuestions] = useState(true);
  const [questionsError, setQuestionsError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    setLoadingQuestions(true);
    setQuestionsError(null);

    void fetchQuestionsByRouteAreaVersioned(areaStr, undefined, difficulty)
      .then(({ questions, generation }) => {
        if (!active) return;
        setAllQuestions(questions);
        setQuestionsGeneration(generation);
      })
      .catch((error: unknown) => {
        if (!active) return;
        captureExamRunnerError(error, { phase: 'load', area: areaStr });
        setQuestionsError(error instanceof Error ? error.message : 'No se pudieron cargar las preguntas.');
        setAllQuestions([]);
        setQuestionsGeneration(null);
      })
      .finally(() => {
        if (active) setLoadingQuestions(false);
      });

    return () => {
      active = false;
    };
  }, [areaStr, difficulty, reloadKey]);

  /** Drops the stale list in the same update so the config never shows retired questions. */
  const dropAndReload = useCallback(() => {
    setAllQuestions([]);
    setQuestionsGeneration(null);
    setLoadingQuestions(true);
    setReloadKey((key) => key + 1);
  }, []);

  // A 409 from any attempt of this key (even one submitted before this view mounted) retires the list held here.
  useEffect(
    () => subscribeQuestionsInvalidation(areaStr, undefined, difficulty, dropAndReload),
    [areaStr, difficulty, dropAndReload]
  );

  const reloadQuestions = useCallback(() => {
    invalidateQuestionsByRouteArea(areaStr, undefined, difficulty);
    dropAndReload();
  }, [areaStr, difficulty, dropAndReload]);

  /** False once the list held was invalidated, even if the reload has not landed yet. */
  const isQuestionListCurrent = useCallback(
    () => questionsGeneration !== null && getQuestionsGeneration(areaStr, undefined, difficulty) === questionsGeneration,
    [areaStr, difficulty, questionsGeneration]
  );

  return { allQuestions, loadingQuestions, questionsError, reloadQuestions, isQuestionListCurrent };
}
