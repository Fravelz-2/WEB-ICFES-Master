import { describe, expect, it } from 'vitest';
import { getPreviewArea, getRoadmapPreview } from './roadmapPreviewData';

const area = getPreviewArea('matematicas')!;
const firstPhase = area.phases[0];
const firstBlock = firstPhase.blocks[0];
const secondBlock = firstPhase.blocks[1];

describe('ruta de muestra', () => {
  it('ordena las lecciones, el examen del bloque, el acumulado y el cofre', () => {
    const completed = new Set(firstBlock.lessons.map((lesson) => lesson.id));
    const nodes = () => getRoadmapPreview(area, 'facil', completed).section.nodes;
    const status = (id: string) => nodes().find((node) => node.id === id)?.status;
    expect(
      nodes()
        .slice(0, 5)
        .map((node) => node.routeKind)
    ).toEqual(['lesson', 'lesson', 'block', 'cumulative', 'reward']);
    expect(status(firstBlock.exam.id)).toBe('current');
    expect(status(firstBlock.cumulativeExam.id)).toBe('locked');
    expect(status(secondBlock.lessons[0].id)).toBe('locked');

    completed.add(firstBlock.exam.id);
    expect(status(firstBlock.cumulativeExam.id)).toBe('current');
    expect(status(firstBlock.reward.id)).toBe('locked');

    completed.add(firstBlock.cumulativeExam.id);
    expect(status(firstBlock.reward.id)).toBe('pending');
    expect(status(secondBlock.lessons[0].id)).toBe('current');
  });

  it('abre la fase siguiente tras aprobar su examen previo y conserva el alcance acumulado', () => {
    const completed = new Set([firstPhase.exam.id]);
    const secondPhase = getRoadmapPreview(area, 'intermedio', completed);
    expect(secondPhase.section.nodes[0].status).toBe('current');
    expect(secondPhase.phase.blocks[0].cumulativeExam.lessonIds).toContain(firstBlock.lessons[0].id);
    expect(getRoadmapPreview(area, 'intermedio', new Set()).section.nodes[0].status).toBe('locked');
    expect(secondPhase.section.nodes.some((node) => node.routeKind === 'area')).toBe(false);
    const lastPhase = getRoadmapPreview(area, 'dificil', new Set());
    expect(lastPhase.section.nodes.at(-1)).toMatchObject({ id: area.exam.id, status: 'locked', routeKind: 'area' });
  });
});
