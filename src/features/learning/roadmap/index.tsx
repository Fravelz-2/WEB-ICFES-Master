'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useDashboardShell } from '@/features/dashboard/shell';
import {
  COMPETENCY_PHASES,
  getCompetencyPhaseBySectionId,
  getLearningPhasesHref,
  isPhasesAreaSlug,
} from '@/features/learning/data/competencyPhases';
import { useDailyStreakOnLearningRoute } from '@/features/learning/hooks/useDailyStreakOnLearningRoute';
import { getLessonStartHref } from '@/features/learning/utils/lessonRoutes';
import { splitLessonContent } from '@/features/learning/utils/splitLessonContent';
import { getSimulacroAreaHref } from '@/features/exam/utils/simulacroNavigation';
import { EmptyState } from '@/shared/components/EmptyState';
import { Icon } from '@/shared/components/Icon';
import { RoadmapPageSkeleton } from '@/shared/components/PageSkeletons';
import { AreaPath, type PathNodeData } from './AreaPath';
import { RoadmapHero } from './RoadmapHero';
import { BlockExamModal } from './blockExam/BlockExamModal';
import { getRoadmapPreviewHref } from './roadmapPreviewNavigation';
import styles from './Roadmap.module.css';

const LessonPreview = dynamic(() => import('./LessonPreview').then((module) => module.LessonPreview), {
  ssr: false,
});

const RoadmapPreview = dynamic(() => import('./RoadmapPreview').then((module) => module.RoadmapPreview), {
  loading: () => <RoadmapPageSkeleton />,
});

export function LearningRoadmap() {
  const router = useRouter();
  const sampleParam = useSearchParams().get('muestra');
  const {
    currentArea,
    currentSectionId,
    sections,
    pathLoading: loading,
    pathError,
    currentAreaData,
  } = useDashboardShell();

  const [selectedLesson, setSelectedLesson] = useState<PathNodeData | null>(null);
  const [selectedCheckpoint, setSelectedCheckpoint] = useState<PathNodeData | null>(null);
  const currentSection = currentSectionId ? sections.find((section) => section.id === currentSectionId) : sections[0];
  const phase = getCompetencyPhaseBySectionId(currentSectionId ?? '') ?? COMPETENCY_PHASES[0];

  const hasPublishedLessons = currentSection?.nodes.some(
    (node) => node.type === 'lesson' && node.catalogSource !== 'static-fallback'
  );
  const sampleAvailable = isPhasesAreaSlug(currentArea);
  const showSample =
    sampleAvailable && (sampleParam === '1' || (sampleParam !== '0' && !loading && !hasPublishedLessons));
  useDailyStreakOnLearningRoute(!loading && !showSample && Boolean(currentSection?.nodes.length));

  const handleNodeClick = (node: PathNodeData) => {
    if (node.type === 'checkpoint' || node.moduleType === 'block-checkpoint') {
      setSelectedCheckpoint(node);
    } else {
      setSelectedLesson(node);
    }
  };

  const handleStartLesson = () => {
    const lesson = selectedLesson;
    setSelectedLesson(null);
    if (!lesson) return;

    const content = typeof lesson.content === 'string' ? lesson.content : '';
    const hasContent = splitLessonContent(content).length > 0;
    const hasQuestions = Array.isArray(lesson.questions) && lesson.questions.length > 0;
    const hasQuiz = Boolean(hasQuestions || (lesson.quiz && typeof lesson.quiz === 'object'));

    router.push(getLessonStartHref(lesson.id, { hasContent, hasQuiz }));
  };

  if (showSample) return <RoadmapPreview areaId={currentArea} sectionId={currentSectionId ?? phase.sectionId} />;
  if (loading) return <RoadmapPageSkeleton />;

  const areaExamHref = getSimulacroAreaHref(currentArea);

  return (
    <div className={styles.roadmap}>
      <RoadmapHero
        areaId={currentArea}
        label={`${currentAreaData.name} · Fase ${phase.order} de ${COMPETENCY_PHASES.length}`}
        title={phase.title}
        description={(sampleAvailable && phase.areaFocus[currentArea]) || phase.summary}
      >
        <Link href={getLearningPhasesHref(currentArea)}>
          <Icon name="map" /> Ver fases
        </Link>
        {sampleAvailable && (
          <Link href={getRoadmapPreviewHref(currentArea, phase.sectionId)}>Probar ruta de muestra</Link>
        )}
      </RoadmapHero>

      {pathError ? (
        <EmptyState
          icon="exclamation-circle"
          title="No se pudo cargar la ruta"
          description={pathError}
          actionLabel="Reintentar"
          onAction={() => window.location.reload()}
          className="mx-auto mt-5 max-w-md px-4"
        />
      ) : currentSection?.nodes.length ? (
        <AreaPath areaId={currentArea} onNodeClick={handleNodeClick} sections={[currentSection]} />
      ) : (
        <EmptyState
          icon="book-open"
          title="No hay lecciones en esta fase"
          description="Explora las demás fases o abre el recorrido de muestra."
          className="mx-auto mt-5 max-w-md px-4"
        />
      )}

      {areaExamHref && (
        <Link
          href={areaExamHref}
          className="border-surface-border bg-surface-elevated text-on-surface hover:bg-surface-overlay mt-6 flex items-center gap-3 rounded-xl border p-4 font-semibold"
        >
          <Icon name="trophy" className="text-app-accent" /> Abrir práctica general de {currentAreaData.name}
        </Link>
      )}

      {selectedLesson && (
        <LessonPreview
          isOpen
          onClose={() => setSelectedLesson(null)}
          lesson={selectedLesson}
          onStart={handleStartLesson}
        />
      )}
      {selectedCheckpoint && (
        <BlockExamModal
          isOpen
          onClose={() => setSelectedCheckpoint(null)}
          onComplete={() => setSelectedCheckpoint(null)}
          checkpoint={selectedCheckpoint}
          areaId={currentArea}
        />
      )}
    </div>
  );
}
