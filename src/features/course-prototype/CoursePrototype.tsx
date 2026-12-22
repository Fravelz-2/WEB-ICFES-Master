'use client';

import Link from 'next/link';
import { useMemo, useRef, useState, useSyncExternalStore, type RefObject } from 'react';
import { BrandLockup } from '@/shared/components/BrandLockup';
import { Icon, type IconName } from '@/shared/components/Icon/Icon';
import { cn } from '@/utils/cn';
import preview from './catalog.json';
import { CourseBlocks } from './CourseBlocks';
import {
  courseProgressSnapshot,
  emptyCourseProgressSnapshot,
  parseCourseProgress,
  readCourseAttempt,
  storeCourseAttempt,
  subscribeCourseProgress,
  type CourseAttempt,
} from './courseProgress';
import type { CourseCatalog, CourseSubject } from './types';

const catalog = preview as CourseCatalog;
const subjectIcons: Record<string, IconName> = {
  matematicas: 'calculator',
  'lectura-critica': 'book-open',
  'ciencias-naturales': 'flask',
  'sociales-ciudadanas': 'landmark',
  ingles: 'language',
};

const primaryButton =
  'bg-cta-from hover:bg-cta-to min-h-11 rounded-xl px-5 py-2.5 font-bold text-app-on-accent transition-colors disabled:cursor-not-allowed disabled:opacity-50';
const outlineButton =
  'border-surface-border bg-surface-elevated hover:bg-surface-overlay min-h-11 rounded-xl border px-5 py-2.5 font-semibold transition-colors';
const readingHeading = 'scroll-mt-24 outline-hidden';
const readerCard = 'border-surface-border bg-surface-elevated space-y-5 rounded-2xl border p-4 sm:p-7';

type ReaderMode = 'lesson' | 'practice';

function SubjectNav({
  current,
  progress,
  onPick,
}: {
  current: CourseSubject;
  progress: Record<string, unknown>;
  onPick: (subject: CourseSubject, focusReader?: boolean) => void;
}) {
  const complete = catalog.subjects.filter(({ lesson }) => readCourseAttempt(progress, lesson).completed).length;

  return (
    <nav
      aria-label="Materias del Saber 11"
      className="border-surface-border bg-surface-elevated rounded-2xl border p-3 lg:sticky lg:top-6 lg:p-4"
    >
      <label htmlFor="course-subject" className="text-on-surface-muted block text-xs font-semibold lg:hidden">
        Materia
      </label>
      <select
        id="course-subject"
        value={current.id}
        onChange={(event) => {
          const choice = catalog.subjects.find(({ id }) => id === event.target.value);
          if (choice) onPick(choice, false);
        }}
        className="border-surface-border bg-surface-overlay mt-1.5 min-h-11 w-full rounded-xl border px-3 text-sm font-semibold lg:hidden"
      >
        {catalog.subjects.map((subject) => (
          <option key={subject.id} value={subject.id}>
            {subject.name}
          </option>
        ))}
      </select>

      <h2 className="hidden px-2 pb-3 text-sm font-extrabold lg:block">Materias</h2>
      <ul className="hidden space-y-1 lg:block">
        {catalog.subjects.map((subject) => {
          const attempt = readCourseAttempt(progress, subject.lesson);
          return (
            <li key={subject.id}>
              <button
                type="button"
                aria-pressed={current.id === subject.id}
                aria-label={attempt.completed ? `${subject.name}, práctica completada` : subject.name}
                onClick={() => onPick(subject)}
                className={cn(
                  'flex min-h-11 w-full items-start gap-2.5 rounded-xl px-2.5 py-2.5 text-left text-sm font-bold',
                  current.id === subject.id
                    ? 'bg-surface-overlay text-app-accent'
                    : 'text-on-surface-muted hover:bg-surface-overlay/60 hover:text-on-surface'
                )}
              >
                <Icon name={subjectIcons[subject.id]} size="sm" className="mt-0.5 shrink-0" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block">{subject.name}</span>
                  {attempt.completed && <span className="block text-xs font-normal">Práctica completada</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {complete > 0 && (
        <p className="text-on-surface-muted mt-2 text-xs lg:mt-4 lg:px-2">
          {complete} de {catalog.subjects.length} prácticas completas
        </p>
      )}
    </nav>
  );
}

function CourseReader({
  subject,
  attempt,
  lessonHeading,
  nextSubject,
  onNextSubject,
}: {
  subject: CourseSubject;
  attempt: CourseAttempt;
  lessonHeading: RefObject<HTMLHeadingElement | null>;
  nextSubject?: CourseSubject;
  onNextSubject: (subject: CourseSubject) => void;
}) {
  const [mode, setMode] = useState<ReaderMode>('lesson');
  const examHeading = useRef<HTMLHeadingElement>(null);
  const { lesson } = subject;
  const questions = lesson.questions;
  const questionIndex = questions.findIndex(({ id }) => id === attempt.questionId);
  const current = questions[questionIndex];
  const { answers, submitted } = attempt;
  const answered = Object.keys(answers).length;
  const practiceLabel = submitted ? 'Ver resultado' : answered ? 'Continuar práctica' : 'Empezar práctica';

  function focusHeading(heading: RefObject<HTMLHeadingElement | null>) {
    requestAnimationFrame(() => heading.current?.focus());
  }

  function showPractice() {
    setMode('practice');
    focusHeading(examHeading);
  }

  function selectQuestion(questionId: string) {
    storeCourseAttempt(lesson, (previous) => ({ ...previous, questionId }));
    focusHeading(examHeading);
  }

  function retryPractice() {
    storeCourseAttempt(lesson, (previous) => ({
      ...previous,
      questionId: questions[0].id,
      answers: {},
      submitted: false,
    }));
    showPractice();
  }

  return (
    <section aria-labelledby="course-lesson-title" className="min-w-0 space-y-4 sm:space-y-5">
      <div className="border-surface-border bg-surface-overlay rounded-2xl border p-4 sm:p-6">
        <div className="text-app-accent flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-bold sm:text-sm">
          <span>{subject.name}</span>
          <span aria-hidden className="bg-app-accent/40 size-1 rounded-full" />
          <span>{lesson.minutes} min</span>
        </div>
        <h2
          id="course-lesson-title"
          ref={lessonHeading}
          tabIndex={-1}
          className={cn('mt-2 text-2xl leading-tight font-extrabold tracking-tight sm:text-4xl', readingHeading)}
        >
          {lesson.title}
        </h2>
        <p className="text-on-surface-muted mt-2 max-w-prose text-sm leading-relaxed sm:text-base">
          {lesson.objective}
        </p>
        <p className="text-on-surface-muted mt-2 text-xs font-medium sm:mt-3 sm:text-sm">{subject.competency}</p>
      </div>

      <div className="bg-surface sticky top-0 z-10 py-1">
        <div
          role="group"
          aria-label="Modo de estudio"
          className="border-surface-border bg-surface-elevated inline-flex max-w-full gap-1 rounded-xl border p-1"
        >
          <button
            type="button"
            aria-pressed={mode === 'lesson'}
            onClick={() => {
              setMode('lesson');
              focusHeading(lessonHeading);
            }}
            className={cn(
              'min-h-10 rounded-lg px-3 text-sm font-bold sm:px-4',
              mode === 'lesson'
                ? 'bg-surface-overlay text-app-accent'
                : 'text-on-surface-muted hover:bg-surface-overlay/50'
            )}
          >
            Lección
          </button>
          <button
            type="button"
            aria-pressed={mode === 'practice'}
            onClick={showPractice}
            className={cn(
              'min-h-10 rounded-lg px-3 text-sm font-bold sm:px-4',
              mode === 'practice'
                ? 'bg-surface-overlay text-app-accent'
                : 'text-on-surface-muted hover:bg-surface-overlay/50'
            )}
          >
            Examen de práctica
          </button>
        </div>
      </div>

      {mode === 'lesson' ? (
        <article className={readerCard}>
          <CourseBlocks blocks={lesson.blocks} />
          <div className="border-surface-border flex flex-wrap items-center justify-between gap-3 border-t pt-4">
            <button type="button" className={primaryButton} onClick={showPractice}>
              {practiceLabel}
            </button>
            {nextSubject && (
              <button type="button" className={outlineButton} onClick={() => onNextSubject(nextSubject)}>
                Siguiente materia
              </button>
            )}
          </div>
        </article>
      ) : submitted ? (
        <article className={readerCard}>
          <div className="bg-surface-overlay rounded-xl px-4 py-4">
            <h3 ref={examHeading} tabIndex={-1} className={cn('text-lg font-extrabold', readingHeading)}>
              Resultado de la práctica
            </h3>
            <p className="text-on-surface-muted mt-1">
              {questions.filter(({ id }) => answers[id] === catalog.answerKey[id]?.optionId).length} de{' '}
              {questions.length} respuestas correctas.
            </p>
          </div>
          {questions.map((question) => {
            const answer = catalog.answerKey[question.id];
            if (!answer) return null;
            const isCorrect = answers[question.id] === answer.optionId;
            return (
              <section key={question.id} className="border-surface-border space-y-2 rounded-xl border p-4">
                <p className={cn('text-xs font-bold', isCorrect ? 'text-app-accent' : 'text-on-surface-muted')}>
                  {isCorrect ? 'Correcta' : 'Para repasar'}
                </p>
                <h4 className="font-bold">{question.prompt}</h4>
                <p className="text-on-surface-muted text-sm">
                  Marcaste {answers[question.id].toUpperCase()}. Respuesta correcta {answer.optionId.toUpperCase()}.
                </p>
                <CourseBlocks blocks={answer.explanation} inset />
              </section>
            );
          })}
          <div className="flex flex-wrap gap-3">
            <button type="button" className={outlineButton} onClick={retryPractice}>
              Reintentar práctica
            </button>
            {nextSubject && (
              <button type="button" className={primaryButton} onClick={() => onNextSubject(nextSubject)}>
                Siguiente materia
              </button>
            )}
          </div>
        </article>
      ) : (
        <article className={readerCard}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 ref={examHeading} tabIndex={-1} className={cn('text-lg font-extrabold', readingHeading)}>
              Pregunta {questionIndex + 1} de {questions.length}
            </h3>
            <span className="text-on-surface-muted text-sm" aria-live="polite">
              {answered} de {questions.length} respondidas
            </span>
          </div>
          <progress
            max={questions.length}
            value={answered}
            aria-label="Preguntas respondidas"
            className="h-2 w-full accent-blue-700"
          />
          {questions.length > 1 && (
            <nav aria-label="Preguntas de la práctica" className="flex flex-wrap gap-2">
              {questions.map(({ id }, index) => (
                <button
                  key={id}
                  type="button"
                  aria-current={index === questionIndex ? 'step' : undefined}
                  aria-label={`Pregunta ${index + 1}${answers[id] ? ', respondida' : ', pendiente'}`}
                  onClick={() => selectQuestion(id)}
                  className={cn(
                    'flex size-11 items-center justify-center gap-0.5 rounded-lg border text-sm font-bold',
                    index === questionIndex
                      ? 'bg-surface-overlay border-app-accent text-app-accent'
                      : 'border-surface-border hover:bg-surface-overlay'
                  )}
                >
                  {index + 1}
                  {answers[id] && <Icon name="check" size="sm" aria-hidden />}
                </button>
              ))}
            </nav>
          )}
          {current.stimulus.length > 0 && <CourseBlocks blocks={current.stimulus} />}
          <fieldset className="min-w-0 space-y-2">
            <legend className="mb-3 text-lg leading-snug font-bold">{current.prompt}</legend>
            {current.options.map((option) => {
              const contentId = `${current.id}-option-${option.id}`;
              const selected = answers[current.id] === option.id;
              const plainText = option.blocks.every(({ type }) => type === 'text');

              return (
                <div
                  key={option.id}
                  className={cn(
                    'relative flex min-h-12 items-start gap-2 rounded-xl border py-2 pr-3 sm:pr-4',
                    selected
                      ? 'border-app-accent bg-surface-overlay'
                      : 'border-surface-border hover:bg-surface-overlay/45'
                  )}
                >
                  <label className="flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-l-xl pl-3">
                    <input
                      type="radio"
                      name={current.id}
                      value={option.id}
                      aria-describedby={contentId}
                      checked={selected}
                      onChange={() =>
                        storeCourseAttempt(lesson, (previous) => ({
                          ...previous,
                          answers: { ...previous.answers, [current.id]: option.id },
                        }))
                      }
                      className="relative z-1 size-4 shrink-0 accent-blue-700"
                    />
                    <span className="sr-only">Opción {option.id.toUpperCase()}</span>
                    {plainText && <span aria-hidden className="absolute inset-0 rounded-xl" />}
                    <span aria-hidden className="text-app-accent font-bold uppercase">
                      {option.id}.
                    </span>
                  </label>
                  <div id={contentId} className="min-w-0 flex-1 self-center">
                    <CourseBlocks blocks={option.blocks} inset />
                  </div>
                </div>
              );
            })}
          </fieldset>
          <div className="border-surface-border flex flex-wrap items-center justify-between gap-3 border-t pt-4">
            {questionIndex > 0 && (
              <button
                type="button"
                className={outlineButton}
                onClick={() => selectQuestion(questions[questionIndex - 1].id)}
              >
                Anterior
              </button>
            )}
            {questionIndex + 1 === questions.length ? (
              <button
                type="button"
                className={primaryButton}
                disabled={answered !== questions.length}
                onClick={() => {
                  storeCourseAttempt(lesson, (previous) => ({ ...previous, submitted: true, completed: true }));
                  focusHeading(examHeading);
                }}
              >
                Ver resultado
              </button>
            ) : (
              <button
                type="button"
                className={primaryButton}
                disabled={!answers[current.id]}
                onClick={() => selectQuestion(questions[questionIndex + 1].id)}
              >
                Siguiente pregunta
              </button>
            )}
          </div>
        </article>
      )}
    </section>
  );
}

export function CoursePrototype({ initialSubject }: { initialSubject?: string }) {
  const [selected, setSelected] = useState(
    () => catalog.subjects.find((subject) => subject.id === initialSubject) ?? catalog.subjects[0]
  );
  const lessonHeading = useRef<HTMLHeadingElement>(null);
  const snapshot = useSyncExternalStore(subscribeCourseProgress, courseProgressSnapshot, emptyCourseProgressSnapshot);
  const progress = useMemo(() => parseCourseProgress(snapshot), [snapshot]);
  const nextSubject = catalog.subjects[catalog.subjects.indexOf(selected) + 1];

  function pickSubject(subject: CourseSubject, focusReader = true) {
    if (subject.id === selected.id) return;
    setSelected(subject);
    const url = new URL(window.location.href);
    url.searchParams.set('materia', subject.id);
    window.history.replaceState(null, '', url);
    if (focusReader) requestAnimationFrame(() => lessonHeading.current?.focus());
  }

  return (
    <div className="bg-surface text-on-surface min-h-dvh">
      <a
        href="#course-reader"
        className="focus:bg-surface-elevated sr-only focus:not-sr-only focus:absolute focus:z-20 focus:p-3"
      >
        Saltar al lector
      </a>
      <header className="border-surface-border bg-surface-elevated border-b">
        <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-8">
          <Link href="/" aria-label="Inicio de ICFES Master">
            <BrandLockup />
          </Link>
          <span className="text-on-surface-muted flex items-center gap-1.5 text-xs font-semibold sm:text-sm">
            <span className="bg-brand-gold size-2 rounded-full" aria-hidden /> Datos de muestra
          </span>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 pt-4 pb-12 sm:px-8 sm:pt-9">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 sm:mb-6">
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-4xl">Cursos Saber 11</h1>
          <div className="flex flex-wrap gap-1.5">
            <Link
              href={`/prototipo-cursos/ruta/?area=${selected.id}`}
              className="text-app-accent hover:bg-surface-elevated focus-visible:outline-app-ring inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <Icon name="map" /> Explorar la ruta de estudio
            </Link>
            <Link
              href={`/prototipo-cursos/grados/?materia=${selected.id}`}
              className="text-app-accent hover:bg-surface-elevated focus-visible:outline-app-ring inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <Icon name="book-open" /> Grados 6.º a 11.º
            </Link>
          </div>
        </div>
        <div className="grid min-w-0 items-start gap-3 sm:gap-5 lg:grid-cols-[15rem_minmax(0,1fr)]">
          <SubjectNav current={selected} progress={progress} onPick={pickSubject} />
          <div id="course-reader" tabIndex={-1} className="min-w-0 outline-hidden">
            <CourseReader
              key={selected.id}
              subject={selected}
              attempt={readCourseAttempt(progress, selected.lesson)}
              lessonHeading={lessonHeading}
              nextSubject={nextSubject}
              onNextSubject={pickSubject}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
