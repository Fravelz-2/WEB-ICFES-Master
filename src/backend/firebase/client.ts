import { getFirebasePublicConfig, hasServerCredential } from './config';
import { backendError, createFrom, fail, toBackendError } from './query';
import type { Execute, ExecuteRpc, Role } from './types';

/**
 * Cliente con la forma de supabase-js sobre Firebase. Se crea al instante; el SDK (web o Admin) se carga
 * con la primera llamada, y solo el que toca: el empaquetador resuelve `typeof window` en cada lado.
 */

const isServer = typeof window === 'undefined';

function executorFor(role: Role): Execute {
  let ready: Promise<Execute> | undefined;
  const load = async (): Promise<Execute> => {
    const { createExecutor } = await import('./executor');
    if (typeof window === 'undefined') {
      const { getAdminStore } = await import('./admin');
      return createExecutor(await getAdminStore(), role);
    }
    const { createBrowserExecutor } = await import('./browser');
    return createBrowserExecutor(createExecutor);
  };
  return async (spec) => {
    try {
      ready ??= load();
      return await (
        await ready
      )(spec);
    } catch (err) {
      ready = undefined;
      return fail(toBackendError(err), 503);
    }
  };
}

const serverRpc =
  (role: Role): ExecuteRpc =>
  async (name, args) => {
    if (typeof window !== 'undefined') return fail(backendError('Solo disponible en servidor'));
    try {
      const [{ getAdminStore }, { runRpc }] = await Promise.all([import('./admin'), import('./rpc')]);
      // Con rol de servicio el usuario es el que indica la llamada; sin él, solo valen las RPC públicas.
      const uid = role === 'service' ? String(args.p_user_id ?? args.p_invitee_id ?? '') : null;
      return await runRpc(await getAdminStore(), name, args, uid || null);
    } catch (err) {
      return fail(toBackendError(err), 503);
    }
  };

const browserRpc: ExecuteRpc = async (name, args) => {
  const { callRpc } = await import('./browser');
  return callRpc(name, args);
};

/** Cliente del navegador. Null si faltan las variables públicas. */
export function createFirebaseBrowserClient(options: { execute?: Execute } = {}) {
  const config = getFirebasePublicConfig();
  if (!config) return null;
  if (isServer) return createFirebaseServerClient('public');
  return {
    from: createFrom(options.execute ?? executorFor('user')),
    rpc: (name: string, args: Record<string, unknown> = {}) => browserRpc(name, args),
    auth: createLazyAuth(),
  };
}

/** Cliente de servidor. Con rol `service` devuelve null si no hay credencial. */
export function createFirebaseServerClient(role: Exclude<Role, 'user'>, accessToken?: string) {
  const config = getFirebasePublicConfig();
  if (!config || (role === 'service' && !hasServerCredential())) return null;
  return {
    from: createFrom(executorFor(role)),
    rpc: (name: string, args: Record<string, unknown> = {}) => serverRpc(role)(name, args),
    auth: {
      /** Comprueba la firma del token; no necesita credencial de servidor. */
      async getUser(jwt = accessToken) {
        const { verifyIdToken } = await import('./token');
        const user = jwt ? await verifyIdToken(jwt) : null;
        return user
          ? { data: { user }, error: null }
          : { data: { user: null }, error: new Error('Auth session missing!') };
      },
      async getSession() {
        return { data: { session: null }, error: null };
      },
      onAuthStateChange() {
        return { data: { subscription: { unsubscribe() {} } } };
      },
    },
  };
}

type BrowserAuth = Awaited<ReturnType<typeof loadBrowserAuth>>;
type AuthListener = Parameters<BrowserAuth['onAuthStateChange']>[0];

async function loadBrowserAuth() {
  const { createBrowserAuth } = await import('./browserAuth');
  return createBrowserAuth();
}

function createLazyAuth() {
  let ready: Promise<BrowserAuth> | undefined;
  const auth = () => (ready ??= loadBrowserAuth());

  type Method = Exclude<keyof BrowserAuth, 'onAuthStateChange'>;
  const lazy =
    <K extends Method>(name: K) =>
    async (...args: Parameters<BrowserAuth[K]>): Promise<Awaited<ReturnType<BrowserAuth[K]>>> => {
      const method = (await auth())[name] as (...a: Parameters<BrowserAuth[K]>) => ReturnType<BrowserAuth[K]>;
      return await method(...args);
    };

  return {
    signUp: lazy('signUp'),
    signInWithPassword: lazy('signInWithPassword'),
    signInWithOAuth: lazy('signInWithOAuth'),
    signOut: lazy('signOut'),
    getSession: lazy('getSession'),
    getUser: lazy('getUser'),
    resetPasswordForEmail: lazy('resetPasswordForEmail'),
    verifyOtp: lazy('verifyOtp'),
    updateUser: lazy('updateUser'),
    onAuthStateChange(listener: AuthListener) {
      let stop: (() => void) | undefined;
      let cancelled = false;
      void auth()
        .then((loaded) => {
          if (!cancelled) stop = loaded.onAuthStateChange(listener);
        })
        .catch((err: unknown) => {
          console.error('Firebase Auth no se pudo cargar:', err);
          if (!cancelled) void listener('INITIAL_SESSION', null);
        });
      return {
        data: {
          subscription: {
            unsubscribe() {
              cancelled = true;
              stop?.();
            },
          },
        },
      };
    },
  };
}
