'use client';

import { useRouter } from 'next/navigation';
import { COMPETENCY_PHASES } from '@/features/learning/data/competencyPhases';
import { roadmapPreviewAreas } from './roadmapPreviewData';
import styles from './Roadmap.module.css';

export function RoadmapPreviewAreaSelect({
  areaId,
  hrefForArea,
}: {
  areaId: string;
  hrefForArea: (areaId: string) => string;
}) {
  const router = useRouter();
  return (
    <label className={styles.areaSelect}>
      Materia
      <select aria-label="Materia" value={areaId} onChange={(event) => router.push(hrefForArea(event.target.value))}>
        {roadmapPreviewAreas.map((area) => (
          <option key={area.id} value={area.id}>
            {area.name}
          </option>
        ))}
      </select>
    </label>
  );
}

export function RoadmapPreviewPhaseSelect({
  sectionId,
  hrefForPhase,
}: {
  sectionId: string;
  hrefForPhase: (sectionId: string) => string;
}) {
  const router = useRouter();
  return (
    <label className={`${styles.areaSelect} ${styles.mobilePhaseSelect}`}>
      Fase
      <select aria-label="Fase" value={sectionId} onChange={(event) => router.push(hrefForPhase(event.target.value))}>
        {COMPETENCY_PHASES.map((phase) => (
          <option key={phase.id} value={phase.sectionId}>
            {phase.title.replace('Fase de ', '')}
          </option>
        ))}
      </select>
    </label>
  );
}
