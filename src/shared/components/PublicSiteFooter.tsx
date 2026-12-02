import Link from 'next/link';
import { PUBLIC_CONTENT_PAGES, PUBLIC_LEGAL_PAGES } from '@/config/publicContentPages';
import { cn } from '@/utils/cn';
import { BrandLockup } from './BrandLockup';
import { Icon } from './Icon/Icon';
import styles from './PublicSiteFooter.module.css';

const footerLinkClass =
  'text-on-surface-muted hover:text-app-accent inline-flex min-h-10 items-center gap-2 rounded-md py-1.5 underline-offset-4 hover:underline motion-safe:transition-colors';

const footerColumns = [
  { label: 'Recursos', pages: PUBLIC_CONTENT_PAGES },
  { label: 'Legal', pages: PUBLIC_LEGAL_PAGES },
] as const;

type PublicSiteFooterProps = {
  className?: string;
  showCoursePreview?: boolean;
};

export function PublicSiteFooter({ className, showCoursePreview = false }: PublicSiteFooterProps) {
  return (
    <footer
      className={cn(
        'border-surface-border bg-surface-elevated w-full border-t px-5 pb-[max(1.25rem,env(safe-area-inset-bottom,0px))] sm:px-8',
        className
      )}
    >
      <div className="mx-auto max-w-7xl pt-10 sm:pt-14">
        {showCoursePreview && (
          <section
            aria-labelledby="footer-practice-title"
            className={cn(
              styles.practicePanel,
              'border-surface-border bg-surface-overlay grid items-center gap-x-10 gap-y-5 rounded-3xl border p-6 sm:p-9 lg:grid-cols-[1fr_auto] lg:p-11'
            )}
          >
            <div className="max-w-xl">
              <h2 id="footer-practice-title" className="text-2xl font-extrabold tracking-tight sm:text-4xl">
                Sigue practicando
              </h2>
              <p className="text-on-surface-muted mt-2 max-w-md leading-relaxed">
                Explora una lección o resuelve preguntas de las cinco áreas del Saber 11°.
              </p>
            </div>
            <Link
              href="/prototipo-cursos/"
              className="group bg-brand-blue text-app-on-accent hover:bg-brand-blue-deep relative inline-flex min-h-12 w-fit max-w-full items-center justify-center gap-3 rounded-xl px-5 py-3 text-sm font-bold motion-safe:transition-colors"
            >
              Ver cursos de muestra
              <Icon
                name="arrow-right"
                size="sm"
                className="motion-safe:transition-transform motion-safe:group-hover:translate-x-1"
              />
            </Link>
          </section>
        )}

        <div
          className={cn(
            'grid gap-x-4 gap-y-8 pb-8 min-[360px]:grid-cols-2 sm:gap-10 sm:pb-10 lg:grid-cols-[1.15fr_1fr_1fr]',
            showCoursePreview && 'pt-10 sm:pt-14'
          )}
        >
          <div className="min-[360px]:col-span-2 lg:col-span-1">
            <Link href="/" className="inline-flex w-fit max-w-full rounded-xl">
              <BrandLockup />
            </Link>
            <a href="mailto:fravelz@proton.me" className={cn(footerLinkClass, 'mt-2 flex w-fit text-sm')}>
              <Icon name="envelope" size="sm" />
              <span className="sr-only">Contacto por correo </span>
              fravelz@proton.me
            </a>
          </div>

          {footerColumns.map(({ label, pages }) => (
            <nav key={label} aria-label={label}>
              <h2 className="mb-1 text-sm font-bold">{label}</h2>
              <ul className="text-sm leading-snug">
                {pages.map((page) => (
                  <li key={page.href}>
                    <Link href={page.href} className={footerLinkClass}>
                      {page.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="border-surface-border text-on-surface-muted flex flex-wrap items-center justify-between gap-x-5 gap-y-1 border-t pt-3 text-sm">
          <p>© {new Date().getFullYear()} ICFES Master</p>
          <a href="#" className={cn(footerLinkClass, 'group font-semibold')}>
            Volver arriba
            <Icon
              name="arrow-up"
              size="sm"
              className="motion-safe:transition-transform motion-safe:group-hover:-translate-y-0.5"
            />
          </a>
        </div>
      </div>
    </footer>
  );
}
