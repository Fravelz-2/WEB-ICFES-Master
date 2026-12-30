import { decodeRow } from './tables';
import type { Row, ServerStore, StoreQuery } from './types';

/** Firestore en memoria para pruebas. Las transacciones van en fila, así que no simula reintentos. */
export function createMemoryStore(seed: Record<string, Row> = {}) {
  const docs = new Map<string, Row>(Object.entries(structuredClone(seed)));
  const reads: string[] = [];
  let queue: Promise<unknown> = Promise.resolve();

  const read = (collection: string, id: string): Row | null => {
    reads.push(`${collection}/${id}`);
    const doc = docs.get(`${collection}/${id}`);
    return doc ? decodeRow(collection, id, structuredClone(doc)) : null;
  };
  const write = (collection: string, id: string, fields: Row) => {
    for (const value of Object.values(fields)) if (value === undefined) throw new Error('undefined en Firestore');
    docs.set(`${collection}/${id}`, structuredClone({ ...docs.get(`${collection}/${id}`), ...fields }));
  };
  const search = (collection: string, { where = [], orderBy, offset = 0, limit }: StoreQuery): Row[] => {
    const ids = [...docs.keys()].filter((path) => path.startsWith(`${collection}/`)).sort();
    const rows = ids
      .map((path) => read(collection, path.slice(collection.length + 1)) as Row)
      .filter((row) => where.every(([column, value]) => row[column] === value));
    if (orderBy) {
      const sign = orderBy.ascending ? 1 : -1;
      rows.sort((a, b) => (String(a[orderBy.column]) < String(b[orderBy.column]) ? -sign : sign));
    }
    return rows.slice(offset, limit === undefined ? undefined : offset + limit);
  };

  const store: ServerStore = {
    get: async (collection, id) => read(collection, id),
    getMany: async (collection, ids) => ids.map((id) => read(collection, id)),
    query: async (collection, query) => search(collection, query),
    count: async (collection) => [...docs.keys()].filter((path) => path.startsWith(`${collection}/`)).length,
    async create(collection, id, fields) {
      if (docs.has(`${collection}/${id}`)) throw Object.assign(new Error('denied'), { code: 'permission-denied' });
      write(collection, id, fields);
    },
    transaction(run) {
      const next = queue.then(async () => {
        const writes: (() => void)[] = [];
        const guard = () => {
          if (writes.length > 0) throw new Error('Firestore exige leer antes de escribir');
        };
        const result = await run({
          get: async (collection, id) => (guard(), read(collection, id)),
          query: async (collection, where) => (guard(), search(collection, { where })),
          set: (collection, id, fields) => void writes.push(() => write(collection, id, fields)),
          delete: (collection, id) => void writes.push(() => docs.delete(`${collection}/${id}`)),
        });
        writes.forEach((apply) => apply());
        return result;
      });
      queue = next.catch(() => {});
      return next;
    },
  };
  return { store, docs, reads };
}
