import { hasBackendEnv } from '@/config/backend';
import { supabase } from '@/config/supabase';

/** True when the chosen backend (Supabase or Firebase) has its env vars and the browser client was created. */
export function isSupabaseConfigured(): boolean {
  return Boolean(hasBackendEnv() && supabase);
}
