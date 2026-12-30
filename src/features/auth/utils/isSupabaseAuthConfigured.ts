import { supabase } from '@/config/supabase';
import { isSupabaseConfigured } from '@/services/persistence/supabaseConfigured';

/** True when accounts can run on the chosen backend (env vars + client). */
export function isSupabaseAuthConfigured(): boolean {
  return isSupabaseConfigured() && supabase !== null;
}
