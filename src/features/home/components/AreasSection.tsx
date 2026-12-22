'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { formatPublishedCoverageLabel, isAreaCoverageEmpty } from '@/features/exam/utils/areaCoverage';
import { getSimulacroAreaHref, getSimulacroCompletoHref } from '@/features/exam/utils/simulacroNavigation';
import { AREAS } from '@/features/home/data';
import { Icon } from '@/shared/components/Icon';
import { cn } from '@/utils/cn';

import styles from '../pages/HomePage.module.css';

export function AreasSection() {
  const [coverage, setCoverage] = useState<Record<string, number> | null>(null);

  useEffect(() => {
    const abort = new AbortController();
    void fetch('/api/exam/coverage/', { signal: abort.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('coverage request failed');
        return (await response.json()) as { coverage?: Record<string, number> };
      })
      .then((data) => {
        if (!abort.signal.aborted) setCoverage(data.coverage ?? {});
      })
      .catch(() => {
        if (!abort.signal.aborted) setCoverage({});
      });

    return () => abort.abort();
  }, []);

  return (
    <section id="areas" aria-labelledby="areas-title" className={cn(styles.section, 'bg-surface')}>
      <div className={styles.container}>
        <div data-scroll-scene className="mb-9 sm:mb-12">
          <span className={styles.sectionMarker} data-scroll-marker aria-hidden />
          <h2 data-scroll-layer id="areas-title" className={styles.sectionTitle}>
            Practica por área
          </h2>
          <p data-scroll-layer className="text-on-surface-muted mt-4 max-w-prose leading-relaxed sm:text-lg">
            Elige una de las cinco áreas del Saber 11° para empezar a estudiar.
          </p>
          <Link
            href="/prototipo-cursos/grados/"
            data-scroll-layer
            className="text-app-accent mt-2 inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-bold hover:underline"
          >
            <Icon name="book-open" /> Explorar lecciones de 6.º a 11.º <Icon name="arrow-right" size="sm" />
          </Link>
        </div>

        <ul className="grid gap-4 min-[380px]:grid-cols-2 sm:gap-5 lg:grid-cols-5">
          {AREAS.map((area) => {
            const publishedCount = coverage?.[area.id] ?? 0;
            const hasPractice = coverage !== null && !isAreaCoverageEmpty(publishedCount);
            const practiceHref = hasPractice ? getSimulacroAreaHref(area.id) : null;

            return (
              <li key={area.id} data-scroll-scene className="min-w-0">
                <Link
                  data-scroll-layer
                  href={practiceHref ?? { pathname: '/prototipo-cursos', query: { materia: area.id } }}
                  prefetch={false}
                  className={cn(
                    'bg-surface-elevated border-surface-border group flex h-full flex-col rounded-2xl border p-5 sm:p-6',
                    styles.cardAction
                  )}
                >
                  <span
                    className={cn(
                      'bg-surface-overlay flex size-11 items-center justify-center rounded-2xl',
                      area.textColor
                    )}
                  >
                    <Icon name={area.icon} size="lg" />
                  </span>
                  <h3 className="mt-4 text-base leading-snug font-extrabold sm:text-lg">{area.name}</h3>
                  <p className="text-on-surface-muted mt-2 flex-1 text-sm leading-relaxed">{area.description}</p>
                  {practiceHref && (
                    <p className="text-on-surface-muted mt-4 text-xs font-semibold">
                      {formatPublishedCoverageLabel(publishedCount)}
                    </p>
                  )}
                  <span className="text-app-accent mt-4 flex min-h-5 items-center justify-between gap-2 text-sm font-bold">
                    {practiceHref ? 'Practicar' : 'Ver lección'}
                    <Icon
                      name="arrow-right"
                      size="sm"
                      className="motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5"
                    />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>

        <div
          data-scroll-scene
          className="border-surface-border bg-surface-overlay mt-9 flex flex-wrap items-center justify-between gap-5 rounded-2xl border p-5 sm:mt-12 sm:p-7"
        >
          <div data-scroll-layer className="flex items-start gap-4">
            <span className="bg-brand-gold text-brand-navy flex size-11 shrink-0 items-center justify-center rounded-xl">
              <Icon name="clipboard-list" size="lg" />
            </span>
            <div>
              <h3 className="text-base font-extrabold sm:text-lg">Simulacro completo</h3>
              <p className="text-on-surface-muted mt-1 text-sm leading-relaxed">
                Entrena con tiempo limitado y mide tu desempeño en las cinco áreas.
              </p>
            </div>
          </div>
          <Link
            data-scroll-layer
            href={getSimulacroCompletoHref()}
            className="bg-cta-from text-app-on-accent hover:bg-cta-to inline-flex min-h-11 items-center rounded-xl px-4 py-3 text-sm font-bold transition-colors"
          >
            Hacer simulacro completo
          </Link>
        </div>
      </div>
    </section>
  );
}
