'use client';

import { Icon } from '@/shared/components/Icon';
import { EMAIL_MESSAGES } from '@/config/emailMessages';
import { BrandLockup } from '@/shared/components/BrandLockup';
import { ResetPasswordForm } from './reset-password/ResetPasswordForm';
import { ResetPasswordSuccess } from './reset-password/ResetPasswordSuccess';
import { useResetPassword } from './reset-password/useResetPassword';

export const ResetPasswordPage = () => {
  const {
    password,
    setPassword,
    confirmPassword,
    setConfirmPassword,
    isLoading,
    error,
    success,
    showPassword,
    setShowPassword,
    showConfirmPassword,
    setShowConfirmPassword,
    verifying,
    hasRecoverySession,
    handleSubmit,
  } = useResetPassword();

  if (verifying) {
    return (
      <div className="flex flex-1 items-center justify-center px-5 py-8 sm:py-12">
        <div className="relative z-10 text-center">
          <p className="text-on-surface text-xl">Verificando tu enlace de recuperación...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 items-center justify-center px-5 py-8 sm:py-12">
      <div className="border-surface-border bg-surface-elevated w-full max-w-md rounded-3xl border p-5 shadow-sm sm:p-8">
        {success ? (
          <ResetPasswordSuccess />
        ) : (
          <>
            <div className="mb-8 text-center">
              <BrandLockup compact className="mb-3" />
              <h1 className="text-on-surface mb-3 text-3xl font-extrabold tracking-tight">
                {EMAIL_MESSAGES.resetPasswordPage.title}
              </h1>
              <p className="text-on-surface-muted">{EMAIL_MESSAGES.resetPasswordPage.subtitle}</p>
            </div>

            {error ? (
              <div
                className="mb-6 flex items-start gap-3 rounded-lg border border-red-500/50 bg-red-500/20 p-4"
                role="alert"
              >
                <Icon name="exclamation-circle" className="mt-0.5 shrink-0 text-red-700 dark:text-red-300" />
                <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
              </div>
            ) : null}

            {hasRecoverySession ? (
              <ResetPasswordForm
                password={password}
                confirmPassword={confirmPassword}
                showPassword={showPassword}
                showConfirmPassword={showConfirmPassword}
                isLoading={isLoading}
                onPasswordChange={setPassword}
                onConfirmPasswordChange={setConfirmPassword}
                onTogglePassword={() => setShowPassword(!showPassword)}
                onToggleConfirmPassword={() => setShowConfirmPassword(!showConfirmPassword)}
                onSubmit={handleSubmit}
              />
            ) : null}
          </>
        )}
      </div>
    </div>
  );
};
