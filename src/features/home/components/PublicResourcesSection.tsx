import Link from 'next/link';
import { PUBLIC_CONTENT_PAGES } from '@/config/publicContentPages';
import { Icon } from '@/shared/components/Icon';
import { cn } from '@/utils/cn';

import styles from '../pages/HomePage.module.css';

const resourceIcons = ['book-open', 'lightbulb', 'graduation-cap', 'info-circle'];

export function PublicResourcesSection() {
  return (
    <section aria-labelledby="public-resources-heading" id="recursos" className={cn(styles.section, 'bg-surface')}>
      <div className={cn(styles.container, 'grid gap-9 lg:grid-cols-[0.82fr_1.18fr] lg:gap-16')}>
        <div data-scroll-scene>
          <span className={styles.sectionMarker} data-scroll-marker aria-hidden />
          <h2 data-scroll-layer id="public-resources-heading" className={styles.sectionTitle}>
            Recursos gratuitos sobre el ICFES
          </h2>
          <p data-scroll-layer className="text-on-surface-muted mt-4 max-w-[38ch] leading-relaxed sm:text-lg">
            Consulta guías de lectura, consejos de estudio e información oficial del Saber 11° sin crear una cuenta.
          </p>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2 sm:gap-5">
          {PUBLIC_CONTENT_PAGES.map((page, index) => (
            <li key={page.href} data-scroll-scene>
              <Link
                data-scroll-layer
                href={page.href}
                className={cn(
                  'border-surface-border bg-surface-elevated group flex h-full flex-col rounded-2xl border p-5 sm:p-6',
                  styles.cardAction
                )}
              >
                <div className="mb-4 flex items-center justify-between gap-3">
                  <span className="bg-surface-overlay text-app-accent flex size-10 items-center justify-center rounded-xl">
                    <Icon name={resourceIcons[index]} />
                  </span>
                  <Icon
                    name="arrow-right"
                    size="sm"
                    className="text-app-accent motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5"
                  />
                </div>
                <span className="text-on-surface font-extrabold">{page.label}</span>
                <span className="text-on-surface-muted mt-2 text-sm leading-relaxed">{page.description}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
