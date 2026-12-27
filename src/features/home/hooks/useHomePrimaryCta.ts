'use client';

import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';

import { useAuth } from '@/features/auth/context/AuthContext';
import { redirectAfterAuth } from '@/features/auth/utils/loginRedirect';
import { enterDemoModeWithAssessment } from '@/features/home/utils/enterDemoMode';
import type { IconName } from '@/shared/components/Icon/Icon';

export function useHomePrimaryCta() {
  const router = useRouter();
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const [isOpening, setIsOpening] = useState(false);
  const [entryError, setEntryError] = useState('');

  const handlePrimaryCta = useCallback(async () => {
    if (authLoading || isOpening) return;

    setEntryError('');
    setIsOpening(true);

    try {
      if (isAuthenticated && user?.uid) {
        await redirectAfterAuth(user.uid, (path) => router.push(path));
        return;
      }

      // Una navegación nueva aplica la cookie de demo incluso tras una precarga pública.
      await enterDemoModeWithAssessment();
    } catch {
      setEntryError('No pudimos abrir la plataforma. Intenta de nuevo.');
      setIsOpening(false);
    }
  }, [authLoading, isAuthenticated, isOpening, router, user?.uid]);

  const primaryLabel = isAuthenticated ? 'Continuar' : 'Probar demo';
  const primaryIcon: IconName = isAuthenticated ? 'arrow-right' : 'play';

  return {
    isAuthenticated,
    isContinuing: isOpening && isAuthenticated,
    isPrimaryBusy: authLoading || isOpening,
    primaryLabel,
    primaryIcon,
    handlePrimaryCta,
    entryError,
  };
}
