'use client';

import Link from 'next/link';
import { useState } from 'react';
import { buildLevelAssessmentUrl } from '@/features/auth/constants/skillLevelRoutes';
import { ROUTE_TO_500_PATH, ROUTE_TO_500_STEPS } from '@/features/learning/data/routeTo500';
import { Icon } from '@/shared/components/Icon';
import { cn } from '@/utils/cn';

import styles from '../pages/HomePage.module.css';

const shorterTitles = ['Cimentación', 'Relación', 'Maestría', 'Simulacro por materia', 'Simulacro global'];

export function RouteTo500TeaserSection() {
  const [stepIndex, setStepIndex] = useState(0);
  const active = ROUTE_TO_500_STEPS[stepIndex];

  return (
    <section
      id="ruta-al-500"
      aria-labelledby="ruta-500-title"
      className={cn(styles.section, 'border-surface-border bg-surface-via border-y')}
    >
      <div className={styles.container}>
        <div data-scroll-scene className="mb-9 sm:mb-12">
          <span className={styles.sectionMarker} data-scroll-marker aria-hidden />
          <h2 data-scroll-layer id="ruta-500-title" className={styles.sectionTitle}>
            Tu camino al 500
          </h2>
          <p data-scroll-layer className="text-on-surface-muted mt-4 max-w-prose leading-relaxed sm:text-lg">
            Avanza por competencias desde las primeras lecciones hasta el simulacro completo.
          </p>
        </div>

        <div
          data-scroll-scene
          className="border-surface-border bg-surface-elevated grid items-start gap-5 rounded-3xl border p-4 sm:p-6 lg:grid-cols-[0.8fr_1.2fr] lg:gap-7"
        >
          <ol data-scroll-layer aria-label="Etapas de la ruta al 500" className="grid gap-1.5">
            {ROUTE_TO_500_STEPS.map((step, index) => (
              <li key={step.id}>
                <button
                  type="button"
                  aria-pressed={stepIndex === index}
                  aria-controls="ruta-etapa-activa"
                  onClick={() => setStepIndex(index)}
                  className={cn(
                    'group flex min-h-13 w-full cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 text-left transition-colors sm:px-4',
                    stepIndex === index
                      ? 'border-app-ring/40 bg-surface-overlay text-on-surface'
                      : 'text-on-surface-muted hover:bg-surface-via border-transparent'
                  )}
                >
                  <span
                    className={cn(
                      'flex size-8 shrink-0 items-center justify-center rounded-lg text-sm font-extrabold tabular-nums',
                      stepIndex === index ? 'bg-cta-from text-app-on-accent' : 'bg-surface-via text-on-surface-muted'
                    )}
                  >
                    {step.order}
                  </span>
                  <span className="flex-1 text-sm font-bold sm:text-base">{shorterTitles[index]}</span>
                  <Icon name="chevron-right" size="sm" className={stepIndex === index ? 'text-app-accent' : ''} />
                </button>
              </li>
            ))}
          </ol>

          <article
            data-scroll-layer
            id="ruta-etapa-activa"
            aria-live="polite"
            className="border-surface-border bg-surface-overlay/55 flex min-h-65 flex-col justify-center rounded-2xl border p-5 sm:p-8"
          >
            <p className="text-app-accent flex items-center gap-2.5 text-sm font-bold">
              <Icon name={active.kind === 'learning' ? 'book-open' : 'clipboard-list'} size="sm" />
              {active.performanceLevels}
            </p>
            <h3 className="mt-3 text-2xl leading-tight font-extrabold tracking-tight sm:text-3xl">{active.title}</h3>
            <p className="text-on-surface-muted mt-3 max-w-prose leading-relaxed">{active.summary}</p>
          </article>
        </div>

        <div className="mt-7 flex flex-wrap items-center gap-3 sm:mt-9">
          <Link
            href={ROUTE_TO_500_PATH}
            className="bg-cta-from text-app-on-accent hover:bg-cta-to inline-flex min-h-11 items-center justify-center rounded-xl px-5 py-3 text-sm font-bold transition-colors"
          >
            Conoce la ruta al 500
          </Link>
          <Link
            href={buildLevelAssessmentUrl('demo')}
            prefetch={false}
            className="border-surface-border text-on-surface hover:bg-surface-overlay inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-5 py-3 text-sm font-semibold transition-colors"
          >
            <Icon name="clipboard-list" size="sm" />
            Evaluación de nivel
          </Link>
        </div>
      </div>
    </section>
  );
}
