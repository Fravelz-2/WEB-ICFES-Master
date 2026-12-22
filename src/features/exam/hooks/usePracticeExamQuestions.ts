'use client';

import { useCallback, useEffect, useState } from 'react';
import type { ExamQuestionDifficulty } from '@/features/exam/data/phaseSkipDifficulty';
import { fetchQuestionsByRouteArea, invalidateQuestionsByRouteArea } from '@/features/exam/services/QuestionService';
import type { ExamQuestionPublic } from '@/features/exam/types/question';
import { captureExamRunnerError } from '@/lib/monitoring/examSentry';

export function usePracticeExamQuestions(areaStr: string, difficulty?: ExamQuestionDifficulty | null) {
  const [allQuestions, setAllQuestions] = useState<ExamQuestionPublic[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(true);
  const [questionsError, setQuestionsError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    setLoadingQuestions(true);
    setQuestionsError(null);

    void fetchQuestionsByRouteArea(areaStr, undefined, difficulty)
      .then((loaded) => {
        if (!active) return;
        setAllQuestions(loaded);
      })
      .catch((error: unknown) => {
        if (!active) return;
        captureExamRunnerError(error, { phase: 'load', area: areaStr });
        setQuestionsError(error instanceof Error ? error.message : 'No se pudieron cargar las preguntas.');
        setAllQuestions([]);
      })
      .finally(() => {
        if (active) setLoadingQuestions(false);
      });

    return () => {
      active = false;
    };
  }, [areaStr, difficulty, reloadKey]);

  /** Drops the stale list and cache in the same update so the config never shows retired questions. */
  const reloadQuestions = useCallback(() => {
    invalidateQuestionsByRouteArea(areaStr, undefined, difficulty);
    setAllQuestions([]);
    setLoadingQuestions(true);
    setReloadKey((key) => key + 1);
  }, [areaStr, difficulty]);

  return { allQuestions, loadingQuestions, questionsError, reloadQuestions };
}
