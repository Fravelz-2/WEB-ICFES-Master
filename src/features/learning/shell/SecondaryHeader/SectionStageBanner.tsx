'use client';

import Link from 'next/link';
import { cn } from '@/utils/cn';
import { Icon } from '@/shared/components/Icon';
import type { PathSection } from '@/features/learning/roadmap/AreaPath';
import { getStageLabel } from './sectionStageUtils';

export interface SectionStageBannerProps {
  section: PathSection;
  areaColorClass: string;
  guideHref: string;
  onPrevSection?: () => void;
  onNextSection?: () => void;
  hasPrev?: boolean;
  hasNext?: boolean;
  className?: string;
}

export const SectionStageBanner = ({
  section,
  areaColorClass,
  guideHref,
  onPrevSection,
  onNextSection,
  hasPrev = false,
  hasNext = false,
  className,
}: SectionStageBannerProps) => {
  return (
    <div className={cn('border-surface-border bg-surface-overlay border-b px-4 py-3 lg:border', className)}>
      <div className="mx-auto flex w-full max-w-xl items-center gap-2">
        {hasPrev && onPrevSection && (
          <button
            type="button"
            onClick={onPrevSection}
            aria-label="Fase anterior"
            className={cn(
              'text-app-accent flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors',
              'hover:bg-surface-elevated focus-visible:ring-app-accent focus-visible:ring-2 focus-visible:outline-none'
            )}
          >
            <Icon name="chevron-left" />
          </button>
        )}

        <Link
          href={guideHref}
          className={cn(
            'min-w-0 flex-1 rounded-xl px-2 py-1 transition-colors',
            'hover:bg-surface-elevated focus-visible:ring-app-accent focus-visible:ring-2 focus-visible:outline-none'
          )}
        >
          <p className="text-on-surface-muted text-xs font-semibold">{getStageLabel(section.id)}</p>
          <p className="text-on-surface truncate text-base font-bold sm:text-lg">{section.title}</p>
        </Link>

        <div className="flex shrink-0 items-center gap-1">
          {hasNext && onNextSection && (
            <button
              type="button"
              onClick={onNextSection}
              aria-label="Siguiente fase"
              className={cn(
                'text-app-accent flex h-9 w-9 items-center justify-center rounded-lg transition-colors',
                'hover:bg-surface-elevated focus-visible:ring-app-accent focus-visible:ring-2 focus-visible:outline-none'
              )}
            >
              <Icon name="chevron-right" />
            </button>
          )}

          <Link
            href={guideHref}
            aria-label="Ver guía de fases del recorrido"
            title="Guía del recorrido"
            className={cn(
              'text-app-on-accent flex h-10 w-10 items-center justify-center rounded-xl bg-linear-to-br',
              'focus-visible:ring-app-accent transition-opacity hover:opacity-85 focus-visible:ring-2 focus-visible:outline-none',
              areaColorClass
            )}
          >
            <Icon name="book-open" />
          </Link>
        </div>
      </div>
    </div>
  );
};
