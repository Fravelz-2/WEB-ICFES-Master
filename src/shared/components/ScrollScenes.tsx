'use client';

import { useGSAP } from '@gsap/react';
import { useRef, type ComponentPropsWithoutRef } from 'react';
import { gsap, ScrollTrigger } from '@/lib/gsap';
import { cn } from '@/utils/cn';
import styles from './ScrollScenes.module.css';

gsap.registerPlugin(useGSAP);

export const scrollScenesScope = styles.scope;

export function animateScrollScenes(scope: HTMLElement, distance = 14) {
  // The mobile dashboard scrolls inside <main>. The public pages and desktop use the viewport.
  const main = scope.closest('main');
  const scroller = main && /^(auto|scroll)$/.test(getComputedStyle(main).overflowY) ? main : window;
  const scenes = scope.querySelectorAll<HTMLElement>('[data-scroll-scene]');
  for (const scene of scenes) {
    const layers = scene.querySelectorAll(':scope > [data-scroll-layer]');
    if (!layers.length) continue;

    const timeline = gsap
      .timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: scene, scroller, start: 'top bottom', end: 'bottom top', scrub: true },
      })
      .fromTo(
        layers,
        { '--scroll-scene-y': `${distance}px`, '--scroll-scene-opacity': 0.72 },
        { '--scroll-scene-y': '0px', '--scroll-scene-opacity': 1, duration: 0.18 },
        0
      )
      .to(layers, { '--scroll-scene-y': `-${distance}px`, '--scroll-scene-opacity': 0.72, duration: 0.18 }, 0.82);

    const marker = scene.querySelector(':scope > [data-scroll-marker]');
    if (marker) {
      timeline
        .fromTo(marker, { scaleX: 0.45 }, { scaleX: 1, duration: 0.18 }, 0)
        .to(marker, { scaleX: 0.58, duration: 0.18 }, 0.82);
    }
  }

  if (!scenes.length || typeof ResizeObserver === 'undefined') return;
  let refreshFrame = 0;
  const observer = new ResizeObserver(() => {
    cancelAnimationFrame(refreshFrame);
    refreshFrame = requestAnimationFrame(() => ScrollTrigger.refresh());
  });
  observer.observe(scope);
  if (scroller instanceof HTMLElement) observer.observe(scroller);
  return () => {
    cancelAnimationFrame(refreshFrame);
    observer.disconnect();
  };
}

type ScrollScenesProps = ComponentPropsWithoutRef<'div'> & { layoutKey?: string };

export function ScrollScenes({ className, layoutKey, ...props }: ScrollScenesProps) {
  const scope = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const element = scope.current;
      if (!element) return;

      const media = gsap.matchMedia(element);
      // Re-select the scroll container at the dashboard's lg breakpoint.
      media.add({ allow: '(prefers-reduced-motion: no-preference)', wide: '(min-width: 64rem)' }, ({ conditions }) => {
        if (conditions?.allow) return animateScrollScenes(element, 9);
      });
      return () => media.revert();
    },
    { scope, dependencies: [layoutKey], revertOnUpdate: true }
  );

  return <div ref={scope} className={cn(styles.scope, className)} {...props} />;
}
