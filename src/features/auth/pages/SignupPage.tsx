'use client';

import { GoogleSignInButton } from '@/features/auth/components/GoogleSignInButton';
import { SignupForm } from './signup/SignupForm';
import { SignupPageHeader } from './signup/SignupPageHeader';
import { useSignupForm } from './signup/useSignupForm';

export const SignupPage = () => {
  const {
    formData,
    onboardingAnswers,
    showPassword,
    setShowPassword,
    showConfirmPassword,
    setShowConfirmPassword,
    error,
    successMessage,
    isSubmitting,
    validations,
    handleChange,
    handleSubmit,
  } = useSignupForm();

  return (
    <div className="flex flex-1 items-center justify-center px-5 py-8 sm:py-12">
      <div className="border-surface-border bg-surface-elevated w-full max-w-md rounded-3xl border p-5 shadow-sm sm:p-8">
        <SignupPageHeader hasOnboardingAnswers={Boolean(onboardingAnswers)} />

        <SignupForm
          formData={formData}
          validations={validations}
          showPassword={showPassword}
          showConfirmPassword={showConfirmPassword}
          error={error}
          successMessage={successMessage}
          isSubmitting={isSubmitting}
          onChange={handleChange}
          onSubmit={handleSubmit}
          onTogglePassword={() => setShowPassword(!showPassword)}
          onToggleConfirmPassword={() => setShowConfirmPassword(!showConfirmPassword)}
        />

        <div className="mt-6">
          <GoogleSignInButton />
        </div>
      </div>
    </div>
  );
};
