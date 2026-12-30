'use client';

import Image from 'next/image';
import { useEffect, useRef } from 'react';
import { BRAND_IMAGES } from '@/assets/brand';
import { mobileApp } from '@/content/mobileApp';
import { APP_PROMO_STORAGE_KEY, shouldShowAppPromo } from '@/features/home/utils/appPromo';
import { Icon } from '@/shared/components/Icon';
import { cn } from '@/utils/cn';

const OPEN_DELAY_MS = 1500;

function readClosedAt(): string | null {
  try {
    return localStorage.getItem(APP_PROMO_STORAGE_KEY);
  } catch {
    return null;
  }
}

function saveClosedAt() {
  try {
    localStorage.setItem(APP_PROMO_STORAGE_KEY, String(Date.now()));
  } catch {
    // Sin almacenamiento, el modal vuelve a salir en la próxima visita.
  }
}

export function AppPromoModal() {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!shouldShowAppPromo(mobileApp.apkUrl, readClosedAt(), Date.now())) return;

    const timer = window.setTimeout(() => {
      const dialog = dialogRef.current;
      if (dialog && !dialog.open) dialog.showModal();
    }, OPEN_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, []);

  const close = () => dialogRef.current?.close();

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="app-promo-title"
      aria-describedby="app-promo-description"
      onClose={saveClosedAt}
      className={cn(
        'border-surface-border bg-surface-elevated text-on-surface m-auto w-[calc(100%-2rem)] max-w-sm',
        'rounded-2xl border p-0 shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm'
      )}
    >
      <div className="relative flex flex-col items-center px-6 pt-10 pb-5 text-center">
        <button
          type="button"
          onClick={close}
          aria-label="Cerrar"
          className={cn(
            'text-on-surface-muted hover:bg-surface-overlay hover:text-on-surface absolute top-2 right-2 flex size-11',
            'cursor-pointer items-center justify-center rounded-xl transition-colors',
            'focus-visible:outline-app-ring focus-visible:outline-2'
          )}
        >
          <Icon name="times" />
        </button>
        <Image
          src={BRAND_IMAGES.brandMark}
          alt=""
          width={72}
          height={72}
          className="border-surface-border size-18 rounded-2xl border object-cover"
          draggable={false}
        />
        <h2 id="app-promo-title" className="mt-5 text-xl font-extrabold tracking-tight text-balance">
          {mobileApp.title}
        </h2>
        <p id="app-promo-description" className="text-on-surface-muted mt-2 text-sm leading-relaxed text-pretty">
          Lecciones, práctica y simulacros tipo ICFES en la app para Android. Pruébala sin crear cuenta con el modo
          demo.
        </p>
        <a
          href={mobileApp.apkUrl}
          download
          onClick={close}
          className={cn(
            'bg-cta-from text-app-on-accent hover:bg-cta-to mt-6 inline-flex min-h-12 w-full items-center justify-center',
            'gap-2.5 rounded-xl px-5 py-3 text-base font-bold transition-colors',
            'focus-visible:outline-app-ring focus-visible:outline-2 focus-visible:outline-offset-2'
          )}
        >
          <Icon name="arrow-down" />
          Descargar APK
        </a>
        <p className="text-on-surface-muted mt-3 text-xs leading-relaxed text-pretty">
          Pesa unos 64 MB. Al abrir el archivo, Android puede pedirte permiso para instalar apps de esta fuente.
        </p>
        <button
          type="button"
          onClick={close}
          className={cn(
            'text-on-surface-muted hover:text-on-surface mt-2 min-h-11 cursor-pointer rounded-xl px-4 text-sm font-semibold',
            'focus-visible:outline-app-ring transition-colors focus-visible:outline-2'
          )}
        >
          Ahora no
        </button>
      </div>
    </dialog>
  );
}
