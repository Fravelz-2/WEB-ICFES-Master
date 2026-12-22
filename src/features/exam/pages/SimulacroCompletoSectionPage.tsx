'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { cn } from '@/utils/cn';
import { Icon } from '@/shared/components/Icon';
import { AREA_INFO } from '@/shared/constants';
import { ExamConfigForm } from '@/features/exam/components/ExamConfigForm';
import { RouteTo500ContextBanner } from '@/features/learning/components/routeTo500/RouteTo500ContextBanner';
import { getLearningPhasesHref } from '@/features/learning/data/competencyPhases';
import { savePendingFullExamConfig } from '@/features/exam/utils/fullExamConfigStorage';
import {
  getSimulacroCompletoExamHref,
  SIMULACRO_COMPLETO_SECTION_PATH,
} from '@/features/exam/utils/simulacroNavigation';
import type { ExamConfig } from '@/features/exam/types';

export function SimulacroCompletoSectionPage({ totalQuestions }: { totalQuestions: number }) {
  const router = useRouter();
  const areaInfo = AREA_INFO['examen-completo'];

  const handleStart = (config: ExamConfig) => {
    savePendingFullExamConfig(config);
    router.push(getSimulacroCompletoExamHref(SIMULACRO_COMPLETO_SECTION_PATH));
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 pb-8 sm:px-0">
      <header className="space-y-3">
        <Link
          href={getLearningPhasesHref()}
          className={cn(
            'text-app-accent inline-flex items-center gap-1 text-sm font-semibold underline-offset-2 hover:underline',
            'focus-visible:ring-app-accent focus-visible:ring-2 focus-visible:outline-none'
          )}
        >
          <Icon name="arrow-left" className="text-xs" />
          Volver a fases por materia
        </Link>
        <div className="space-y-2">
          <p className="text-on-surface-muted text-xs font-bold tracking-wide uppercase">Simulacro integral</p>
          <h1 className="text-on-surface text-2xl font-bold sm:text-3xl">{areaInfo.name}</h1>
          <p className="text-on-surface-muted text-sm leading-relaxed">
            Todas las áreas del ICFES Saber 11.° en un solo examen. Ajusta la duración y el número de preguntas antes de
            comenzar.
          </p>
        </div>
      </header>

      <RouteTo500ContextBanner stepId="examen-global" />

      <section
        className={cn(
          'border-surface-border bg-surface-elevated/80 rounded-2xl border p-6 shadow-sm sm:p-8',
          'from-subject-full-from/5 bg-linear-to-br to-transparent'
        )}
      >
        <ExamConfigForm
          area={areaInfo.name}
          totalQuestions={totalQuestions}
          onStart={handleStart}
          isFullExam
          variant="page"
        />
      </section>
    </div>
  );
}
