import { FAQS } from '@/features/home/data';
import { Icon } from '@/shared/components/Icon';
import { cn } from '@/utils/cn';

import styles from '../pages/HomePage.module.css';

export function FAQSection() {
  return (
    <section
      aria-labelledby="faq-title"
      className={cn(styles.section, 'border-surface-border bg-surface-via border-t')}
    >
      <div className={cn(styles.container, 'grid items-start gap-9 lg:grid-cols-[0.82fr_1.18fr] lg:gap-16')}>
        <div data-scroll-scene>
          <span className={styles.sectionMarker} data-scroll-marker aria-hidden />
          <h2 data-scroll-layer id="faq-title" className={styles.sectionTitle}>
            Preguntas frecuentes
          </h2>
        </div>
        <div
          data-scroll-scene
          className="border-surface-border bg-surface-elevated divide-surface-border divide-y overflow-hidden rounded-2xl border"
        >
          {FAQS.map((faq) => (
            <details key={faq.q} data-scroll-layer name="preguntas-frecuentes-inicio" className="group">
              <summary className="hover:bg-surface-overlay/50 flex min-h-15 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-bold transition-colors focus-visible:outline-offset-[-3px] sm:px-6">
                <span>{faq.q}</span>
                <Icon
                  name="chevron-down"
                  size="sm"
                  className="text-app-accent group-open:rotate-180 motion-safe:transition-transform"
                />
              </summary>
              <div className="text-on-surface-muted px-5 pt-1 pb-5 leading-relaxed sm:px-6">{faq.a}</div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
