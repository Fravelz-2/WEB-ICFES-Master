'use client';

import { useGSAP } from '@gsap/react';
import { useRef, type ReactNode } from 'react';
import { gsap } from '@/lib/gsap';
import styles from '../pages/HomePage.module.css';

gsap.registerPlugin(useGSAP);

export function HomeMotion({ children }: { children: ReactNode }) {
  const scope = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const page = scope.current;
      if (!page) return;
      const hero = page.querySelector<HTMLElement>('[data-home-hero]');
      if (!hero) return;

      const media = gsap.matchMedia(page);
      media.add({ allow: '(prefers-reduced-motion: no-preference)', wide: '(min-width: 1024px)' }, ({ conditions }) => {
        if (!conditions?.allow) return;
        const { wide } = conditions;

        gsap
          .timeline({
            defaults: { ease: 'none' },
            scrollTrigger: { trigger: hero, start: 'top top+=70', end: 'bottom 38%', scrub: 0.55 },
          })
          .fromTo(
            '[data-home-hero-image]',
            { scale: 1 },
            { scale: wide ? 1.085 : 1.045, yPercent: wide ? -3 : -1.5 },
            0
          )
          .fromTo('[data-home-hero-art]', { rotate: 0, y: 0 }, { rotate: wide ? -1.8 : 0, y: wide ? -26 : -10 }, 0)
          .fromTo('[data-home-hero-copy]', { y: 0 }, { y: wide ? -12 : 0 }, 0);

        gsap.fromTo(
          '[data-home-scroll-progress]',
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: 'none',
            scrollTrigger: { trigger: page, start: 'top top', end: 'bottom bottom', scrub: true },
          }
        );

        for (const heading of page.querySelectorAll<HTMLElement>('[data-home-reveal]')) {
          const marker = heading.querySelector<HTMLElement>('[data-home-marker]');
          const reveal = gsap.timeline({
            scrollTrigger: { trigger: heading, start: 'top 86%', once: true },
            defaults: { duration: 0.54, ease: 'power2.out' },
          });
          if (marker) reveal.fromTo(marker, { scaleX: 0.36 }, { scaleX: 1 }, 0);
          reveal.fromTo(heading, { y: 14 }, { y: 0, clearProps: 'transform' }, 0);
        }
      });

      return () => media.revert();
    },
    { scope }
  );

  return (
    <div ref={scope} className={styles.page}>
      {children}
    </div>
  );
}
