import { describe, expect, it } from 'vitest';
import { HOME_AREA_IDS } from '@/shared/constants/areaInfo';
import guide from './grade-guide.json';

describe('Guía pública por grado', () => {
  it('cubre de 6.º a 11.º en cada materia, con lecciones únicas y ejemplos', () => {
    expect(guide.schemaVersion).toBe(1);
    expect(guide.areas.map((area) => area.id).sort()).toEqual([...HOME_AREA_IDS].sort());
    const ids = new Set<string>();
    for (const area of guide.areas) {
      expect(Object.keys(area.lessonsByGrade)).toEqual(['6', '7', '8', '9', '10', '11']);
      for (const grade of [6, 7, 8, 9, 10, 11] as const) {
        const lessons = area.lessonsByGrade[grade];
        expect(lessons.length).toBeGreaterThanOrEqual(6);
        for (const lesson of lessons) {
          expect(ids.has(lesson.id)).toBe(false);
          ids.add(lesson.id);
          expect(lesson.objective.trim()).not.toBe('');
          expect(lesson.blocks.some((block: { type: string }) => block.type === 'callout')).toBe(true);
        }
      }
    }
  });

  it('no distribuye el banco de evaluación ni sus claves', () => {
    expect(JSON.stringify(guide)).not.toMatch(
      /"(?:answer_?keys?|answer_?index|questions|exams|correct|solution)"\s*:/i
    );
  });
});
