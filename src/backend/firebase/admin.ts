/** Admin SDK. Solo se carga en servidor, con `import()` detrás de una comprobación de `window`. */
import { cert, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, type Firestore, type Query } from 'firebase-admin/firestore';
import { getFirebasePublicConfig, readServiceAccount } from './config';
import { decodeRow } from './tables';
import type { Row, ServerStore, StoreQuery } from './types';

const APP_NAME = 'icfes-backend';
/** Los simulacros solo cambian al publicar contenido; guardarlos un rato evita releerlos en cada calificación. */
const CACHED = ['exam_packs', 'exam_keys', 'exam_coverage'];
const CACHE_MS = 5 * 60 * 1000;

function openApp(): App {
  const existing = getApps().find((app) => app.name === APP_NAME);
  if (existing) return existing;
  const account = readServiceAccount();
  if (account) return initializeApp({ credential: cert(account), projectId: account.projectId }, APP_NAME);
  if (process.env.FIRESTORE_EMULATOR_HOST) {
    return initializeApp({ projectId: getFirebasePublicConfig()?.projectId }, APP_NAME);
  }
  throw new Error('Falta FIREBASE_SERVICE_ACCOUNT o no es válida');
}

function applyQuery(base: Query, { where = [], orderBy, offset, limit }: StoreQuery): Query {
  let query = base;
  for (const [column, value] of where) query = query.where(column, '==', value);
  if (orderBy) query = query.orderBy(orderBy.column, orderBy.ascending ? 'asc' : 'desc');
  if (offset) query = query.offset(offset);
  if (limit !== undefined) query = query.limit(limit);
  return query;
}

export function createAdminStore(db: Firestore): ServerStore {
  const cache = new Map<string, { at: number; doc: Promise<Row | null> }>();
  const ref = (collection: string, id: string) => db.collection(collection).doc(id);

  async function fetchMany(collection: string, ids: string[]): Promise<(Row | null)[]> {
    if (ids.length === 0) return [];
    const docs = await db.getAll(...ids.map((id) => ref(collection, id)));
    return docs.map((doc) => (doc.exists ? decodeRow(collection, doc.id, doc.data() as Row) : null));
  }

  async function getMany(collection: string, ids: string[]): Promise<(Row | null)[]> {
    if (!CACHED.includes(collection)) return fetchMany(collection, ids);
    const now = Date.now();
    const stale = ids.filter((id) => now - (cache.get(`${collection}/${id}`)?.at ?? 0) > CACHE_MS);
    if (stale.length > 0) {
      const batch = fetchMany(collection, stale);
      stale.forEach((id, i) => {
        const key = `${collection}/${id}`;
        const doc = batch.then((docs) => docs[i]);
        cache.set(key, { at: now, doc });
        // Ni un fallo ni un hueco se guardan: el contenido puede estar a punto de publicarse.
        doc.then(
          (row) => row ?? cache.delete(key),
          () => cache.delete(key)
        );
      });
    }
    return Promise.all(ids.map((id) => cache.get(`${collection}/${id}`)?.doc ?? null));
  }

  return {
    get: async (collection, id) => (await getMany(collection, [id]))[0],
    getMany,
    async query(collection, query) {
      const { docs } = await applyQuery(db.collection(collection), query).get();
      return docs.map((doc) => decodeRow(collection, doc.id, doc.data()));
    },
    count: async (collection) => (await db.collection(collection).count().get()).data().count,
    async create(collection, id, fields) {
      await ref(collection, id).create(fields);
    },
    transaction: (run) =>
      db.runTransaction(
        (tx) =>
          run({
            async get(collection, id) {
              const doc = await tx.get(ref(collection, id));
              return doc.exists ? decodeRow(collection, doc.id, doc.data() as Row) : null;
            },
            async query(collection, where) {
              const { docs } = await tx.get(applyQuery(db.collection(collection), { where }));
              return docs.map((doc) => decodeRow(collection, doc.id, doc.data()));
            },
            set(collection, id, fields) {
              tx.set(ref(collection, id), fields, { mergeFields: Object.keys(fields) });
            },
            delete(collection, id) {
              tx.delete(ref(collection, id));
            },
          }),
        { maxAttempts: 10 }
      ),
  };
}

let store: ServerStore | undefined;

export async function getAdminStore(): Promise<ServerStore> {
  store ??= createAdminStore(getFirestore(openApp()));
  return store;
}

export function createSessionCookie(idToken: string, expiresIn: number): Promise<string> {
  return getAuth(openApp()).createSessionCookie(idToken, { expiresIn });
}
