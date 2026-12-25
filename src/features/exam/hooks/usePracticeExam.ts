'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { getDifficultyForPhaseSkipSection } from '@/features/exam/data/phaseSkipDifficulty';
import { getPracticeExitHref } from '@/features/exam/utils/getPracticeExitHref';
import {
  clearPracticeSession,
  computeTimeRemainingFromEndsAt,
  hydratePracticeSessionFromStorage,
  savePracticeSession,
} from '@/features/exam/utils/practiceSessionStorage';
import { examDurationSeconds } from '@/features/exam/constants/fullExamLimits';
import { fetchSignedExamTimer } from '@/features/exam/services/examTimerClient';
import type { ExamConfig } from '@/features/exam/types';
import type { ExamQuestionPublic } from '@/features/exam/types/question';
import { AREA_INFO as SHARED_AREA_INFO } from '@/shared/constants/areaInfo';
import { usePracticeExamQuestions } from './usePracticeExamQuestions';
import { usePracticeExamGrading } from './usePracticeExamGrading';
import { captureExamRunnerError } from '@/lib/monitoring/examSentry';
import { useAuth } from '@/features/auth/context/AuthContext';
import { getAttemptIdentity, isAttemptIdentityCurrent, type AttemptIdentity } from '@/storage/attemptOrigin';

export function usePracticeExam() {
  const { area } = useParams<{ area: string }>();
  const searchParams = useSearchParams();
  const areaStr = Array.isArray(area) ? area[0] : (area ?? '');
  const practiceDifficulty = useMemo(
    () => getDifficultyForPhaseSkipSection(searchParams.get('etapa') ?? searchParams.get('saltar-fase')),
    [searchParams]
  );
  const shared = SHARED_AREA_INFO[areaStr as keyof typeof SHARED_AREA_INFO];
  const areaInfo = shared
    ? { name: shared.name, color: shared.color }
    : { name: SHARED_AREA_INFO['examen-completo'].name, color: SHARED_AREA_INFO['examen-completo'].color };

  const { allQuestions, loadingQuestions, questionsError, reloadQuestions, isQuestionListCurrent } =
    usePracticeExamQuestions(areaStr, practiceDifficulty);
  const { user } = useAuth();
  const accountUid = user?.uid ?? null;

  const [examConfig, setExamConfig] = useState<ExamConfig | null>(null);
  const [questions, setQuestions] = useState<ExamQuestionPublic[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [showResults, setShowResults] = useState(false);
  /** Absolute end timestamp (ms); source of truth for the timer. UI renders wall-clock delta. */
  const [timerEndsAt, setTimerEndsAt] = useState<number | null>(null);
  const [timerToken, setTimerToken] = useState<string | null>(null);
  const [timeRemaining, setTimeRemaining] = useState<number | null>(null);
  const [isFinished, setIsFinished] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showAnswerSheetMobile, setShowAnswerSheetMobile] = useState(false);
  const [referrerPath, setReferrerPath] = useState<string | null>(null);
  /** Area and difficulty whose stored session the current state belongs to. */
  const [hydratedKey, setHydratedKey] = useState<string | null>(null);
  const [startError, setStartError] = useState<string | null>(null);

  const liveRef = useRef({
    examConfig: null as ExamConfig | null,
    questions: [] as ExamQuestionPublic[],
    answers: {} as Record<string, string>,
    timerEndsAt: null as number | null,
    timerToken: null as string | null,
    isFinished: false,
    showResults: false,
  });
  liveRef.current = { examConfig, questions, answers, timerEndsAt, timerToken, isFinished, showResults };

  /** Account and login session the attempt in state belongs to; its answers never go to anyone else. */
  const [owner, setOwner] = useState<AttemptIdentity | null>(null);
  const ownerRef = useRef<AttemptIdentity | null>(null);
  ownerRef.current = owner;
  /** Bumped on every start, reset and hydration: a timer issued for an overtaken start is dropped. */
  const startSeqRef = useRef(0);
  /**
   * Start waiting for its timer. It only blocks another start for the same session, stage and
   * question list; once overtaken (account, stage or list changed, reset, unmount) it no longer does.
   */
  const startingRef = useRef<{ seq: number; key: string; list: ExamQuestionPublic[] } | null>(null);

  // Until hydration catches up with a new account, area or difficulty, the state still holds the
  // previous attempt: no effect may grade, autosave or clear with it under the new key.
  const practiceKey = `${accountUid ?? '-'}:${areaStr}:${practiceDifficulty ?? 'all'}`;
  const sessionHydrated = hydratedKey === practiceKey;
  const practiceKeyRef = useRef(practiceKey);
  practiceKeyRef.current = practiceKey;

  useEffect(() => {
    if (!document.referrer) return;
    try {
      const ref = new URL(document.referrer);
      if (ref.origin === window.location.origin) {
        setReferrerPath(`${ref.pathname}${ref.search}`);
      }
    } catch {
      /* ignore invalid referrer */
    }
  }, []);

  const { gradingError, gradingErrorStatus, results, correctCount, percentage, resetGrading, detachGrading } =
    usePracticeExamGrading({
      enabled: sessionHydrated,
      owner,
      isFinished,
      showResults,
      questions,
      answers,
      examConfig,
      areaStr,
      areaName: areaInfo.name,
      difficulty: practiceDifficulty,
      timerToken,
    });

  // Restore in_progress practice session after refresh (D1: práctica por área).
  useEffect(() => {
    // A request still pending for the previous key keeps its own save but no longer drives this view.
    detachGrading();
    startSeqRef.current += 1;

    const identity = getAttemptIdentity();
    const stored = hydratePracticeSessionFromStorage(areaStr, practiceDifficulty);
    // Another account's copy (or one without owner) is never restored, shown or submitted here.
    const hydrated = stored && identity.uid && stored.ownerId === identity.uid ? stored : null;
    setOwner(hydrated ? identity : null);
    if (hydrated) {
      setExamConfig(hydrated.examConfig);
      setQuestions(hydrated.questions);
      setAnswers(hydrated.answers);
      setShowResults(false);
      setIsFinished(false);
      setMobileMenuOpen(false);
      setShowAnswerSheetMobile(false);
      setTimerEndsAt(hydrated.timerEndsAt);
      setTimerToken(hydrated.timerToken ?? null);
      setStartError(null);

      const remaining = hydrated.timeRemaining;
      if (remaining === null) {
        setTimeRemaining(null);
      } else if (remaining <= 0) {
        setTimeRemaining(0);
        setIsFinished(true);
      } else {
        setTimeRemaining(remaining);
      }
    } else {
      setExamConfig(null);
      setQuestions([]);
      setAnswers({});
      setShowResults(false);
      setIsFinished(false);
      setTimerEndsAt(null);
      setTimerToken(null);
      setTimeRemaining(null);
      setStartError(null);
    }

    setHydratedKey(`${accountUid ?? '-'}:${areaStr}:${practiceDifficulty ?? 'all'}`);
  }, [accountUid, areaStr, practiceDifficulty, detachGrading]);

  const exitHref = useMemo(
    () =>
      getPracticeExitHref({
        areaSlug: areaStr,
        searchParams,
        referrerPath,
      }),
    [areaStr, searchParams, referrerPath]
  );

  const persistInProgress = useCallback(
    (
      config: ExamConfig,
      selectedQuestions: ExamQuestionPublic[],
      nextAnswers: Record<string, string>,
      endsAt: number | null,
      token: string | null,
      attemptOwner: AttemptIdentity | null
    ) => {
      // Only the attempt's own account and session may write its copy.
      if (!attemptOwner?.uid || !isAttemptIdentityCurrent(attemptOwner)) return;
      savePracticeSession({
        state: 'in_progress',
        ownerId: attemptOwner.uid,
        areaSlug: areaStr,
        difficulty: practiceDifficulty,
        examConfig: config,
        questions: selectedQuestions,
        answers: nextAnswers,
        timerEndsAt: endsAt,
        timerToken: token,
      });
    },
    [areaStr, practiceDifficulty]
  );

  const handleExamStart = useCallback(
    async (config: ExamConfig) => {
      // A second click while the first timer is being issued must not start a parallel attempt.
      const starting = startingRef.current;
      if (
        starting &&
        starting.seq === startSeqRef.current &&
        starting.key === practiceKeyRef.current &&
        starting.list === allQuestions
      ) {
        return;
      }
      // The list was invalidated by a 409 (retired question): wait for the reload.
      if (!isQuestionListCurrent()) return;
      const startKey = practiceKeyRef.current;
      const startSeq = ++startSeqRef.current;
      const identity = getAttemptIdentity();
      const selectedQuestions = allQuestions.slice(0, config.numQuestions);
      const durationSec = config.useTimer
        ? examDurationSeconds(selectedQuestions.length, config.timePerQuestion)
        : null;
      setStartError(null);
      const mine = { seq: startSeq, key: startKey, list: allQuestions };
      startingRef.current = mine;

      try {
        const issued = await fetchSignedExamTimer({
          durationSec,
          questionCount: selectedQuestions.length,
          attemptType: 'practice',
        });
        // The area or difficulty changed while the timer was issued: do not start under the new key.
        if (practiceKeyRef.current !== startKey) return;
        // Overtaken by another start, a reset or a hydration, or the session changed: drop this timer.
        if (startSeqRef.current !== startSeq || !isAttemptIdentityCurrent(identity)) return;
        if (!isQuestionListCurrent()) return;
        const endsAt = issued.endsAt;
        const remainingSec = endsAt != null ? computeTimeRemainingFromEndsAt(endsAt) : null;

        setOwner(identity);
        setQuestions(selectedQuestions);
        setExamConfig(config);
        setAnswers({});
        setShowResults(false);
        setIsFinished(false);
        resetGrading();
        setTimerEndsAt(endsAt);
        setTimerToken(issued.timerToken);
        setTimeRemaining(remainingSec);
        persistInProgress(config, selectedQuestions, {}, endsAt, issued.timerToken, identity);
      } catch (error: unknown) {
        if (startSeqRef.current !== startSeq) return;
        captureExamRunnerError(error, { phase: 'load', area: areaStr });
        setStartError(error instanceof Error ? error.message : 'No se pudo iniciar el timer firmado');
      } finally {
        // Only this start releases its own lock; an older one finishing late must not reopen a newer one.
        if (startingRef.current === mine) startingRef.current = null;
      }
    },
    [allQuestions, resetGrading, persistInProgress, areaStr, isQuestionListCurrent]
  );

  // Leaving the page overtakes a pending start: its timer must not overwrite the copy afterwards.
  useEffect(
    () => () => {
      startSeqRef.current += 1;
    },
    []
  );

  // Tick from wall clock against absolute timerEndsAt (not decrementing interval state).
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

  // Keep answers/meta durable; timerEndsAt stays the fixed absolute anchor.
  useEffect(() => {
    if (!sessionHydrated || !examConfig || isFinished || showResults) return;

    const id = window.setInterval(() => {
      const live = liveRef.current;
      if (!live.examConfig || live.isFinished || live.showResults) return;
      persistInProgress(
        live.examConfig,
        live.questions,
        live.answers,
        live.timerEndsAt,
        live.timerToken,
        ownerRef.current
      );
    }, 15_000);

    return () => window.clearInterval(id);
  }, [sessionHydrated, examConfig, isFinished, showResults, persistInProgress]);

  // submitted → clear durable snapshot (terminal state documented in practiceSessionStorage).
  useEffect(() => {
    if (!sessionHydrated || !examConfig) return;
    if (!(isFinished || showResults)) return;
    clearPracticeSession(areaStr, practiceDifficulty);
  }, [sessionHydrated, examConfig, isFinished, showResults, areaStr, practiceDifficulty]);

  const handleAnswer = (questionId: string, answer: string) => {
    setAnswers((prev) => {
      const next = { ...prev, [questionId]: answer };
      if (examConfig) {
        persistInProgress(examConfig, questions, next, timerEndsAt, timerToken, owner);
      }
      return next;
    });
  };

  const handleScrollToQuestion = (index: number) => {
    document.getElementById(`question-${index}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const resetExam = () => {
    // abandoned → clear snapshot
    clearPracticeSession(areaStr, practiceDifficulty);
    startSeqRef.current += 1;
    setOwner(null);
    setExamConfig(null);
    setQuestions([]);
    setAnswers({});
    setShowResults(false);
    setIsFinished(false);
    setTimerEndsAt(null);
    setTimerToken(null);
    setTimeRemaining(null);
    setStartError(null);
    setMobileMenuOpen(false);
    setShowAnswerSheetMobile(false);
    resetGrading();
  };

  /** 409: some answered question was retired; fetch the current list before the next attempt. */
  const startFreshAttempt = () => {
    // The 409 already invalidated the list and triggered its reload: reuse that GET while it is pending,
    // and only fetch again if no reload is running and the list held is still the invalidated one.
    if (!loadingQuestions && !isQuestionListCurrent()) reloadQuestions();
    resetExam();
  };

  const timeColor =
    timeRemaining !== null && timeRemaining < 300
      ? 'text-red-500 dark:text-red-400'
      : timeRemaining !== null && timeRemaining < 600
        ? 'text-amber-600 dark:text-yellow-400'
        : 'text-app-accent-strong';

  return {
    areaInfo,
    exitHref,
    allQuestions,
    loadingQuestions: !sessionHydrated || (loadingQuestions && !examConfig),
    questionsError,
    gradingError,
    gradingErrorStatus,
    startError,
    examConfig,
    questions,
    answers,
    showResults,
    setShowResults,
    timeRemaining,
    isFinished,
    mobileMenuOpen,
    setMobileMenuOpen,
    showAnswerSheetMobile,
    setShowAnswerSheetMobile,
    handleExamStart,
    handleAnswer,
    handleScrollToQuestion,
    resetExam,
    startFreshAttempt,
    results,
    correctCount,
    percentage,
    timeColor,
  };
}
