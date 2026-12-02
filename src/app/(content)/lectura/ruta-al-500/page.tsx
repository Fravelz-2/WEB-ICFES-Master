import type { Metadata } from 'next';
import Link from 'next/link';
import { RouteTo500ClaritySection } from '@/features/learning/components/routeTo500/RouteTo500ClaritySection';
import { ROUTE_TO_500_STEPS } from '@/features/learning/data/routeTo500';

export const metadata: Metadata = { title: 'Ruta al 500' };

export default function PublicRouteGuide() {
  return (
    <article className="mx-auto max-w-3xl space-y-8 px-4 sm:px-6">
      <Link href="/lectura/" className="text-app-accent inline-flex min-h-11 items-center font-semibold">
        Volver a las guías de preparación
      </Link>
      <header className="border-surface-border bg-surface-via rounded-3xl border p-5 sm:p-8">
        <h1 className="text-on-surface text-3xl font-bold tracking-tight sm:text-4xl">Ruta al 500</h1>
        <p className="text-on-surface-muted mt-3 max-w-xl leading-relaxed">
          Practica desde los fundamentos, aprende a relacionar información y pon a prueba lo aprendido en situaciones
          nuevas. Cada fase tiene lecciones, bloques y un cierre.
        </p>
        <Link
          href="/prototipo-cursos/ruta/?area=lectura-critica&etapa=facil"
          className="bg-app-accent text-app-on-accent mt-5 inline-flex min-h-11 items-center rounded-xl px-4 font-bold"
        >
          Explorar una fase de muestra
        </Link>
      </header>
      <section aria-labelledby="guide-steps-title">
        <h2 id="guide-steps-title" className="text-on-surface mb-4 text-xl font-bold">
          Cómo avanzar
        </h2>
        <ol className="divide-surface-border divide-y">
          {ROUTE_TO_500_STEPS.map((step) => (
            <li key={step.id} className="grid grid-cols-[2rem_1fr] gap-3 py-4">
              <span className="bg-surface-via text-app-accent grid size-8 place-items-center rounded-lg font-bold">
                {step.order}
              </span>
              <div>
                <h3 className="text-on-surface font-bold">{step.title}</h3>
                <p className="text-on-surface-muted mt-1 text-sm leading-relaxed">{step.summary}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
      <RouteTo500ClaritySection />
    </article>
  );
}
