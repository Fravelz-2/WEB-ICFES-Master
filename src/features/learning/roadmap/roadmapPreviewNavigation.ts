import { COMPETENCY_PHASES, getLearningPhasesHref, getRoadmapHref } from '@/features/learning/data/competencyPhases';

const publicSamplePath = '/prototipo-cursos/ruta';

export function getRoadmapPreviewHref(
  areaId: string,
  sectionId = COMPETENCY_PHASES[0].sectionId,
  mode: 'sample' | 'catalog' | 'public' = 'sample'
) {
  if (mode === 'public') {
    return `${publicSamplePath}?${new URLSearchParams({ area: areaId, etapa: sectionId })}`;
  }
  return `${getRoadmapHref(sectionId, areaId)}&muestra=${mode === 'sample' ? 1 : 0}`;
}

export function getLearningPhasesPreviewHref(areaId: string, publicSample = false) {
  return publicSample
    ? `${publicSamplePath}?${new URLSearchParams({ area: areaId, vista: 'fases' })}`
    : `${getLearningPhasesHref(areaId)}?muestra=1`;
}
