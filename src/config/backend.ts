import { getFirebasePublicConfig, isFirebaseBackend } from '@/backend/firebase/config';

/** True cuando están las variables públicas del backend elegido (`NEXT_PUBLIC_BACKEND`). */
export function hasBackendEnv(): boolean {
  if (isFirebaseBackend()) return getFirebasePublicConfig() !== null;
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}
