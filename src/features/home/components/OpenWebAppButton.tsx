'use client';

import { useHomePrimaryCta } from '@/features/home/hooks/useHomePrimaryCta';
import { Icon } from '@/shared/components/Icon';

/**
 * Abre la versión web de la app: continúa la sesión si existe o entra en modo demo.
 * Mismo flujo que el botón principal del hero, con texto pensado para quien no usa Android.
 */
export function OpenWebAppButton() {
  const { isAuthenticated, isPrimaryBusy, handlePrimaryCta, entryError } = useHomePrimaryCta();

  return (
    <div className="w-full sm:w-auto">
      <button
        type="button"
        onClick={() => void handlePrimaryCta()}
        disabled={isPrimaryBusy}
        aria-busy={isPrimaryBusy}
        className="border-app-accent text-app-accent hover:bg-surface-overlay inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl border-2 px-5 py-3 text-sm font-bold transition-colors disabled:cursor-wait disabled:opacity-70 sm:w-auto sm:text-base"
      >
        <Icon
          name={isPrimaryBusy ? 'spinner' : 'globe'}
          className={isPrimaryBusy ? 'animate-spin motion-reduce:animate-none' : undefined}
        />
        {isAuthenticated ? 'Abrir en el navegador' : 'Usar en el navegador'}
      </button>
      {entryError && (
        <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-300">
          {entryError}
        </p>
      )}
    </div>
  );
}
