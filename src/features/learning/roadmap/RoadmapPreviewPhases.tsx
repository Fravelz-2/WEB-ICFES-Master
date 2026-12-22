'use client';

import Link from 'next/link';
import { Icon } from '@/shared/components/Icon';
import { ScrollScenes } from '@/shared/components/ScrollScenes';
import { PhaseStageCard } from '@/features/learning/components/phases/PhaseStageCard';
import { COMPETENCY_PHASES, getLearningPhasesHref } from '@/features/learning/data/competencyPhases';
import { RoadmapHero } from './RoadmapHero';
import { getPreviewArea } from './roadmapPreviewData';
import { getLearningPhasesPreviewHref, getRoadmapPreviewHref } from './roadmapPreviewNavigation';
import { RoadmapPreviewAreaSelect } from './RoadmapPreviewAreaSelect';
import { useRoadmapPreviewProgress } from './roadmapPreviewProgress';
import styles from './Roadmap.module.css';

export function RoadmapPreviewPhases({ areaId, publicSample = false }: { areaId: string; publicSample?: boolean }) {
  const area = getPreviewArea(areaId);
  const completed = useRoadmapPreviewProgress();

  if (!area) return null;

  const mode = publicSample ? 'public' : 'sample';
  const lastPhase = COMPETENCY_PHASES[COMPETENCY_PHASES.length - 1];

  return (
    <ScrollScenes className={styles.roadmap} layoutKey={areaId}>
      <RoadmapHero
        areaId={areaId}
        label={area.name}
        title="Fases de aprendizaje"
        description="Explora los bloques de cada fase antes de entrar al recorrido de muestra."
      >
        <Link href={getRoadmapPreviewHref(areaId, undefined, mode)}>
          <Icon name="map" /> Volver a la ruta de muestra
        </Link>
        {!publicSample && <Link href={getLearningPhasesHref(areaId) + '?muestra=0'}>Ver catálogo actual</Link>}
      </RoadmapHero>

      <p className={styles.sampleStatus}>Ruta de muestra. Los avances y cofres se guardan solo en esta pestaña.</p>
      <RoadmapPreviewAreaSelect
        areaId={areaId}
        hrefForArea={(nextArea) => getLearningPhasesPreviewHref(nextArea, publicSample)}
      />
      <ol className="mt-5 grid gap-4">
        {area.phases.map((previewPhase, index) => {
          const phase = COMPETENCY_PHASES.find((item) => item.id === previewPhase.id);
          if (!phase) return null;
          const previous = area.phases[index - 1];
          const phaseDone = completed.has(previewPhase.exam.id);
          const status = phaseDone ? 'completed' : !previous || completed.has(previous.exam.id) ? 'active' : 'locked';
          const phaseStops = [
            ...previewPhase.blocks.flatMap((block) => [
              ...block.lessons.map((lesson) => lesson.id),
              block.exam.id,
              block.cumulativeExam.id,
            ]),
            previewPhase.exam.id,
          ];
          const completedCount = phaseStops.filter((id) => completed.has(id)).length;
          const lessonCount = previewPhase.blocks.reduce((total, block) => total + block.lessons.length, 0);
          return (
            <li key={phase.id} data-scroll-scene>
              <div data-scroll-layer>
                <PhaseStageCard
                  phase={phase}
                  status={status}
                  progressPercent={Math.round((completedCount / phaseStops.length) * 100)}
                  lessonCount={lessonCount}
                  areaFocus={previewPhase.summary}
                  blocks={previewPhase.blocks}
                  sectionId={phase.sectionId}
                  roadmapHref={getRoadmapPreviewHref(areaId, phase.sectionId, mode)}
                />
              </div>
            </li>
          );
        })}
      </ol>

      <Link href={getRoadmapPreviewHref(areaId, lastPhase.sectionId, mode)} className={styles.finalExamLink}>
        <Icon name="trophy" />
        <span>
          <strong>{area.exam.title}</strong>
          <small>Se abre al aprobar las tres fases.</small>
        </span>
        <Icon name="arrow-right" />
      </Link>
    </ScrollScenes>
  );
}
