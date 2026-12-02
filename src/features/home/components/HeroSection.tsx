'use client';

import Image from 'next/image';
import Link from 'next/link';
import { BRAND_IMAGES } from '@/assets/brand';
import { useHomePrimaryCta } from '@/features/home/hooks/useHomePrimaryCta';
import { Icon } from '@/shared/components/Icon';
import { cn } from '@/utils/cn';

import styles from '../pages/HomePage.module.css';

export function HeroSection() {
  const { isContinuing, isPrimaryBusy, primaryLabel, primaryIcon, handlePrimaryCta, entryError } = useHomePrimaryCta();

  return (
    <section aria-labelledby="inicio-title" className={styles.hero} data-home-hero>
      <div className={cn(styles.container, styles.heroGrid)}>
        <div data-home-hero-copy>
          <h1 id="inicio-title" className={styles.heroTitle}>
            Aprende desde cero. <span className={styles.heroTitleLine}>Prepárate para el ICFES.</span>
          </h1>
          <p className="text-on-surface-muted mt-6 max-w-[41ch] text-base leading-relaxed sm:text-lg">
            Practica con preguntas por materia, haz simulacros cronometrados y sigue tu progreso para el Saber 11°.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3 max-[360px]:flex-col max-[360px]:items-stretch">
            <button
              type="button"
              onClick={() => void handlePrimaryCta()}
              disabled={isPrimaryBusy}
              aria-busy={isPrimaryBusy}
              className="bg-cta-from hover:bg-cta-to text-app-on-accent inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold transition-colors disabled:cursor-wait disabled:opacity-70 sm:px-6 sm:text-base"
            >
              <Icon
                name={isPrimaryBusy ? 'spinner' : primaryIcon}
                className={isPrimaryBusy ? 'animate-spin motion-reduce:animate-none' : undefined}
              />
              {isPrimaryBusy ? (isContinuing ? 'Continuando…' : 'Cargando…') : primaryLabel}
            </button>
            <Link
              href="/login"
              className="border-surface-border text-on-surface hover:bg-surface-overlay inline-flex min-h-12 items-center justify-center rounded-xl border px-5 py-3 text-sm font-bold transition-colors sm:px-6 sm:text-base"
            >
              Iniciar sesión
            </Link>
          </div>
          {entryError && (
            <p role="alert" className="mt-4 text-sm text-red-700 dark:text-red-300">
              {entryError}
            </p>
          )}
          <p className="text-on-surface-muted mt-5 flex max-w-[44ch] items-center gap-2.5 text-sm leading-relaxed">
            <span className="bg-brand-gold inline-block size-2 shrink-0 rounded-full" aria-hidden />
            Más de 500 preguntas de recursos oficiales del ICFES.
          </p>
        </div>

        <div className={styles.heroArt} data-home-hero-art>
          <div className={styles.heroPicture}>
            <Image
              src={BRAND_IMAGES.banner}
              alt="ICFES Master. Aprende desde cero. Aula con libros, un tablero y el personaje de birrete naranja."
              className="h-auto w-full"
              sizes="(min-width: 1280px) 695px, (min-width: 1024px) 53vw, 100vw"
              preload
              data-home-hero-image
            />
          </div>
          <Link href="/prototipo-cursos" className={styles.heroArtLink}>
            Ver cursos de muestra
            <Icon className="text-app-accent" name="arrow-right" size="sm" />
          </Link>
        </div>
      </div>
      <div className={cn(styles.container, styles.heroCue)}>
        <a
          href="#areas"
          className="text-on-surface-muted hover:text-app-accent group inline-flex min-h-11 items-center gap-3 rounded-lg pr-3 text-sm font-bold"
        >
          <span className="border-surface-border bg-surface-elevated inline-flex size-9 items-center justify-center rounded-full border">
            <Icon
              name="arrow-down"
              size="sm"
              className="motion-safe:transition-transform motion-safe:group-hover:translate-y-0.5"
            />
          </span>
          Explorar las áreas
        </a>
      </div>
    </section>
  );
}
