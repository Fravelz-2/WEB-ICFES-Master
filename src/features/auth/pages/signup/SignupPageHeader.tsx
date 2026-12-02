'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BrandLockup } from '@/shared/components/BrandLockup';
import { cn } from '@/utils/cn';
import { Icon } from '@/shared/components/Icon';

type SignupPageHeaderProps = {
  hasOnboardingAnswers: boolean;
};

export function SignupPageHeader({ hasOnboardingAnswers }: SignupPageHeaderProps) {
  const router = useRouter();

  return (
    <>
      <Link
        href="/login"
        className="text-on-surface-muted hover:text-app-accent mb-6 inline-flex items-center gap-2 transition-colors"
      >
        <Icon name="arrow-left" />
        Volver al inicio de sesión
      </Link>

      {hasOnboardingAnswers && (
        <button
          type="button"
          onClick={() => router.push('/onboarding')}
          className={cn(
            'text-app-accent hover:text-app-accent-muted mb-6 inline-flex cursor-pointer items-center gap-2',
            'text-sm transition-colors'
          )}
        >
          <Icon name="arrow-left" />
          Volver a responder el cuestionario
        </button>
      )}

      <div className="mb-8 text-center">
        <BrandLockup compact className="mb-3" />
        <h1 className="text-on-surface mb-2 text-3xl font-extrabold tracking-tight">Únete a ICFES Master</h1>
        <p className="text-on-surface-muted">
          {hasOnboardingAnswers ? 'Completa tu registro con tus datos' : 'Crea tu cuenta y comienza a prepararte'}
        </p>
      </div>
    </>
  );
}
