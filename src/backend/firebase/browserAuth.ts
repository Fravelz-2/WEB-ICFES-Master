import {
  browserPopupRedirectResolver,
  confirmPasswordReset,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onIdTokenChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updatePassword,
  updateProfile,
  verifyPasswordResetCode,
  type Auth,
  type User,
} from 'firebase/auth';
import { getBrowserServices } from './browser';
import { SESSION_HINT_COOKIE, SESSION_PATH } from './sessionCookies';
import { userFromClaims, type BackendUser } from './userFromClaims';

export type AuthEvent = 'INITIAL_SESSION' | 'SIGNED_IN' | 'SIGNED_OUT' | 'TOKEN_REFRESHED' | 'USER_UPDATED';

export interface BackendSession {
  access_token: string;
  refresh_token: string;
  token_type: 'bearer';
  expires_in: number;
  expires_at: number;
  user: BackendUser;
}

type Listener = (event: AuthEvent, session: BackendSession | null) => unknown;

const FOCUS_REFRESH_MS = 5 * 60 * 1000;

async function toSession(user: User, forceRefresh = false): Promise<BackendSession> {
  const { token, claims, expirationTime } = await user.getIdTokenResult(forceRefresh);
  const expiresAt = Math.floor(new Date(expirationTime).getTime() / 1000);
  const backendUser = userFromClaims(user.uid, {
    ...claims,
    email: user.email,
    name: user.displayName ?? claims.name,
    picture: user.photoURL ?? claims.picture,
  });
  return {
    access_token: token,
    refresh_token: '',
    token_type: 'bearer',
    expires_in: Math.max(0, expiresAt - Math.floor(Date.now() / 1000)),
    expires_at: expiresAt,
    user: { ...backendUser, created_at: new Date(user.metadata.creationTime ?? 0).toISOString() },
  };
}

const asError = (err: unknown): Error => (err instanceof Error ? err : new Error(String(err)));

function serverSessionUid(): string | null {
  const match = new RegExp(`(?:^|; )${SESSION_HINT_COOKIE}=([^;]*)`).exec(document.cookie);
  return match?.[1] || null;
}

/** Fija o borra la cookie que lee el middleware. Un fallo no impide usar la cuenta en esta página. */
async function syncCookie(session: BackendSession | null): Promise<void> {
  try {
    const response = await fetch(SESSION_PATH, {
      method: session ? 'POST' : 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: session ? JSON.stringify({ idToken: session.access_token }) : undefined,
    });
    if (!response.ok) console.warn('No se pudo actualizar la sesión del servidor:', response.status);
  } catch (err) {
    console.warn('No se pudo actualizar la sesión del servidor:', err);
  }
}

export async function createBrowserAuth(auth: Auth = getBrowserServices().auth) {
  const listeners = new Set<Listener>();
  let currentUid: string | null = null;
  let lastToken: string | null = null;
  /** Mientras una operación propia está en curso, ella emite el evento al terminar. */
  let busy = 0;
  let recoveryCode: string | null = null;

  async function emit(event: AuthEvent, session: BackendSession | null): Promise<void> {
    await Promise.all(
      [...listeners].map(async (listener) => {
        try {
          await listener(event, session);
        } catch (err) {
          console.error('onAuthStateChange:', err);
        }
      })
    );
  }

  function remember(session: BackendSession | null) {
    currentUid = session?.user.id ?? null;
    lastToken = session?.access_token ?? null;
  }

  await auth.authStateReady();
  const initial = auth.currentUser ? await toSession(auth.currentUser).catch(() => null) : null;
  remember(initial);
  // La cookie caducó o es de otra cuenta: se rehace antes de que la app navegue a una página protegida.
  if (initial && serverSessionUid() !== initial.user.id) await syncCookie(initial);

  onIdTokenChanged(auth, (user) => {
    if (busy > 0) return;
    void (async () => {
      const previous = currentUid;
      if (!user) {
        if (previous === null) return;
        remember(null);
        if (serverSessionUid() === previous) await syncCookie(null);
        await emit('SIGNED_OUT', null);
        return;
      }
      const session = await toSession(user);
      if (session.access_token === lastToken) return;
      remember(session);
      await syncCookie(session);
      await emit(previous === session.user.id ? 'TOKEN_REFRESHED' : 'SIGNED_IN', session);
    })().catch((err: unknown) => console.warn('Cambio de sesión:', err));
  });

  // Firebase solo renueva el token cuando alguien lo pide: al volver a la pestaña se adelanta si está por vencer.
  document.addEventListener('visibilitychange', () => {
    const user = auth.currentUser;
    if (document.visibilityState !== 'visible' || !user) return;
    void user
      .getIdTokenResult()
      .then(({ expirationTime }) => {
        if (new Date(expirationTime).getTime() - Date.now() < FOCUS_REFRESH_MS) return user.getIdToken(true);
      })
      .catch(() => {});
  });

  async function signIn(run: () => Promise<User>) {
    busy += 1;
    try {
      const session = await toSession(await run());
      remember(session);
      await syncCookie(session);
      await emit('SIGNED_IN', session);
      return { data: { user: session.user, session }, error: null };
    } catch (err) {
      return { data: { user: null, session: null }, error: asError(err) };
    } finally {
      busy -= 1;
    }
  }

  const getSession = async () => {
    await auth.authStateReady();
    try {
      return { data: { session: auth.currentUser ? await toSession(auth.currentUser) : null }, error: null };
    } catch (err) {
      return { data: { session: null }, error: asError(err) };
    }
  };

  return {
    signUp: ({
      email,
      password,
      options,
    }: {
      email: string;
      password: string;
      options?: { data?: { display_name?: string } };
    }) =>
      signIn(async () => {
        const { user } = await createUserWithEmailAndPassword(auth, email, password);
        const displayName = options?.data?.display_name;
        if (displayName) {
          await updateProfile(user, { displayName });
          await user.getIdToken(true);
        }
        return user;
      }),

    signInWithPassword: ({ email, password }: { email: string; password: string }) =>
      signIn(async () => (await signInWithEmailAndPassword(auth, email, password)).user),

    /** Abre la ventana de Google. A diferencia de Supabase no redirige: devuelve la sesión y `url: null`. */
    async signInWithOAuth({ provider }: { provider: string; options?: unknown }) {
      if (provider !== 'google') throw new Error(`Proveedor no admitido: ${provider}`);
      const google = new GoogleAuthProvider();
      const { data, error } = await signIn(
        async () => (await signInWithPopup(auth, google, browserPopupRedirectResolver)).user
      );
      return { data: { provider, url: null, ...data }, error };
    },

    async signOut() {
      busy += 1;
      try {
        await syncCookie(null);
        await firebaseSignOut(auth);
        remember(null);
        await emit('SIGNED_OUT', null);
        return { error: null };
      } catch (err) {
        return { error: asError(err) };
      } finally {
        busy -= 1;
      }
    },

    getSession,

    async getUser() {
      const { data, error } = await getSession();
      return { data: { user: data.session?.user ?? null }, error };
    },

    async resetPasswordForEmail(email: string, options: { redirectTo?: string } = {}) {
      try {
        const url = options.redirectTo && new URL('/login/', options.redirectTo).href;
        try {
          await sendPasswordResetEmail(auth, email, url ? { url } : undefined);
        } catch (err) {
          // El enlace para volver exige un dominio autorizado; sin él, el correo sigue sirviendo.
          if ((err as { code?: string }).code !== 'auth/unauthorized-continue-uri') throw err;
          await sendPasswordResetEmail(auth, email);
        }
        return { data: {}, error: null };
      } catch (err) {
        return { data: null, error: asError(err) };
      }
    },

    /** Comprueba el `oobCode` del correo de recuperación; `updateUser` lo usará para cambiar la contraseña. */
    async verifyOtp({ token_hash }: { token_hash: string; type: string }) {
      try {
        await verifyPasswordResetCode(auth, token_hash);
        recoveryCode = token_hash;
        return { data: { user: null, session: null }, error: null };
      } catch (err) {
        return { data: { user: null, session: null }, error: asError(err) };
      }
    },

    async updateUser({ password }: { password?: string }) {
      try {
        if (!password) throw new Error('Solo se puede cambiar la contraseña');
        if (recoveryCode) {
          await confirmPasswordReset(auth, recoveryCode, password);
          recoveryCode = null;
        } else {
          if (!auth.currentUser) throw new Error('Auth session missing!');
          await updatePassword(auth.currentUser, password);
        }
        return { data: { user: null }, error: null };
      } catch (err) {
        return { data: { user: null }, error: asError(err) };
      }
    },

    onAuthStateChange(listener: Listener) {
      listeners.add(listener);
      void getSession().then(({ data }) => {
        if (listeners.has(listener)) void Promise.resolve(listener('INITIAL_SESSION', data.session)).catch(() => {});
      });
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
