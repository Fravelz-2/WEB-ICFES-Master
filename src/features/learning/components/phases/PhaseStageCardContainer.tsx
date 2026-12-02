'use client';

import { useMemo } from 'react';
import { useAuth } from '@/features/auth/context/AuthContext';
import { isDemoUserId } from '@/services/demo/demoCoins';
import type { CompetencyPhase } from '@/features/learning/data/competencyPhases';
import { getPhaseSkipExamHref } from '@/features/learning/data/competencyPhases';
import type { PhaseCardStatus } from '@/features/learning/data/phaseProgressUtils';
import { getPhaseBlocksForArea } from '@/features/learning/data/phaseBlocks';
import { sectionIdToPhase } from '@/features/learning/constants/learningPhases';
import type { AreaId } from '@/shared/constants';
import type { PathSection } from '@/features/learning/roadmap/AreaPath';
import { PhaseStageCard } from './PhaseStageCard';
import { usePhaseSkipAvailability } from '@/features/learning/phaseSkip/usePhaseSkipAvailability';

type PhaseStageCardContainerProps = {
  phase: CompetencyPhase;
  status: PhaseCardStatus;
  progressPercent: number;
  section?: PathSection;
  areaId: string;
  areaFocus?: string;
  skippedByExam: boolean;
};

export function PhaseStageCardContainer({
  phase,
  status,
  progressPercent,
  section,
  areaId,
  areaFocus,
  skippedByExam,
}: PhaseStageCardContainerProps) {
  const { user } = useAuth();
  const lessons = useMemo(() => section?.nodes.filter((node) => node.type === 'lesson') ?? [], [section?.nodes]);
  const lessonIds = useMemo(() => section?.nodes.map((node) => node.id) ?? [], [section?.nodes]);
  const blockIds = new Set(lessons.map((node) => node.blockId));
  const blocks = getPhaseBlocksForArea(areaId as AreaId, sectionIdToPhase(phase.sectionId))
    .filter((block) => blockIds.has(block.blockId))
    .map(({ blockId, title, description }) => ({ id: blockId, title, summary: description }));
  const { availability, loading, canStart } = usePhaseSkipAvailability(lessonIds);
  const requiresAuth = !user || isDemoUserId(user.uid);

  return (
    <PhaseStageCard
      phase={phase}
      status={status}
      progressPercent={progressPercent}
      lessonCount={lessons.length}
      blocks={blocks}
      areaFocus={areaFocus}
      sectionId={phase.sectionId}
      areaId={areaId}
      skipExamHref={getPhaseSkipExamHref(areaId, phase.sectionId)}
      skippedByExam={skippedByExam}
      phaseSkipCanStart={canStart}
      phaseSkipTotalQuestions={availability?.totalQuestions}
      phaseSkipAvailabilityLoading={loading}
      phaseSkipRequiresAuth={requiresAuth}
    />
  );
}
