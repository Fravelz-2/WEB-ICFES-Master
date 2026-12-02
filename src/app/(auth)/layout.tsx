import type { Metadata } from 'next';

import { ReferralCapture } from '@/features/auth/components/ReferralCapture';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-surface text-on-surface flex min-h-dvh flex-col">
      <a href="#main-content" className="skip-to-content">
        Saltar al contenido
      </a>
      <main id="main-content" className="flex flex-1 flex-col">
        <ReferralCapture />
        {children}
      </main>
    </div>
  );
}
