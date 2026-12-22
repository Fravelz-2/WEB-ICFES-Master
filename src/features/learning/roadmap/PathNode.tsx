import type { CSSProperties } from 'react';
import { Icon } from '@/shared/components/Icon';
import type { LessonPathStatus } from '@/features/learning/utils/lessonPathStatus';
import styles from './Roadmap.module.css';

export type RouteStopKind = 'lesson' | 'requirements' | 'block' | 'cumulative' | 'phase' | 'area' | 'reward';

const stopMeta: Record<Exclude<RouteStopKind, 'lesson'>, { label: string; icon: string }> = {
  requirements: { label: 'Punto de partida', icon: 'clipboard-list' },
  block: { label: 'Examen del bloque', icon: 'tasks' },
  cumulative: { label: 'Examen acumulado', icon: 'flag' },
  phase: { label: 'Examen de fase', icon: 'medal' },
  area: { label: 'Examen global de la materia', icon: 'trophy' },
  reward: { label: 'Recompensa', icon: 'gift' },
};

type PathNodeProps = {
  status?: LessonPathStatus;
  kind: RouteStopKind;
  title: string;
  detail?: string;
  lessonNumber?: number;
  lessonIcon: string;
  position: number;
  nextPosition?: number;
  onClick?: () => void;
};

export function PathNode({
  status = 'pending',
  kind,
  title,
  detail,
  lessonNumber,
  lessonIcon,
  position,
  nextPosition,
  onClick,
}: PathNodeProps) {
  const locked = status === 'locked';
  const current = status === 'current';
  const complete = status === 'completed';
  const meta = kind === 'lesson' ? { label: `Lección ${lessonNumber}`, icon: lessonIcon } : stopMeta[kind];
  const note = current ? 'Siguiente paso' : complete ? 'Completado' : locked ? (detail ?? 'Bloqueado') : detail;
  const side = position > 50 ? 'left' : 'right';
  const markerPosition = { '--roadmap-position': `${position}%` } as CSSProperties;

  return (
    <li
      className={styles.stop}
      data-scroll-scene
      data-status={status}
      data-kind={kind}
      data-side={side}
      style={markerPosition}
    >
      {nextPosition !== undefined && (
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className={styles.segment}
          aria-hidden="true"
          focusable="false"
        >
          <path
            d={`M${position} 0 C${position} 48 ${nextPosition} 52 ${nextPosition} 100`}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      )}
      <button
        data-scroll-layer
        type="button"
        onClick={onClick}
        disabled={locked}
        aria-current={current ? 'step' : undefined}
        aria-disabled={locked || undefined}
        className={styles.stopButton}
      >
        <span className={styles.marker} aria-hidden="true">
          {kind === 'reward' && !complete ? (
            <span className={styles.chest} />
          ) : (
            <Icon name={complete ? 'check' : meta.icon} />
          )}
          {locked && (
            <span className={styles.lockMark}>
              <Icon name="lock" />
            </span>
          )}
        </span>
        <span className={styles.stopCopy}>
          <span className={styles.stopType}>{meta.label}</span>
          {title !== meta.label && <strong>{title}</strong>}
          {note && <span className={styles.stopNote}>{note}</span>}
        </span>
      </button>
    </li>
  );
}
