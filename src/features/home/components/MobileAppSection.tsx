import Image from 'next/image';
import { mobileApp } from '@/content/mobileApp';
import { AppDownloadButton } from '@/features/home/components/AppDownloadButton';
import { OpenWebAppButton } from '@/features/home/components/OpenWebAppButton';
import { Icon } from '@/shared/components/Icon';
import { cn } from '@/utils/cn';

import styles from '../pages/HomePage.module.css';

export function MobileAppSection() {
  const { name, title, description, features, screenshots, playStoreUrl, apkUrl, apkNote, iosNote } = mobileApp;

  return (
    <section
      id="app"
      aria-labelledby="app-title"
      className={cn(styles.section, 'border-surface-border bg-surface-via border-y')}
    >
      <div className={styles.container}>
        <div className="grid gap-9 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <div data-scroll-scene>
            <span className={styles.sectionMarker} data-scroll-marker aria-hidden />
            <p data-scroll-layer className="text-app-accent mb-3 flex items-center gap-2 text-sm font-bold">
              <Icon name="device-phone-mobile" size="sm" />
              App {name} para Android
            </p>
            <h2 data-scroll-layer id="app-title" className={styles.sectionTitle}>
              {title}
            </h2>
            <p data-scroll-layer className="text-on-surface-muted mt-4 max-w-prose leading-relaxed sm:text-lg">
              {description}
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <AppDownloadButton label="Google Play" icon="play" href={playStoreUrl} variant="primary" />
              <AppDownloadButton label="Descargar APK" icon="arrow-down" href={apkUrl} variant="secondary" download />
              <OpenWebAppButton />
            </div>
            <p className="text-on-surface-muted mt-4 max-w-prose text-sm leading-relaxed">
              {apkNote} {iosNote}
            </p>
            <p className="text-on-surface-muted mt-2 max-w-prose text-sm leading-relaxed">
              ¿Sin Android o en el computador? La misma app funciona en el navegador, con modo demo sin registro.
            </p>
          </div>

          <ul
            data-scroll-scene
            className="grid gap-3 sm:grid-cols-2 sm:gap-4"
            aria-label={`Funciones de la app ${name}`}
          >
            {features.map((feature) => (
              <li
                key={feature.title}
                data-scroll-layer
                className="border-surface-border bg-surface-elevated flex gap-3 rounded-2xl border p-4 sm:p-5"
              >
                <span className="bg-surface-overlay text-app-accent flex size-10 shrink-0 items-center justify-center rounded-xl">
                  <Icon name={feature.icon} />
                </span>
                <div>
                  <h3 className="text-on-surface text-sm font-extrabold sm:text-base">{feature.title}</h3>
                  <p className="text-on-surface-muted mt-1 text-sm leading-relaxed">{feature.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div
          role="region"
          tabIndex={0}
          aria-label={`Capturas de pantalla de la app ${name}. Desplázate horizontalmente para ver más.`}
          className={styles.appGallery}
        >
          <ul className={styles.appGalleryTrack}>
            {screenshots.map((shot, index) => (
              <li key={shot.src} data-scroll-scene className={styles.appGalleryItem}>
                <div data-scroll-layer className={styles.phoneFrame}>
                  <Image
                    src={shot.src}
                    alt={shot.alt}
                    width={720}
                    height={1600}
                    sizes="(min-width: 1024px) 176px, 70vw"
                    className={styles.phoneScreen}
                    loading={index === 0 ? undefined : 'lazy'}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
