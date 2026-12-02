import type { Metadata } from 'next';
import Link from 'next/link';
import { BrandLockup } from '@/shared/components/BrandLockup';
import { Icon } from '@/shared/components/Icon';
import { isPhasesAreaSlug } from '@/features/learning/data/competencyPhases';
import { RoadmapPreview } from '@/features/learning/roadmap/RoadmapPreview';
import { RoadmapPreviewPhases } from '@/features/learning/roadmap/RoadmapPreviewPhases';

export const metadata: Metadata = {
  title: 'Ruta de aprendizaje de muestra',
  description: 'Explora fases, lecciones y evaluaciones de ICFES Master con datos de muestra.',
  robots: { index: false, follow: false },
};

export default async function PublicRoadmapPreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ area?: string | string[]; etapa?: string | string[]; vista?: string | string[] }>;
}) {
  const { area, etapa, vista } = await searchParams;
  const areaId = typeof area === 'string' && isPhasesAreaSlug(area) ? area : 'matematicas';
  const sectionId = typeof etapa === 'string' ? etapa : undefined;

  return (
    <div className="bg-surface min-h-dvh">
      <header className="border-surface-border bg-surface-elevated mb-5 border-b">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 p-3 sm:p-4">
          <Link href="/" aria-label="Inicio de ICFES Master" className="rounded-xl">
            <BrandLockup className="gap-2" />
          </Link>
          <Link
            href="/prototipo-cursos/"
            aria-label="Prototipo de cursos"
            className="text-app-accent flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-semibold"
          >
            <Icon name="arrow-left" /> Cursos
          </Link>
        </div>
      </header>
      <main>
        {vista === 'fases' ? (
          <RoadmapPreviewPhases areaId={areaId} publicSample />
        ) : (
          <RoadmapPreview areaId={areaId} sectionId={sectionId} publicSample />
        )}
      </main>
    </div>
  );
}
