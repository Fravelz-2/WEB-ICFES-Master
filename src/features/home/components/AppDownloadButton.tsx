import { Icon } from '@/shared/components/Icon';
import { cn } from '@/utils/cn';

type AppDownloadButtonProps = {
  label: string;
  /** URL real de descarga. Si falta, el botón se muestra como "Próximamente" y no es un enlace. */
  href?: string;
  icon: string;
  variant: 'primary' | 'secondary';
  /** Añade el atributo `download` (para el APK). */
  download?: boolean;
};

const base =
  'inline-flex min-h-12 w-full items-center justify-center gap-2.5 rounded-xl px-5 py-3 text-sm font-bold transition-colors sm:w-auto sm:text-base';

export function AppDownloadButton({ label, href, icon, variant, download = false }: AppDownloadButtonProps) {
  if (!href) {
    return (
      <button
        type="button"
        aria-disabled="true"
        className={cn(
          base,
          'border-surface-border bg-surface-overlay text-on-surface-muted cursor-not-allowed border',
          'flex-col gap-0 py-2 sm:min-w-52'
        )}
      >
        <span className="inline-flex items-center gap-2.5">
          <Icon name={icon} />
          {label}
        </span>
        <span className="text-xs font-semibold">Próximamente</span>
      </button>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      download={download ? '' : undefined}
      className={cn(
        base,
        'cursor-pointer',
        variant === 'primary'
          ? 'bg-cta-from text-app-on-accent hover:bg-cta-to'
          : 'border-surface-border text-on-surface hover:bg-surface-overlay border'
      )}
    >
      <Icon name={icon} />
      {label}
    </a>
  );
}
