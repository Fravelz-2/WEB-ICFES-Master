'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Icon } from '@/shared/components/Icon';
import { PhasesPageSkeleton } from '@/shared/components/PageSkeletons';
import { getPracticaHrefForRoadmapArea } from '@/shared/constants';
import { useDashboardShell } from '@/features/dashboard/shell';
import { getSimulacroCompletoSectionHref } from '@/features/exam/utils/simulacroNavigation';
import { COMPETENCY_PHASES, isPhasesAreaSlug } from '../data/competencyPhases';
import { ROUTE_TO_500_PATH } from '../data/routeTo500';
import { getSectionProgress, resolvePhaseStatuses } from '../data/phaseProgressUtils';
import { PhaseStageCardContainer } from '../components/phases/PhaseStageCardContainer';
import { usePhaseSkips } from '../hooks/usePhaseSkips';
import { RoadmapHero } from '../roadmap/RoadmapHero';
import { getLearningPhasesPreviewHref } from '../roadmap/roadmapPreviewNavigation';
import styles from '../roadmap/Roadmap.module.css';

const RoadmapPreviewPhases = dynamic(
  () => import('../roadmap/RoadmapPreviewPhases').then((module) => module.RoadmapPreviewPhases),
  {
    loading: () => <PhasesPageSkeleton />,
  }
);

export function LearningPhasesPage() {
  const sampleParam = useSearchParams().get('muestra');
  const { currentArea, currentAreaData, sections, pathLoading } = useDashboardShell();
  const { skippedSectionIds } = usePhaseSkips(currentArea);
  const hasPublishedLessons = sections.some((section) =>
    section.nodes.some((node) => node.type === 'lesson' && node.catalogSource !== 'static-fallback')
  );

  const sampleAvailable = isPhasesAreaSlug(currentArea);
  if (sampleAvailable && (sampleParam === '1' || (sampleParam !== '0' && !pathLoading && !hasPublishedLessons))) {
    return <RoadmapPreviewPhases areaId={currentArea} />;
  }

  if (pathLoading && sections.length === 0) return <PhasesPageSkeleton />;

  const phaseStatuses = resolvePhaseStatuses(COMPETENCY_PHASES, sections, skippedSectionIds);
  const areaExamHref = getPracticaHrefForRoadmapArea(currentArea);

  return (
    <div className={styles.roadmap}>
      <RoadmapHero
        areaId={currentArea}
        label={currentAreaData.name}
        title="Fases de aprendizaje"
        description="Cada fase reúne bloques temáticos. Abre sus detalles para saber qué vas a practicar."
      >
        <Link href={ROUTE_TO_500_PATH}>
          <Icon name="map" /> Guía Ruta al 500
        </Link>
        {sampleAvailable && <Link href={getLearningPhasesPreviewHref(currentArea)}>Probar ruta de muestra</Link>}
      </RoadmapHero>

      <ol className="mt-5 grid gap-4">
        {COMPETENCY_PHASES.map((phase) => {
          const section = sections.find((item) => item.id === phase.sectionId);
          const { percent } = getSectionProgress(section);
          const status = phaseStatuses.get(phase.id) ?? 'upcoming';
          const skippedByExam = skippedSectionIds.has(phase.sectionId);

          return (
            <li key={phase.id}>
              <PhaseStageCardContainer
                phase={phase}
                status={status}
                progressPercent={skippedByExam ? 100 : percent}
                section={section}
                areaId={currentArea}
                areaFocus={sampleAvailable ? phase.areaFocus[currentArea] : undefined}
                skippedByExam={skippedByExam}
              />
            </li>
          );
        })}
      </ol>

      {areaExamHref && (
        <Link href={areaExamHref} className={styles.finalExamLink}>
          <Icon name="trophy" />
          <span>
            <strong>Práctica general de {currentAreaData.name}</strong>
            <small>Repasa las competencias de las tres fases.</small>
          </span>
          <Icon name="arrow-right" />
        </Link>
      )}

      <Link href={getSimulacroCompletoSectionHref()} className={styles.finalExamLink}>
        <Icon name="clipboard-list" />
        <span>
          <strong>Simulacro de las cinco materias</strong>
          <small>Configura una práctica integral.</small>
        </span>
        <Icon name="arrow-right" />
      </Link>
    </div>
  );
}
