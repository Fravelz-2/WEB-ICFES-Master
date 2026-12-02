'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { COMPETENCY_PHASES } from '@/features/learning/data/competencyPhases';
import { Icon } from '@/shared/components/Icon';
import { AreaPath } from './AreaPath';
import { RoadmapHero } from './RoadmapHero';
import { RoadmapPreviewDialog } from './RoadmapPreviewDialog';
import { getPreviewArea, getRoadmapPreview } from './roadmapPreviewData';
import { RoadmapPreviewAreaSelect, RoadmapPreviewPhaseSelect } from './RoadmapPreviewAreaSelect';
import { getLearningPhasesPreviewHref, getRoadmapPreviewHref } from './roadmapPreviewNavigation';
import { markPreviewCompleted, useRoadmapPreviewProgress } from './roadmapPreviewProgress';
import styles from './Roadmap.module.css';

export function RoadmapPreview({
  areaId,
  sectionId,
  publicSample = false,
}: {
  areaId: string;
  sectionId?: string;
  publicSample?: boolean;
}) {
  const area = getPreviewArea(areaId);
  const completed = useRoadmapPreviewProgress();
  const [openStop, setOpenStop] = useState<string>();
  const preview = useMemo(
    () => (area ? getRoadmapPreview(area, sectionId, completed) : undefined),
    [area, sectionId, completed]
  );

  if (!area || !preview) return null;

  const activePhase = COMPETENCY_PHASES.find((phase) => phase.id === preview.phase.id) ?? COMPETENCY_PHASES[0];
  const mode = publicSample ? 'public' : 'sample';
  const target = openStop ? preview.targets.get(openStop) : undefined;

  return (
    <div className={styles.roadmap}>
      <RoadmapHero
        areaId={areaId}
        label={`${area.name} · Fase ${activePhase.order} de ${COMPETENCY_PHASES.length}`}
        title={preview.phase.title}
        description={preview.phase.summary}
      >
        <Link href={getLearningPhasesPreviewHref(areaId, publicSample)}>
          <Icon name="map" /> Ver fases
        </Link>
        {!publicSample && (
          <Link href={getRoadmapPreviewHref(areaId, activePhase.sectionId, 'catalog')}>Ver catálogo actual</Link>
        )}
      </RoadmapHero>
      <p className={styles.sampleStatus}>Ruta de muestra. Los avances y cofres se guardan solo en esta pestaña.</p>
      <div className={styles.sampleControls}>
        <RoadmapPreviewAreaSelect
          areaId={areaId}
          hrefForArea={(nextArea) => getRoadmapPreviewHref(nextArea, activePhase.sectionId, mode)}
        />
        <RoadmapPreviewPhaseSelect
          sectionId={activePhase.sectionId}
          hrefForPhase={(nextPhase) => getRoadmapPreviewHref(areaId, nextPhase, mode)}
        />
      </div>
      <nav className={styles.phaseNav} aria-label="Fases de la muestra">
        {COMPETENCY_PHASES.map((phase) => (
          <Link
            key={phase.id}
            href={getRoadmapPreviewHref(areaId, phase.sectionId, mode)}
            aria-current={phase.id === activePhase.id ? 'page' : undefined}
          >
            {phase.title}
          </Link>
        ))}
      </nav>
      <AreaPath areaId={areaId} sections={[preview.section]} onNodeClick={(node) => setOpenStop(node.id)} />
      {target && openStop && (
        <RoadmapPreviewDialog
          key={openStop}
          target={target}
          onClose={() => setOpenStop(undefined)}
          onComplete={() => markPreviewCompleted(openStop)}
        />
      )}
    </div>
  );
}
