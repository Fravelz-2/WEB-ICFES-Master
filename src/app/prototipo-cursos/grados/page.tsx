import type { Metadata } from 'next';
import Link from 'next/link';
import { BrandLockup } from '@/shared/components/BrandLockup';
import { Icon } from '@/shared/components/Icon';
import { ScrollScenes } from '@/shared/components/ScrollScenes';
import { CourseBlocks } from '@/features/course-prototype/CourseBlocks';
import type { Block } from '@/features/course-prototype/types';
import guide from '@/features/course-prototype/grade-guide.json';
import { getAreaInfo } from '@/shared/constants/areaInfo';
import { COMPETENCY_PHASES } from '@/features/learning/data/competencyPhases';
import { cn } from '@/utils/cn';

export const metadata: Metadata = {
  title: 'Lecciones de 6.º a 11.º',
  description: 'Explora las lecciones de ICFES Master por grado y materia.',
  robots: { index: false, follow: false },
};

const gradeNumbers = [6, 7, 8, 9, 10, 11] as const;
const route = '/prototipo-cursos/grados/';

const filterClass =
  'border-surface-border hover:bg-surface-overlay focus-visible:outline-app-ring inline-flex min-h-11 items-center justify-center rounded-xl border px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2';
const selectedClass = 'border-app-accent bg-app-ring/12 text-app-accent';

export default async function GradeGuidePage({
  searchParams,
}: {
  searchParams: Promise<{ grado?: string | string[]; materia?: string | string[] }>;
}) {
  const query = await searchParams;
  const grade = gradeNumbers.find((number) => String(number) === query.grado) ?? gradeNumbers[0];
  const area = guide.areas.find(({ id }) => id === query.materia) ?? guide.areas[0];
  const lessons = area.lessonsByGrade[grade];
  const phase = COMPETENCY_PHASES[Math.floor((grade - 6) / 2)];
  const gradeHref = (number: number, areaId: string) => `${route}?grado=${number}&materia=${areaId}`;

  return (
    <div className="bg-surface text-on-surface min-h-dvh">
      <header className="border-surface-border bg-surface-elevated border-b">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-8">
          <Link href="/" aria-label="Inicio de ICFES Master">
            <BrandLockup />
          </Link>
          <Link
            href={`/prototipo-cursos/?materia=${area.id}`}
            className="text-app-accent inline-flex min-h-11 items-center gap-2 font-semibold"
          >
            <Icon name="arrow-left" />
            <span>
              Cursos<span className="hidden sm:inline"> de muestra</span>
            </span>
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-6xl space-y-5 px-4 py-4 sm:space-y-7 sm:px-8 sm:py-9">
        <header className="border-surface-border from-surface-elevated to-surface-overlay grid items-center gap-3 rounded-2xl rounded-bl-md border bg-linear-to-br p-4 sm:gap-5 sm:rounded-3xl sm:rounded-bl-lg sm:p-7 md:grid-cols-[1fr_auto]">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-balance sm:text-4xl lg:text-5xl">
              Lecciones de 6.º a 11.º
            </h1>
            <p className="text-on-surface-muted mt-2 max-w-[64ch] text-sm leading-relaxed sm:text-base">
              Elige un grado y una materia para repasar con ejemplos resueltos.
            </p>
          </div>
          <Link
            href={`/prototipo-cursos/ruta/?area=${area.id}&etapa=${phase.sectionId}&grado=${grade}`}
            className="border-surface-border bg-surface-elevated text-app-accent hover:bg-surface-overlay inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-4 text-sm font-bold"
          >
            <Icon name="map" /> Recorrido interactivo
          </Link>
        </header>
        <div className="grid gap-5 sm:gap-7 lg:grid-cols-[18rem_minmax(0,1fr)]">
          <aside className="space-y-3 sm:space-y-5 lg:sticky lg:top-5 lg:self-start" aria-label="Filtros de lecciones">
            <nav aria-label="Grados" className="space-y-2 sm:space-y-3">
              <h2 className="font-bold">Grado</h2>
              <div className="grid max-w-md grid-cols-6 gap-1">
                {gradeNumbers.map((number) => (
                  <Link
                    key={number}
                    href={gradeHref(number, area.id)}
                    prefetch={false}
                    aria-current={number === grade ? 'page' : undefined}
                    className={cn(filterClass, 'min-w-0 px-0 tabular-nums', number === grade && selectedClass)}
                  >
                    {number}.º
                  </Link>
                ))}
              </div>
            </nav>
            <nav aria-label="Materias" className="space-y-2 sm:space-y-3">
              <h2 className="font-bold">Materia</h2>
              <div className="flex flex-wrap gap-2 lg:flex-col">
                {guide.areas.map((subject) => (
                  <Link
                    key={subject.id}
                    href={gradeHref(grade, subject.id)}
                    prefetch={false}
                    aria-current={subject.id === area.id ? 'page' : undefined}
                    className={cn(
                      filterClass,
                      'justify-start gap-2 px-2.5 sm:px-3',
                      subject.id === area.id && selectedClass
                    )}
                  >
                    <Icon
                      aria-hidden
                      name={getAreaInfo(subject.id).icon}
                      className={cn(getAreaInfo(subject.id).textColor, 'hidden min-[400px]:inline-flex')}
                    />
                    {subject.title}
                  </Link>
                ))}
              </div>
            </nav>
          </aside>
          <section aria-labelledby="study-grade-lessons" className="min-w-0">
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h2 id="study-grade-lessons" className="text-2xl font-bold tracking-tight">
                {area.title} · {grade}.º
              </h2>
              <span className="text-on-surface-muted text-sm">{lessons.length} lecciones</span>
            </div>
            <ScrollScenes layoutKey={`${area.id}-${grade}`}>
              <ol className="space-y-2 sm:space-y-3">
                {lessons.map((lesson, index) => (
                  <li key={lesson.id} data-scroll-scene>
                    <details
                      data-scroll-layer
                      className="group border-surface-border bg-surface-elevated open:border-app-accent/45 rounded-2xl border"
                      open={index === 0}
                    >
                      <summary className="hover:bg-surface-overlay focus-visible:outline-app-ring flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 rounded-2xl p-4 focus-visible:outline-2 focus-visible:outline-offset-2 [&::-webkit-details-marker]:hidden">
                        <span
                          aria-hidden="true"
                          className="bg-surface-overlay text-app-accent group-open:bg-cta-from group-open:text-app-on-accent grid size-9 shrink-0 place-items-center rounded-xl rounded-bl-sm text-sm font-extrabold tabular-nums"
                        >
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="sr-only">Lección {index + 1}. </span>
                          <span className="text-app-accent block text-xs font-semibold">
                            {lesson.topic} · {lesson.minutes} min
                          </span>
                          <span className="mt-0.5 block font-bold">{lesson.title}</span>
                        </span>
                        <Icon
                          name="chevron-down"
                          className="text-app-accent shrink-0 group-open:rotate-180 motion-safe:transition-transform"
                        />
                      </summary>
                      <div className="border-surface-border space-y-4 border-t p-4 sm:p-6">
                        <p className="text-on-surface-muted leading-relaxed">{lesson.objective}</p>
                        <CourseBlocks blocks={lesson.blocks as Block[]} />
                      </div>
                    </details>
                  </li>
                ))}
              </ol>
            </ScrollScenes>
          </section>
        </div>
      </main>
    </div>
  );
}
