'use client';

import Link from 'next/link';
import { useContentVariant } from '@/features/content/components/ContentPageShell';
import { Icon } from '@/shared/components/Icon';
import { cn } from '@/utils/cn';
import { LecturaSectionCard } from '../components/LecturaSectionCard';
import { LECTURA_PAGE_SHELL_CLASS, LECTURA_SECTIONS } from '../constants';
import { useLecturaRead } from '../hooks/useLecturaRead';

export function LecturaPage() {
  const trackReading = useContentVariant() === 'full';
  const { isRead, readSections } = useLecturaRead();
  const readCount = trackReading ? readSections.length : 0;
  const totalCount = LECTURA_SECTIONS.length;
  const nextGuide = trackReading ? LECTURA_SECTIONS.find((section) => !isRead(section.id)) : LECTURA_SECTIONS[0];
  const nextHref = (trackReading ? nextGuide?.path : (nextGuide?.publicPath ?? nextGuide?.path)) ?? '/simulacro/';
  const nextLabel = nextGuide ? (readCount === 0 ? 'Empieza por esta guía' : 'Siguiente guía') : 'Siguiente paso';

  return (
    <div className={cn(LECTURA_PAGE_SHELL_CLASS, 'max-w-4xl space-y-9')}>
      <header className="border-surface-border bg-surface-via/65 grid items-end gap-6 rounded-3xl border px-5 py-6 sm:px-7 md:grid-cols-[1fr_16rem] md:px-9 md:py-9">
        <div>
          <div className="bg-app-ring/12 text-app-accent mb-4 inline-grid size-11 place-items-center rounded-2xl">
            <Icon name="book-open" />
          </div>
          <h1 className="text-on-surface text-3xl font-bold tracking-tight sm:text-4xl">Guías de preparación</h1>
          <p className="text-on-surface-muted mt-3 max-w-xl leading-relaxed">
            Encuentra tu punto de partida, organiza la práctica y consulta lo que necesitas para presentar Saber 11°.
          </p>
          {trackReading && (
            <div className="mt-6 max-w-80 space-y-2">
              <label htmlFor="reading-guide-progress" className="text-on-surface-muted block text-sm font-semibold">
                {readCount} de {totalCount} guías leídas
              </label>
              <progress
                id="reading-guide-progress"
                className="accent-app-accent block h-2 w-full"
                value={readCount}
                max={totalCount}
              />
            </div>
          )}
        </div>
        <Link
          href={nextHref}
          className="border-surface-border bg-surface-elevated hover:border-app-accent focus-visible:outline-app-accent group grid gap-1.5 rounded-2xl border p-4 focus-visible:outline-2 focus-visible:outline-offset-2 sm:p-5"
        >
          <span className="text-app-accent text-sm font-semibold">{nextLabel}</span>
          <span className="text-on-surface flex items-center justify-between gap-3 text-base font-bold">
            {nextGuide?.title ?? 'Practica por materia'}
            <Icon name="arrow-right" className="text-app-accent transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>
      </header>

      <nav aria-label="Secciones de lectura">
        <h2 className="text-on-surface mb-4 text-xl font-bold">Elige una guía</h2>
        <div className="grid gap-4 min-[640px]:grid-cols-2">
          {LECTURA_SECTIONS.map((section) => (
            <LecturaSectionCard
              key={section.id}
              section={section}
              href={trackReading ? section.path : (section.publicPath ?? section.path)}
              isRead={trackReading && isRead(section.id)}
            />
          ))}
        </div>
      </nav>
    </div>
  );
}
