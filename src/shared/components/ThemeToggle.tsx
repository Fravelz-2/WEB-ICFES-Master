'use client';

import { cn } from '@/utils/cn';
import { Icon } from '@/shared/components/Icon';
import { useTheme } from '@/features/theme/context/ThemeContext';

type ThemeToggleProps = {
  className?: string;
  compact?: boolean;
  onToggle?: () => void;
};

export function ThemeToggle({ className, compact = false, onToggle }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  const label = isDark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro';

  const handleToggle = () => {
    toggleTheme();
    onToggle?.();
  };

  if (compact) {
    return (
      <button
        type="button"
        aria-label={label}
        title={label}
        onClick={handleToggle}
        className={cn(
          'border-control-border bg-surface-elevated text-app-accent dark:text-theme-focus group inline-flex size-11',
          'shrink-0 cursor-pointer items-center justify-center rounded-xl border',
          'hover:border-app-ring hover:bg-surface-overlay motion-safe:transition-colors',
          className
        )}
      >
        <Icon
          name={isDark ? 'sun' : 'moon'}
          size="lg"
          className="motion-safe:transition-transform motion-safe:group-hover:rotate-12"
          aria-hidden
        />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={label}
      className={cn(
        'border-control-border bg-surface-elevated flex w-full cursor-pointer items-center justify-between gap-3',
        'hover:border-app-ring hover:bg-surface-overlay rounded-xl border px-4 py-3 text-left motion-safe:transition-colors',
        className
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        <div
          className={cn(
            'bg-surface-elevated text-on-surface-muted flex h-10 w-10 shrink-0',
            'items-center justify-center rounded-full'
          )}
        >
          <Icon name={isDark ? 'sun' : 'moon'} aria-hidden />
        </div>
        <div>
          <p className="text-on-surface text-base font-medium">Tema de la aplicación</p>
          <p className="text-on-surface-muted mt-0.5 text-sm leading-relaxed">
            {isDark ? 'Modo oscuro activo' : 'Modo claro activo'}
          </p>
        </div>
      </div>
      <span className="text-app-accent inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold">
        {isDark ? 'Usar claro' : 'Usar oscuro'}
        <Icon name="chevron-right" size="sm" aria-hidden />
      </span>
    </button>
  );
}
