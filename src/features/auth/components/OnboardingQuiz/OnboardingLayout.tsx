// Shared layout shell for onboarding screens
import { cn } from '@/utils/cn';
import { FULL_PAGE_SHELL_CLASS } from '@/shared/constants/pageShell';

export const OnboardingLayout = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
  <div className={cn('relative flex flex-col', FULL_PAGE_SHELL_CLASS, className)}>
    <div className="relative z-10 flex w-full flex-1 flex-col">{children}</div>
  </div>
);
