/**
 * Cliente de datos y cuentas para el frontend. Con `NEXT_PUBLIC_BACKEND=firebase` es el adaptador de
 * Firebase, que tiene la misma forma; si no, Supabase (cookies vía @supabase/ssr; compatible con middleware).
 * En ambos casos el acceso lo limita la sesión del usuario (reglas de Firestore o RLS).
 */
import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createFirebaseBrowserClient } from '@/backend/firebase/client';

function createBrowserSupabase(): SupabaseClient | null {
  if (process.env.NEXT_PUBLIC_BACKEND === 'firebase') {
    return createFirebaseBrowserClient() as unknown as SupabaseClient | null;
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
  if (!url || !key) return null;
  return createBrowserClient(url, key);
}

export const supabase = createBrowserSupabase();
