import { createServerClient, type CookieOptions } from '@supabase/ssr';
import type { NextRequest, NextResponse } from 'next/server';
import { isFirebaseBackend } from '@/backend/firebase/config';
import { SESSION_COOKIE } from '@/backend/firebase/sessionCookies';
import { verifySessionCookie } from '@/backend/firebase/token';

type CookieToSet = { name: string; value: string; options: CookieOptions };

export function createMiddlewareSupabaseClient(request: NextRequest, response: NextResponse) {
  if (isFirebaseBackend()) {
    return {
      auth: {
        async getUser() {
          const cookie = request.cookies.get(SESSION_COOKIE)?.value;
          return { data: { user: cookie ? await verifySessionCookie(cookie) : null } };
        },
      },
    };
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: CookieToSet[]) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
}
