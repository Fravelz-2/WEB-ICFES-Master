import catalog from '@/features/learning/data/roadmap-preview.json';
import { COMPETENCY_PHASES } from '@/features/learning/data/competencyPhases';
import type { PathNodeData, PathSection } from './AreaPath';
import type { RouteStopKind } from './PathNode';

export type PreviewExam = (typeof catalog.areas)[number]['exam'];
type PreviewArea = (typeof catalog.areas)[number];
type PreviewPhase = PreviewArea['phases'][number];
type PreviewBlock = PreviewPhase['blocks'][number];
type PreviewLesson = PreviewBlock['lessons'][number];
type PreviewReward = PreviewBlock['reward'];

export type PreviewTarget =
  | { type: 'lesson'; lesson: PreviewLesson }
  | { type: 'exam'; exam: PreviewExam }
  | { type: 'reward'; reward: PreviewReward };

export const roadmapPreviewAreas = catalog.areas.map(({ id, name }) => ({ id, name }));

export function getPreviewArea(areaId: string): PreviewArea | undefined {
  return catalog.areas.find((area) => area.id === areaId);
}

export function getRoadmapPreview(
  area: PreviewArea,
  sectionId: string | undefined,
  completed: ReadonlySet<string>
): { section: PathSection; targets: Map<string, PreviewTarget>; phase: PreviewPhase } {
  const activePhase =
    area.phases.find((phase) =>
      COMPETENCY_PHASES.some((item) => item.sectionId === sectionId && item.id === phase.id)
    ) ?? area.phases[0];
  const phaseIndex = area.phases.indexOf(activePhase);
  const nodes: PathNodeData[] = [];
  const targets = new Map<string, PreviewTarget>();
  const blocks = new Map<string, { title: string; summary: string }>();
  let hasNext = false;

  const addStop = (
    node: { id: string; title: string },
    kind: RouteStopKind,
    available: boolean,
    target: PreviewTarget,
    options: { blockId?: string; detail?: string; lockedNote?: string } = {}
  ) => {
    const done = completed.has(node.id);
    const next = !done && available && !hasNext && kind !== 'reward';
    if (next) hasNext = true;

    targets.set(node.id, target);
    nodes.push({
      id: node.id,
      title: node.title,
      blockId: options.blockId,
      routeKind: kind,
      routeNote: available ? options.detail : options.lockedNote,
      status: done ? 'completed' : !available ? 'locked' : next ? 'current' : 'pending',
    });
  };

  const previousPhase = area.phases[phaseIndex - 1];
  let openBlock = !previousPhase || completed.has(previousPhase.exam.id);

  for (const block of activePhase.blocks) {
    blocks.set(block.id, { title: block.title, summary: block.summary });
    let openLesson = openBlock;

    for (const lesson of block.lessons) {
      addStop(
        lesson,
        'lesson',
        openLesson,
        { type: 'lesson', lesson },
        {
          blockId: block.id,
          detail: `${lesson.minutes} min y examen`,
          lockedNote: 'Completa el paso anterior',
        }
      );
      openLesson = openLesson && completed.has(lesson.id);
    }

    addStop(
      block.exam,
      'block',
      openLesson,
      { type: 'exam', exam: block.exam },
      {
        blockId: block.id,
        detail: `${block.lessons.length} lecciones del bloque`,
        lockedNote: 'Completa las lecciones del bloque',
      }
    );

    const openCumulative = openLesson && completed.has(block.exam.id);
    addStop(
      block.cumulativeExam,
      'cumulative',
      openCumulative,
      { type: 'exam', exam: block.cumulativeExam },
      {
        blockId: block.id,
        detail: `${block.cumulativeExam.lessonIds.length} lecciones de la materia`,
        lockedNote: 'Aprueba el examen del bloque',
      }
    );

    openBlock = openCumulative && completed.has(block.cumulativeExam.id);
    addStop(
      block.reward,
      'reward',
      openBlock,
      { type: 'reward', reward: block.reward },
      {
        blockId: block.id,
        detail: 'Abrir cofre de muestra',
        lockedNote: 'Aprueba los dos exámenes',
      }
    );
  }

  addStop(
    activePhase.exam,
    'phase',
    openBlock,
    { type: 'exam', exam: activePhase.exam },
    {
      detail: 'Todas las lecciones de esta fase',
      lockedNote: 'Completa los bloques de la fase',
    }
  );

  if (phaseIndex === area.phases.length - 1) {
    addStop(
      area.exam,
      'area',
      openBlock && completed.has(activePhase.exam.id),
      { type: 'exam', exam: area.exam },
      {
        detail: `Abarca las ${area.phases.length} fases`,
        lockedNote: 'Aprueba todos los exámenes de fase',
      }
    );
  }

  return {
    section: {
      id: sectionId ?? COMPETENCY_PHASES[0].sectionId,
      title: activePhase.title,
      description: activePhase.summary,
      nodes,
      blocks,
    },
    targets,
    phase: activePhase,
  };
}
