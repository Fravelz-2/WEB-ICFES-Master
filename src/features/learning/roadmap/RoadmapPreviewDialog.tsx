'use client';

import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/shared/components/Icon';
import type { PreviewTarget } from './roadmapPreviewData';
import styles from './Roadmap.module.css';

const actionClass =
  'bg-app-accent text-app-on-accent min-h-11 cursor-pointer rounded-xl px-4 py-2 text-sm font-bold focus-visible:outline-2 focus-visible:outline-app-ring focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60';

export function RoadmapPreviewDialog({
  target,
  onClose,
  onComplete,
}: {
  target: PreviewTarget;
  onClose: () => void;
  onComplete: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const [showExam, setShowExam] = useState(target.type === 'exam');
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [result, setResult] = useState<number | null>(null);

  const exam = target.type === 'reward' ? null : target.type === 'lesson' ? target.lesson.exam : target.exam;
  const title =
    target.type === 'lesson' ? target.lesson.title : target.type === 'exam' ? target.exam.title : target.reward.title;

  useEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);

  useEffect(() => {
    if (result !== null) resultHeading.current?.focus();
  }, [result]);

  const close = () => dialog.current?.close();
  const submit = () => {
    if (!exam?.questions.length || Object.keys(answers).length !== exam.questions.length) return;
    const correct = exam.questions.filter((question, index) => answers[index] === question.answerIndex).length;
    const score = Math.round((100 * correct) / exam.questions.length);
    setResult(score);
    if (score >= 70) onComplete();
  };

  return (
    <dialog ref={dialog} className={styles.sampleDialog} aria-labelledby="sample-stop-title" onClose={onClose}>
      <div className="border-surface-border bg-surface-elevated sticky top-0 z-10 flex items-start justify-between gap-3 border-b px-4 py-4 sm:px-6">
        <div>
          <p className="text-app-accent text-xs font-semibold">Muestra local</p>
          <h2 id="sample-stop-title" className="text-on-surface mt-0.5 text-xl font-extrabold">
            {title}
          </h2>
        </div>
        <button
          type="button"
          onClick={close}
          className="border-surface-border text-on-surface grid size-10 shrink-0 cursor-pointer place-items-center rounded-lg border"
          aria-label="Cerrar detalle"
        >
          <Icon name="times" />
        </button>
      </div>
      <div className="text-on-surface space-y-4 px-4 py-5 sm:px-6">
        {target.type === 'lesson' && !showExam && (
          <>
            <p className="text-on-surface-muted text-sm">{target.lesson.minutes} min de lectura</p>
            {target.lesson.paragraphs.map((paragraph, index) => (
              <p key={index} className="leading-relaxed">
                {paragraph}
              </p>
            ))}
            <button type="button" className={actionClass} onClick={() => setShowExam(true)}>
              Abrir examen de lección
            </button>
          </>
        )}

        {target.type === 'reward' && (
          <>
            <p>{target.reward.description}</p>
            <button
              type="button"
              className={actionClass}
              onClick={() => {
                onComplete();
                close();
              }}
            >
              Abrir cofre
            </button>
          </>
        )}

        {showExam && exam && (
          <>
            <p className="text-on-surface-muted text-sm">
              {exam.questions.length} {exam.questions.length === 1 ? 'pregunta' : 'preguntas'} · {exam.lessonIds.length}{' '}
              {exam.lessonIds.length === 1 ? 'lección' : 'lecciones'} · Mínimo 70%
            </p>
            {result !== null && (
              <h3
                ref={resultHeading}
                tabIndex={-1}
                className="bg-surface-overlay rounded-xl p-3 text-lg font-bold focus:outline-none"
              >
                {result >= 70 ? 'Examen aprobado' : 'Repasa y vuelve a intentar'} · {result}%
              </h3>
            )}
            {exam.questions.map((question, index) => (
              <fieldset
                key={index}
                className="border-surface-border space-y-2 rounded-xl border p-3"
                disabled={result !== null}
              >
                <legend className="px-1 font-bold">{question.prompt}</legend>
                {question.options.map((option, optionIndex) => (
                  <label
                    key={optionIndex}
                    className="border-surface-border hover:bg-surface-overlay flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm"
                  >
                    <input
                      type="radio"
                      name={`choice-${index}`}
                      checked={answers[index] === optionIndex}
                      onChange={() => setAnswers((previous) => ({ ...previous, [index]: optionIndex }))}
                    />
                    <span>{option}</span>
                  </label>
                ))}
                {result !== null && (
                  <p className="text-on-surface-muted text-sm">
                    <strong>{question.options[question.answerIndex]}.</strong> {question.explanation}
                  </p>
                )}
              </fieldset>
            ))}
            {result === null ? (
              <button
                type="button"
                className={actionClass}
                onClick={submit}
                disabled={Object.keys(answers).length !== exam.questions.length || exam.questions.length === 0}
              >
                Calificar muestra
              </button>
            ) : result >= 70 ? (
              <button type="button" className={actionClass} onClick={close}>
                Volver al recorrido
              </button>
            ) : (
              <button
                type="button"
                className={actionClass}
                onClick={() => {
                  setAnswers({});
                  setResult(null);
                }}
              >
                Intentar de nuevo
              </button>
            )}
          </>
        )}
      </div>
    </dialog>
  );
}
