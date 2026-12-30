import Link from 'next/link';
import { AppPromoModal } from '@/features/home/components/AppPromoModal';
import { AreasSection } from '@/features/home/components/AreasSection';
import { FAQSection } from '@/features/home/components/FAQSection';
import { HeroSection } from '@/features/home/components/HeroSection';
import { HomeMotion } from '@/features/home/components/HomeMotion';
import { MobileAppSection } from '@/features/home/components/MobileAppSection';
import { PublicResourcesSection } from '@/features/home/components/PublicResourcesSection';
import { RouteTo500TeaserSection } from '@/features/home/components/RouteTo500TeaserSection';
import { BrandLockup } from '@/shared/components/BrandLockup';
import { PublicSiteFooter } from '@/shared/components/PublicSiteFooter';
import { ThemeToggle } from '@/shared/components/ThemeToggle';
import { cn } from '@/utils/cn';

import styles from './HomePage.module.css';

const navigationLink = 'text-on-surface-muted hover:text-app-accent text-sm font-semibold transition-colors';

export function HomePage() {
  return (
    <HomeMotion>
      <a href="#main-content" className="skip-to-content">
        Saltar al contenido
      </a>
      <header className={styles.header}>
        <div className={cn(styles.container, styles.headerContent)}>
          <Link href="/" className="shrink-0 rounded-xl">
            <BrandLockup />
          </Link>
          <nav aria-label="Navegación principal" className="ml-auto flex items-center gap-4 lg:gap-7">
            <a href="#areas" className={cn(navigationLink, 'hidden md:inline')}>
              Áreas del examen
            </a>
            <a href="#ruta-al-500" className={cn(navigationLink, 'hidden lg:inline')}>
              Ruta al 500
            </a>
            <a href="#recursos" className={cn(navigationLink, 'hidden md:inline')}>
              Recursos
            </a>
            <a href="#app" className={cn(navigationLink, 'hidden md:inline')}>
              App
            </a>
            <Link href="/prototipo-cursos" className="text-app-accent shrink-0 text-sm font-extrabold">
              Cursos
            </Link>
            <Link href="/login" className={cn(navigationLink, 'hidden lg:inline')}>
              Iniciar sesión
            </Link>
          </nav>
          <ThemeToggle compact />
        </div>
        <div data-home-scroll-progress className={styles.headerProgress} aria-hidden />
      </header>

      <main id="main-content">
        <HeroSection />
        <AreasSection />
        <RouteTo500TeaserSection />
        <PublicResourcesSection />
        <MobileAppSection />
        <FAQSection />
      </main>

      <PublicSiteFooter showCoursePreview />
      <AppPromoModal />
    </HomeMotion>
  );
}
