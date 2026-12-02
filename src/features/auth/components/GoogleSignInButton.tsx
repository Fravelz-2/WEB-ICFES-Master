'use client';

import { cn } from '@/utils/cn';
import { useState } from 'react';
import { Icon } from '@/shared/components/Icon';
import { useAuth } from '@/features/auth/context/AuthContext';
import { useRouter } from 'next/navigation';
import { mapSupabaseAuthError } from '@/features/auth/utils/mapSupabaseAuthError';
import { AUTH_NOT_CONFIGURED_ALERT } from '@/features/auth/constants/authMessages';
import { AUTH_DEFAULT_REDIRECT } from '@/features/auth/constants/authRoutes';
import { isSupabaseAuthConfigured } from '@/features/auth/utils/isSupabaseAuthConfigured';

type GoogleSignInButtonProps = {
  /** After mock login or when OAuth returns without redirect */
  redirectAfterLogin?: string;
  /** Force-disable OAuth even when Supabase env is set */
  authNotConfigured?: boolean;
};

export function GoogleSignInButton({
  redirectAfterLogin = AUTH_DEFAULT_REDIRECT,
  authNotConfigured: authNotConfiguredProp,
}: GoogleSignInButtonProps) {
  const authNotConfigured = authNotConfiguredProp ?? !isSupabaseAuthConfigured();
  const { loginWithGoogle, error } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [localError, setLocalError] = useState('');
  const router = useRouter();

  const handleGoogleSignIn = async () => {
    if (authNotConfigured) {
      setLocalError(AUTH_NOT_CONFIGURED_ALERT);
      return;
    }
    try {
      setLocalError('');
      setIsLoading(true);
      const result = await loginWithGoogle();
      // Real OAuth redirects away; this branch is mock mode or rare sync return
      if (result) {
        router.push(redirectAfterLogin);
      }
    } catch (err) {
      setLocalError(mapSupabaseAuthError(err, 'No se pudo iniciar sesión con Google. Intenta de nuevo.'));
      console.error('Error en Google Sign-In:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const displayError = localError || error;

  return (
    <div className="space-y-3">
      <div className="text-on-surface-muted before:border-surface-border after:border-surface-border flex items-center gap-3 text-sm before:flex-1 before:border-t after:flex-1 after:border-t">
        O continúa con
      </div>

      <button
        onClick={handleGoogleSignIn}
        disabled={isLoading}
        type="button"
        className={cn(
          'flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border',
          'border-surface-border bg-surface-elevated text-on-surface px-4 py-3 font-bold transition-all duration-300',
          'hover:bg-surface-overlay disabled:cursor-not-allowed disabled:opacity-50'
        )}
      >
        {isLoading ? (
          <>
            <Icon name="spinner" className="animate-spin" />
            Conectando...
          </>
        ) : (
          <>
            <Icon name="google" className="text-red-500" />
            Continuar con Google
          </>
        )}
      </button>

      {displayError ? (
        <div className="flex items-start gap-3 rounded-lg border border-red-500/50 bg-red-500/20 p-3">
          <Icon name="exclamation-circle" className="mt-0.5 shrink-0 text-red-700 dark:text-red-300" />
          <p className="text-sm text-red-700 dark:text-red-300">{displayError}</p>
        </div>
      ) : null}
    </div>
  );
}
