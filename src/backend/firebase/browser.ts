/** Firestore en el navegador, con la versión `lite`: sin conexión falla enseguida, como Supabase, en vez de encolar. */
import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth';
import {
  collection as collectionRef,
  connectFirestoreEmulator,
  doc,
  getCount,
  getDoc,
  getDocs,
  getFirestore,
  limit as limitTo,
  orderBy as orderByColumn,
  query as buildQuery,
  runTransaction,
  setDoc,
  where as whereColumn,
  type Firestore,
  type QueryConstraint,
} from 'firebase/firestore/lite';
import { emulatorsEnabled, getFirebasePublicConfig } from './config';
import type { createExecutor } from './executor';
import { shrinkRowImages } from './images';
import { backendError, deniedError, fail, finish, ok } from './query';
import { RPC_PATH } from './sessionCookies';
import { decodeRow } from './tables';
import type { Execute, QueryResult, Row, Store } from './types';

let services: { auth: Auth; db: Firestore } | undefined;

function getFirebaseApp(): FirebaseApp {
  const config = getFirebasePublicConfig();
  if (!config) throw new Error('Firebase no configurado');
  return getApps().length > 0 ? getApp() : initializeApp(config);
}

export function getBrowserServices() {
  if (!services) {
    const app = getFirebaseApp();
    services = { auth: getAuth(app), db: getFirestore(app) };
    if (emulatorsEnabled()) {
      connectAuthEmulator(services.auth, 'http://127.0.0.1:9099', { disableWarnings: true });
      connectFirestoreEmulator(services.db, '127.0.0.1', 8080);
    }
  }
  return services;
}

function createBrowserStore(db: Firestore): Store {
  const ref = (collection: string, id: string) => doc(db, collection, id);
  const get = async (collection: string, id: string): Promise<Row | null> => {
    const snapshot = await getDoc(ref(collection, id));
    return snapshot.exists() ? decodeRow(collection, id, snapshot.data()) : null;
  };
  return {
    get,
    getMany: (collection, ids) => Promise.all(ids.map((id) => get(collection, id))),
    async query(collection, { where = [], orderBy, offset = 0, limit }) {
      const parts: QueryConstraint[] = where.map(([column, value]) => whereColumn(column, '==', value));
      if (orderBy) parts.push(orderByColumn(orderBy.column, orderBy.ascending ? 'asc' : 'desc'));
      if (limit !== undefined) parts.push(limitTo(offset + limit));
      const { docs } = await getDocs(buildQuery(collectionRef(db, collection), ...parts));
      return docs.slice(offset).map((item) => decodeRow(collection, item.id, item.data()));
    },
    count: async (collection) => (await getCount(collectionRef(db, collection))).data().count,
    async create(collection, id, fields) {
      await setDoc(ref(collection, id), fields);
    },
    transaction: (run) =>
      runTransaction(db, (tx) =>
        run({
          async get(collection, id) {
            const snapshot = await tx.get(ref(collection, id));
            return snapshot.exists() ? decodeRow(collection, id, snapshot.data()) : null;
          },
          set(collection, id, fields) {
            tx.set(ref(collection, id), fields, { mergeFields: Object.keys(fields) });
          },
          delete(collection, id) {
            tx.delete(ref(collection, id));
          },
        })
      ),
  };
}

export function createBrowserExecutor(create: typeof createExecutor): Execute {
  const { auth, db } = getBrowserServices();
  const execute = create(createBrowserStore(db), 'user');
  return async (spec) => {
    await auth.authStateReady();
    if (!auth.currentUser) {
      // Sin cuenta (modo demo) no hay filas visibles; así la app usa su contenido estático.
      return spec.op === 'select' ? finish([], 0, spec) : fail(deniedError(`table ${spec.table}`), 401);
    }
    const payload = spec.payload && (await Promise.all(spec.payload.map((row) => shrinkRowImages(row))));
    const result = await execute({ ...spec, payload });
    if (spec.table === 'users' && spec.op === 'upsert' && !result.error) {
      // El código de invitación lo genera el servidor cuando la fila ya existe.
      const { error } = await callRpc('ensure_referral_code', {});
      if (error) console.warn('No se pudo generar el código de referido:', error.message);
    }
    return result;
  };
}

export async function callRpc(name: string, args: Row): Promise<QueryResult> {
  const { auth } = getBrowserServices();
  await auth.authStateReady();
  try {
    const token = await auth.currentUser?.getIdToken();
    const response = await fetch(`${RPC_PATH}${encodeURIComponent(name)}/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(args),
    });
    const body = (await response.json()) as { data?: unknown; error?: string };
    if (!response.ok) return fail(backendError(body.error ?? 'Error del servidor', String(response.status)));
    return ok(body.data ?? null);
  } catch (err) {
    return fail(backendError(err instanceof Error ? err.message : String(err), 'network'), 0);
  }
}
