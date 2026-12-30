'use client';

import Image from 'next/image';
import { BRAND_IMAGES } from '@/assets/brand';
import { BrandLockup } from '@/shared/components/BrandLockup';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Icon } from '@/shared/components/Icon';
import { LoadingState } from '@/shared/components/LoadingState';
import { ThemeToggle } from '@/shared/components/ThemeToggle';
import { useAuth } from '@/features/auth/context/AuthContext';
import { AUTH_DEFAULT_REDIRECT } from '@/features/auth/constants/authRoutes';
import { mapSupabaseAuthError } from '@/features/auth/utils/mapSupabaseAuthError';
import { isFirebaseBackend } from '@/backend/firebase/config';
import { resolveSafeInternalRedirect } from '@/utils/safeRedirect';
import { redirectAfterAuth } from '@/features/auth/utils/loginRedirect';
import { enterDemoModeWithAssessment } from '@/features/home/utils/enterDemoMode';
import { LoginForm } from './login/LoginForm';
import { LoginPageFooter } from './login/LoginPageFooter';

/** Una sola vez por carga: si el servidor vuelve a rechazar la sesión, se queda en el formulario. */
let resumedSession = false;

export const LoginPage = () => {
  const router = useRouter();
  const { login, loading: authLoading, user } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);

  // Con Firebase la cookie del servidor puede caducar con la cuenta aún abierta en el navegador. El cliente ya la
  // renovó al cargar: se vuelve a la página que pidió el usuario.
  useEffect(() => {
    if (!isFirebaseBackend() || resumedSession || authLoading || isSubmitting || !user) return;
    const target = new URLSearchParams(window.location.search).get('redirect');
    if (!target) return;
    resumedSession = true;
    router.replace(resolveSafeInternalRedirect(target));
  }, [authLoading, isSubmitting, router, user]);

  // Sin cuentas disponibles (servidor caído o sin configurar) el demo sigue funcionando en este navegador.
  const handleDemo = async () => {
    setError('');
    setIsRedirecting(true);
    try {
      await enterDemoModeWithAssessment();
    } catch {
      setIsRedirecting(false);
      setError('No pudimos abrir el modo demo. Intenta de nuevo.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      const loggedIn = await login(email.trim(), password);
      if (loggedIn?.uid) {
        setIsRedirecting(true);
        await redirectAfterAuth(loggedIn.uid, (path) => router.push(path));
        return;
      }
      router.push(AUTH_DEFAULT_REDIRECT);
    } catch (err) {
      setError(mapSupabaseAuthError(err, 'No se pudo iniciar sesión. Intenta de nuevo.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (authLoading || isRedirecting) {
    return <LoadingState label={isRedirecting ? 'Entrando...' : 'Cargando...'} layout="fill" />;
  }

  return (
    <div className="flex flex-1 flex-col">
      <header className="border-surface-border bg-surface-elevated border-b">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-3 sm:px-8">
          <button
            type="button"
            onClick={() => window.history.back()}
            aria-label="Volver"
            className="text-on-surface-muted hover:bg-surface-overlay hover:text-app-accent grid size-10 cursor-pointer place-items-center rounded-xl transition-colors"
          >
            <Icon name="arrow-left" size="lg" aria-hidden />
          </button>
          <BrandLockup />
          <ThemeToggle compact />
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-10 px-5 py-8 sm:px-8 md:py-12 lg:grid-cols-[1fr_0.85fr]">
        <div className="border-surface-border bg-surface-overlay hidden overflow-hidden rounded-3xl border lg:block">
          <Image src={BRAND_IMAGES.banner} alt="" className="h-auto w-full" sizes="(min-width: 1280px) 565px, 50vw" />
        </div>

        <div className="border-surface-border bg-surface-elevated w-full max-w-md justify-self-center rounded-3xl border p-5 shadow-sm sm:p-8">
          <LoginForm
            email={email}
            password={password}
            showPassword={showPassword}
            error={error}
            isSubmitting={isSubmitting}
            authLoading={authLoading}
            onEmailChange={setEmail}
            onPasswordChange={setPassword}
            onTogglePassword={() => setShowPassword(!showPassword)}
            onSubmit={handleSubmit}
          />
          <button
            type="button"
            onClick={() => void handleDemo()}
            className="text-on-surface-muted hover:text-app-accent mt-4 inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-colors"
          >
            <Icon name="play" size="sm" aria-hidden />
            Seguir sin cuenta (modo demo)
          </button>
        </div>
      </div>

      <LoginPageFooter />
    </div>
  );
};
