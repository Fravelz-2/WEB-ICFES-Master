'use client';

import Link from 'next/link';
import { cn } from '@/utils/cn';
import { Icon } from '@/shared/components/Icon';
import { getLearningPhasesHref, getRoadmapHref } from '@/features/learning/data/competencyPhases';
import { isSimulacroCompletoSectionRoute } from '@/features/exam/utils/simulacroNavigation';
import { SectionStageBanner } from '@/features/learning/shell/SecondaryHeader/SectionStageBanner';
import { useDashboardShell } from './DashboardShellContext';
import { SHELL_SECTION_META } from './shellRoutes';
import { usePathname } from 'next/navigation';

type NavSectionBannerProps = {
  title: string;
  subtitle: string;
  gradient: string;
  icon: string;
  href?: string;
  className?: string;
};

function NavSectionBanner({ title, subtitle, gradient, icon, href, className }: NavSectionBannerProps) {
  const inner = (
    <>
      <div
        className={cn(
          'text-app-on-accent flex size-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br',
          gradient
        )}
      >
        <Icon name={icon} className="text-lg" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-on-surface-muted text-xs font-semibold">{subtitle}</p>
        <p className="text-on-surface truncate text-base font-bold sm:text-lg">{title}</p>
      </div>
    </>
  );

  return (
    <div className={cn('bg-surface-overlay border-surface-border border-b px-4 py-3 lg:border', className)}>
      <div className="mx-auto flex w-full max-w-xl items-center gap-3">
        {href ? (
          <Link
            href={href}
            className={cn(
              'flex min-w-0 flex-1 items-center gap-3 rounded-xl px-1 py-0.5 transition-colors',
              'hover:bg-surface-elevated focus-visible:ring-app-accent focus-visible:ring-2 focus-visible:outline-none'
            )}
          >
            {inner}
          </Link>
        ) : (
          <div className="flex min-w-0 flex-1 items-center gap-3">{inner}</div>
        )}
      </div>
    </div>
  );
}

export function DashboardShellBanner({ className }: { className?: string }) {
  const pathname = usePathname();
  const {
    shellSection,
    isPhasesRoute,
    currentArea,
    currentSection,
    currentSectionId,
    currentSectionIndex,
    sections,
    currentAreaData,
    goToAdjacentSection,
  } = useDashboardShell();

  if (shellSection === 'learning' && isSimulacroCompletoSectionRoute(pathname)) {
    return (
      <NavSectionBanner
        title="Simulacro completo"
        subtitle="ICFES Saber 11°"
        gradient={currentAreaData.color ?? 'from-pink-600 to-rose-700'}
        icon="clipboard-list"
        className={className}
      />
    );
  }

  if (shellSection === 'learning' && isPhasesRoute) {
    const backHref = getRoadmapHref(currentSectionId, currentArea);
    return (
      <NavSectionBanner
        title="Fases del recorrido"
        subtitle={currentAreaData.name}
        gradient={currentAreaData.color ?? 'from-cta-from to-cta-to'}
        icon="book-open"
        href={backHref}
        className={className}
      />
    );
  }

  if (shellSection === 'learning' && currentSection && sections.length > 0) {
    return (
      <SectionStageBanner
        section={currentSection}
        areaColorClass={currentAreaData.color ?? 'from-cta-from to-cta-to'}
        guideHref={getLearningPhasesHref(currentArea)}
        onPrevSection={() => goToAdjacentSection(-1)}
        onNextSection={() => goToAdjacentSection(1)}
        hasPrev={currentSectionIndex > 0}
        hasNext={currentSectionIndex < sections.length - 1}
        className={className}
      />
    );
  }

  const meta = SHELL_SECTION_META[shellSection];
  return (
    <NavSectionBanner
      title={meta.title}
      subtitle={meta.subtitle}
      gradient={meta.gradient}
      icon={meta.icon}
      className={className}
    />
  );
}
