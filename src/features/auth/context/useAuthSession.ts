'use client';

import { useEffect, type Dispatch, type SetStateAction } from 'react';
import { supabase } from '@/config/supabase';
import UserSupabaseService from '@/services/supabase/UserSupabaseService';
import { applyStoredReferralIfNeeded } from '@/services/referrals/applyStoredReferral';
import { invalidateLearningCatalogCache } from '@/services/learning/learningCatalogCache';
import { setActiveStreakUserId } from '@/services/streak';
import { isSupabaseAuthConfigured } from '@/features/auth/utils/isSupabaseAuthConfigured';
import { setAttemptIdentity } from '@/storage/attemptOrigin';
import type { AuthUser } from './authTypes';
import { mapSupabaseUser, getOAuthProfileImage } from './authSupabase';

function isSameAuthUser(prev: AuthUser | null, next: AuthUser | null): boolean {
  if (prev === next) return true;
  if (!prev || !next) return false;
  return (
    prev.uid === next.uid &&
    prev.email === next.email &&
    prev.displayName === next.displayName &&
    prev.profileImage === next.profileImage
  );
}

function resolveAuthUser(sessionUser: Parameters<typeof mapSupabaseUser>[0]): AuthUser | null {
  return sessionUser ? mapSupabaseUser(sessionUser) : null;
}

type AuthSessionDeps = {
  setUser: Dispatch<SetStateAction<AuthUser | null>>;
  setLoading: (loading: boolean) => void;
  clearDemoMode: () => void;
  migrateDemoOnAuth: (userId: string) => Promise<void>;
};

export function useAuthSession({ setUser, setLoading, clearDemoMode, migrateDemoOnAuth }: AuthSessionDeps) {
  useEffect(() => {
    if (!isSupabaseAuthConfigured() || !supabase) {
      setUser(null);
      setLoading(false);
      return;
    }

    /** Account reported by the latest auth event; undefined until one arrives. */
    let latestEventUid: string | null | undefined;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      const previousUid = latestEventUid;
      latestEventUid = session?.user?.id ?? null;
      // A catalog read as a guest may be empty: the new account must not inherit it for its 20 minutes.
      if (event === 'SIGNED_IN' && previousUid !== latestEventUid) invalidateLearningCatalogCache();
      const nextUser = resolveAuthUser(session?.user ?? null);
      // Before the view sees the account: pending attempts of another account or session are dropped.
      setAttemptIdentity(session?.user?.id ?? null);
      setUser((prev) => (isSameAuthUser(prev, nextUser) ? prev : nextUser));
      setLoading(false);
      // Expired or remote sign-out: end the active session so pending attempt writes are dropped.
      if (event === 'SIGNED_OUT') setActiveStreakUserId(null);

      if (event === 'SIGNED_IN' && session?.user) {
        await migrateDemoOnAuth(session.user.id);
        clearDemoMode();
        try {
          const existing = await UserSupabaseService.getByUserId(session.user.id);
          if (!existing) {
            const meta = session.user.user_metadata;
            const displayName = meta?.display_name || meta?.full_name || session.user.email?.split('@')[0] || 'Usuario';
            await UserSupabaseService.createUser(session.user.id, {
              email: session.user.email,
              displayName,
              profileImage: getOAuthProfileImage(session.user),
            });
            await applyStoredReferralIfNeeded(session.user.id, 'web');
          }
        } catch (profileErr) {
          console.warn('Perfil tras inicio de sesión (puede existir por trigger):', profileErr);
        }
      }
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      // An auth event already reported another account: this initial read is stale and must not
      // end that session (nor drop its pending attempts) or put a previous account back.
      if (latestEventUid !== undefined && latestEventUid !== (session?.user?.id ?? null)) {
        setLoading(false);
        return;
      }
      const nextUser = resolveAuthUser(session?.user ?? null);
      setAttemptIdentity(session?.user?.id ?? null);
      setUser((prev) => (isSameAuthUser(prev, nextUser) ? prev : nextUser));
      if (session?.user) {
        setActiveStreakUserId(session.user.id);
        clearDemoMode();
      }
      setLoading(false);
    });

    return () => subscription?.unsubscribe();
  }, [clearDemoMode, migrateDemoOnAuth, setLoading, setUser]);
}
