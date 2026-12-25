'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/features/auth/context/AuthContext';
import { isDemoUserId } from '@/services/demo/demoCoins';
import { saveFullExam } from '@/services/persistence';
import { fetchQuestionsForFullExam } from '@/features/exam/services/QuestionService';
import { examDurationSeconds, FULL_EXAM_MAX_QUESTIONS } from '@/features/exam/constants/fullExamLimits';
import {
  ExamGradingError,
  fetchGradedExamResults,
  gradedToExamQuestion,
} from '@/features/exam/services/examGradingClient';
import { fetchSignedExamTimer } from '@/features/exam/services/examTimerClient';
import { computeTimeRemainingFromEndsAt } from '@/features/exam/utils/practiceSessionStorage';
import type { GradedExamAnswer } from '@/features/exam/services/examGradingServer';
import type { ExamQuestion, ExamQuestionPublic } from '@/features/exam/types/question';
import type { ExamConfig } from '@/features/exam/types';
import { AREA_INFO } from '@/shared/constants';
import { getFullExamExitHref } from '@/features/exam/utils/getPracticeExitHref';
import { consumePendingFullExamConfig } from '@/features/exam/utils/fullExamConfigStorage';
import { getSimulacroCompletoSectionHref } from '@/features/exam/utils/simulacroNavigation';
import {
  captureAttemptOrigin,
  getAttemptIdentity,
  isAttemptIdentityCurrent,
  isAttemptSessionCurrent,
  type AttemptIdentity,
} from '@/storage/attemptOrigin';

export function useFullExam() {
  const router = useRouter();
  const areaInfo = AREA_INFO['examen-completo'];
  const searchParams = useSearchParams();
  const exitHref = useMemo(() => getFullExamExitHref({ searchParams }), [searchParams]);

  const [allQuestions, setAllQuestions] = useState<ExamQuestionPublic[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(true);
  const [questionsError, setQuestionsError] = useState<string | null>(null);
  const [examConfig, setExamConfig] = useState<ExamConfig | null>(null);
  const [questions, setQuestions] = useState<ExamQuestionPublic[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [showResults, setShowResults] = useState(false);
  const [timerEndsAt, setTimerEndsAt] = useState<number | null>(null);
  const [timerToken, setTimerToken] = useState<string | null>(null);
  const [timeRemaining, setTimeRemaining] = useState<number | null>(null);
  const [isFinished, setIsFinished] = useState(false);
  const [gradedResults, setGradedResults] = useState<GradedExamAnswer[] | null>(null);
  const [gradingError, setGradingError] = useState<string | null>(null);
  const [gradingErrorStatus, setGradingErrorStatus] = useState<number | null>(null);
  const [gradingAttempt, setGradingAttempt] = useState(0);
  const { user } = useAuth();
  const gradingStartedRef = useRef(false);
  /** Bumped only by an explicit retry or a new attempt; a stale request never touches state. */
  const gradingRunRef = useRef(0);
  /** Account and login session that started the attempt; its answers are never sent for anyone else. */
  const ownerRef = useRef<AttemptIdentity | null>(null);
  /** Bumped on unmount: a timer issued for an unmounted page neither starts nor navigates. */
  const startSeqRef = useRef(0);

  const loadQuestions = useCallback(async () => {
    setLoadingQuestions(true);
    setQuestionsError(null);

    try {
      const loaded = await fetchQuestionsForFullExam();
      setAllQuestions(loaded);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'No se pudieron cargar las preguntas.';
      setQuestionsError(message);
      setAllQuestions([]);
    } finally {
      setLoadingQuestions(false);
    }
  }, []);

  useEffect(() => {
    void loadQuestions();
  }, [loadQuestions]);

  const handleExamStart = useCallback(
    async (config: ExamConfig) => {
      const identity = getAttemptIdentity();
      const startSeq = startSeqRef.current;
      const questionCount = Math.min(config.numQuestions, FULL_EXAM_MAX_QUESTIONS, allQuestions.length);
      const selectedQuestions = allQuestions.slice(0, questionCount);
      const durationSec = config.useTimer ? examDurationSeconds(questionCount, config.timePerQuestion) : null;

      const issued = await fetchSignedExamTimer({
        durationSec,
        questionCount,
        attemptType: 'full-exam',
      });
      if (startSeqRef.current !== startSeq) return;
      // The session changed while the timer was issued: this attempt no longer belongs to anyone here.
      // The pending config was already consumed, so go back to the configuration instead of loading forever.
      if (!isAttemptIdentityCurrent(identity)) {
        router.replace(getSimulacroCompletoSectionHref());
        return;
      }

      ownerRef.current = identity;
      setQuestions(selectedQuestions);
      // Drop the pre-start pool so the client does not keep a 200+ dump in memory mid-session.
      setAllQuestions([]);
      setExamConfig({ ...config, numQuestions: questionCount });
      setGradedResults(null);
      setGradingError(null);
      setGradingErrorStatus(null);
      gradingStartedRef.current = false;
      gradingRunRef.current += 1;
      setTimerEndsAt(issued.endsAt);
      setTimerToken(issued.timerToken);
      setTimeRemaining(issued.endsAt != null ? computeTimeRemainingFromEndsAt(issued.endsAt) : null);
      setIsFinished(false);
      setAnswers({});
    },
    [allQuestions, router]
  );

  useEffect(
    () => () => {
      startSeqRef.current += 1;
    },
    []
  );

  useEffect(() => {
    if (loadingQuestions || questionsError || examConfig) return;

    const pendingConfig = consumePendingFullExamConfig();
    if (pendingConfig) {
      void handleExamStart(pendingConfig).catch((error: unknown) => {
        setQuestionsError(error instanceof Error ? error.message : 'No se pudo iniciar el timer firmado');
      });
      return;
    }

    router.replace(getSimulacroCompletoSectionHref());
  }, [loadingQuestions, questionsError, examConfig, handleExamStart, router]);

  useEffect(() => {
    if (timerEndsAt == null) {
      setTimeRemaining(null);
      return;
    }

    const tick = () => {
      const remaining = computeTimeRemainingFromEndsAt(timerEndsAt);
      setTimeRemaining(remaining);
      if (remaining !== null && remaining <= 0) {
        setIsFinished(true);
      }
    };

    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [timerEndsAt]);

  const handleAnswer = (questionId: string, answer: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: answer }));
  };

  const handleScrollToQuestion = (index: number) => {
    document.getElementById(`question-${index}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Manual submit (showResults) and timer expiry (isFinished) share one grading per attempt.
  // No cleanup: the clock expiring mid-request must not orphan the in-flight POST.
  useEffect(() => {
    if (!(isFinished || showResults) || questions.length === 0) return;
    if (gradingStartedRef.current) return;
    // These answers belong to another account or a closed session (also on retry): never send them.
    const owner = ownerRef.current;
    if (!owner || !isAttemptIdentityCurrent(owner)) return;

    gradingStartedRef.current = true;
    const run = gradingRunRef.current;
    // Late responses never reach another account or a closed session, even after unmount.
    const origin = captureAttemptOrigin('full-exam', owner);
    const isCurrent = () => gradingRunRef.current === run && isAttemptSessionCurrent(origin);

    const attemptId = Date.now();

    void fetchGradedExamResults(
      answers,
      {
        awardActivity:
          user?.uid && !isDemoUserId(user.uid)
            ? { attemptType: 'full-exam', attemptId, timerToken: timerToken ?? undefined }
            : undefined,
      },
      { uid: owner.uid, isCurrent }
    )
      .then(({ results }) => {
        if (!isCurrent()) return;
        setGradedResults(results);
        setGradingError(null);
        setGradingErrorStatus(null);

        const fullQuestions: ExamQuestion[] = results.map(gradedToExamQuestion);
        const correctCount = results.filter((r) => r.correct).length;
        const percentage = Math.round((correctCount / results.length) * 100);

        saveFullExam(
          {
            id: attemptId,
            examType: 'full-exam',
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
        if (!isCurrent()) return;
        // gradingStartedRef stays set: only retryGrading may resend these answers.
        setGradingError(error instanceof Error ? error.message : 'Error al calificar el examen');
        setGradingErrorStatus(error instanceof ExamGradingError ? error.status : null);
      });
  }, [isFinished, showResults, questions, answers, examConfig, gradingAttempt, user?.uid, timerToken]);

  // Account switch with the page still mounted: leave "Calificando" (or the error) and drop the
  // previous account's answers, so the new account can neither see them nor resend them.
  useEffect(() => {
    const owner = ownerRef.current;
    if (!owner || isAttemptIdentityCurrent(owner)) return;
    ownerRef.current = null;
    gradingRunRef.current += 1;
    gradingStartedRef.current = false;
    setExamConfig(null);
    setQuestions([]);
    setAnswers({});
    setShowResults(false);
    setIsFinished(false);
    setTimerEndsAt(null);
    setTimerToken(null);
    setGradedResults(null);
    setGradingError(null);
    setGradingErrorStatus(null);
    router.replace(getSimulacroCompletoSectionHref());
  }, [user?.uid, router]);

  const reloadQuestions = loadQuestions;

  const retryGrading = useCallback(() => {
    gradingStartedRef.current = false;
    gradingRunRef.current += 1;
    setGradingError(null);
    setGradingErrorStatus(null);
    setGradedResults(null);
    setGradingAttempt((attempt) => attempt + 1);
  }, []);

  const resetExam = () => {
    router.push(getSimulacroCompletoSectionHref());
  };

  const results =
    gradedResults?.map((graded) => ({
      question: gradedToExamQuestion(graded),
      correct: graded.correct,
      userAnswer: graded.userAnswer,
    })) ?? [];

  const correctCount = results.filter((r) => r.correct).length;
  const percentage = results.length > 0 ? Math.round((correctCount / results.length) * 100) : 0;

  const timeColor =
    timeRemaining !== null && timeRemaining < 300
      ? 'text-red-400'
      : timeRemaining !== null && timeRemaining < 600
        ? 'text-yellow-400'
        : 'text-app-accent-muted';

  return {
    areaInfo,
    allQuestions,
    loadingQuestions,
    questionsError,
    gradingError,
    gradingErrorStatus,
    reloadQuestions,
    retryGrading,
    examConfig,
    questions,
    answers,
    showResults,
    setShowResults,
    timeRemaining,
    isFinished,
    gradedResults,
    handleExamStart,
    handleAnswer,
    handleScrollToQuestion,
    resetExam,
    results,
    correctCount,
    percentage,
    timeColor,
    exitHref,
  };
}
