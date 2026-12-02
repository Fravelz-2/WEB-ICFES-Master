'use client';

import Link from 'next/link';
import { Icon } from '@/shared/components/Icon';
import type { CompetencyPhase } from '@/features/learning/data/competencyPhases';
import { getRoadmapHref } from '@/features/learning/data/competencyPhases';
import type { PhaseCardStatus } from '@/features/learning/data/phaseProgressUtils';
import { PHASE_SKIP_MIN_QUESTIONS } from '@/features/learning/phaseSkip/phaseSkipConstants';
import styles from './PhaseStageCard.module.css';

type PhaseStageCardProps = {
  phase: CompetencyPhase;
  status: PhaseCardStatus;
  progressPercent: number;
  lessonCount: number;
  areaFocus?: string;
  blocks: { id: string; title: string; summary: string }[];
  sectionId: string;
  areaId?: string;
  roadmapHref?: string;
  skipExamHref?: string;
  skippedByExam?: boolean;
  phaseSkipCanStart?: boolean;
  phaseSkipTotalQuestions?: number;
  phaseSkipAvailabilityLoading?: boolean;
  phaseSkipRequiresAuth?: boolean;
};

const stateMeta: Record<PhaseCardStatus, { label: string; icon: string; action: string }> = {
  active: { label: 'En curso', icon: 'flag', action: 'Continuar' },
  completed: { label: 'Completada', icon: 'check-circle', action: 'Repasar' },
  locked: { label: 'Próxima fase', icon: 'lock', action: 'Ver recorrido' },
  upcoming: { label: 'Por empezar', icon: 'map', action: 'Explorar' },
};

export function PhaseStageCard({
  phase,
  status,
  progressPercent,
  lessonCount,
  areaFocus,
  blocks,
  sectionId,
  areaId,
  roadmapHref = getRoadmapHref(sectionId, areaId),
  skipExamHref,
  skippedByExam = false,
  phaseSkipCanStart = true,
  phaseSkipTotalQuestions,
  phaseSkipAvailabilityLoading = false,
  phaseSkipRequiresAuth = false,
}: PhaseStageCardProps) {
  const state = stateMeta[status];
  const skipDisabled = phaseSkipRequiresAuth || phaseSkipAvailabilityLoading || !phaseSkipCanStart;
  const skipStatus = phaseSkipRequiresAuth
    ? 'Inicia sesión para intentar el simulacro de avance.'
    : !phaseSkipCanStart && phaseSkipTotalQuestions != null
      ? `El simulacro requiere ${PHASE_SKIP_MIN_QUESTIONS} preguntas. Hay ${phaseSkipTotalQuestions} disponibles.`
      : 'Simulacro de avance no disponible.';

  return (
    <article className={styles.card} data-status={status}>
      <div className={styles.badge} aria-hidden="true">
        <Icon name={state.icon} />
      </div>
      <div className={styles.content}>
        <p className={styles.phaseLabel}>
          Fase {phase.order} · {state.label}
        </p>
        <h2>{phase.title}</h2>
        <p className={styles.focus}>{areaFocus ?? phase.subtitle}</p>
        <div className={styles.progressRow}>
          <progress
            max={100}
            value={progressPercent}
            aria-label={`Progreso de ${phase.title}`}
            className={styles.progress}
          />
          <span>{progressPercent}%</span>
        </div>
        <p className={styles.count}>
          {skippedByExam
            ? 'Fase completada con simulacro'
            : `${lessonCount} ${lessonCount === 1 ? 'lección' : 'lecciones'}${blocks.length ? ` en ${blocks.length} ${blocks.length === 1 ? 'bloque' : 'bloques'}` : ''}`}
        </p>
      </div>

      {blocks.length > 0 && (
        <details className={styles.details}>
          <summary>Ver detalles de la fase</summary>
          <ol>
            {blocks.map((block) => (
              <li key={block.id}>
                <strong>{block.title}</strong>
                <p>{block.summary}</p>
              </li>
            ))}
          </ol>
        </details>
      )}

      <div className={styles.actions}>
        <Link href={roadmapHref} className={styles.primary}>
          {state.action} <Icon name="arrow-right" />
        </Link>
        {status !== 'completed' &&
          skipExamHref &&
          (skipDisabled ? (
            <span className={styles.secondaryNote}>
              {phaseSkipAvailabilityLoading ? 'Comprobando simulacro…' : skipStatus}
            </span>
          ) : (
            <Link href={skipExamHref} className={styles.secondary}>
              <Icon name="bolt" /> Completar fase con simulacro
            </Link>
          ))}
      </div>
    </article>
  );
}
