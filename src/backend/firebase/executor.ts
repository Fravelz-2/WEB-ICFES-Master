import { runLessons, runQuestions } from './content';
import {
  backendError,
  BackendException,
  deniedError,
  duplicateError,
  fail,
  finish,
  matches,
  sliceRows,
  sortRows,
  toBackendError,
} from './query';
import { decodeRow, docId, encodeRow, gamificationDefaults, SERVER_COLUMNS, TABLES } from './tables';
import type { Execute, QueryResult, QuerySpec, Role, Row, Store } from './types';

/** Tablas en las que el navegador solo puede crear. */
const APPEND_ONLY = ['exam_results', 'support_requests', 'profile_reports'];

const isDenied = (err: unknown) => toBackendError(err).code === '42501';

function idsFrom(spec: QuerySpec, key: string): string[] | null {
  const found = spec.filters.find((f) => f.column === key && (f.op === 'eq' || f.op === 'in'));
  if (!found) return null;
  return [...new Set((found.op === 'in' ? (found.value as unknown[]) : [found.value]).map(String))];
}

/** Filas que cumplen los filtros, sin orden ni página. */
async function findRows(store: Store, spec: QuerySpec, key: string): Promise<Row[]> {
  const ids = idsFrom(spec, key);
  // Firestore filtra por una igualdad y el resto se evalúa aquí: así no hace falta ningún índice compuesto.
  const equal = spec.filters.find((f) => f.op === 'eq');
  const rows = ids
    ? await store.getMany(spec.table, ids.map(docId))
    : await store.query(spec.table, { where: equal ? [[equal.column, equal.value]] : [] });
  return rows.filter((row): row is Row => row !== null && matches(row, spec.filters));
}

async function select(store: Store, spec: QuerySpec, key: string): Promise<QueryResult> {
  if (spec.filters.length === 0 && spec.orders.length <= 1) {
    const total = spec.count ? await store.count(spec.table) : null;
    if (spec.head) return finish([], total, spec);
    const { range, orders } = spec;
    const rows = await store.query(spec.table, {
      orderBy: orders[0],
      offset: range?.from,
      limit: range ? range.to - range.from + 1 : undefined,
    });
    return finish(rows, total, spec);
  }
  const rows = await findRows(store, spec, key);
  return finish(sliceRows(sortRows(rows, spec.orders), spec.range), rows.length, spec);
}

async function save(store: Store, spec: QuerySpec, key: string, role: Role, input: Row): Promise<Row> {
  const { table, op } = spec;
  const row = encodeRow({ ...TABLES[table].defaults?.(input), ...input });
  if (row[key] == null) throw new BackendException(backendError(`null value in column "${key}"`, '23502'));
  const id = docId(row[key]);

  if (role === 'user' && op === 'insert' && APPEND_ONLY.includes(table)) {
    try {
      await store.create(table, id, row);
    } catch (err) {
      // Las reglas niegan escribir sobre un documento que ya existe. Los reportes no se pueden leer para comprobarlo.
      const exists = table === 'profile_reports' || (await store.get(table, id).catch(() => null)) !== null;
      throw isDenied(err) && exists ? new BackendException(duplicateError(table)) : err;
    }
    return decodeRow(table, id, row);
  }

  return store.transaction(async (tx) => {
    const current = await tx.get(table, id);
    if (current && op === 'insert') throw new BackendException(duplicateError(table));
    let fields = row;
    if (role === 'user' && current) {
      // Un «crear si falta» que llega tarde no debe pisar lo que el servidor ya otorgó.
      fields = Object.fromEntries(Object.entries(row).filter(([name]) => !SERVER_COLUMNS[table]?.includes(name)));
    } else if (role === 'service' && !current && table === 'user_gamification') {
      fields = { ...gamificationDefaults(id), ...row };
    }
    tx.set(table, id, fields);
    return { ...current, ...decodeRow(table, id, fields) };
  });
}

async function change(store: Store, spec: QuerySpec, key: string): Promise<Row[]> {
  const patch = encodeRow(spec.payload?.[0] ?? {});
  const ids = idsFrom(spec, key) ?? (await findRows(store, spec, key)).map((row) => String(row[key]));
  const changed: Row[] = [];
  for (const id of ids.map(docId)) {
    const row = await store.transaction(async (tx) => {
      const current = await tx.get(spec.table, id);
      // Se vuelve a filtrar dentro de la transacción: `.eq('status', 'pending')` decide una sola vez.
      if (!current || !matches(current, spec.filters)) return null;
      if (spec.op === 'delete') tx.delete(spec.table, id);
      else tx.set(spec.table, id, patch);
      return { ...current, ...decodeRow(spec.table, id, patch) };
    });
    if (row) changed.push(row);
  }
  return changed;
}

async function runTable(store: Store, spec: QuerySpec, role: Role): Promise<QueryResult> {
  const { key } = TABLES[spec.table];
  if (spec.op === 'select') return select(store, spec, key);
  if (spec.op === 'update' || spec.op === 'delete') {
    if (spec.filters.length === 0) throw new BackendException(backendError('UPDATE requires a WHERE clause', '21000'));
    return finish(await change(store, spec, key), null, spec);
  }
  const rows: Row[] = [];
  for (const input of spec.payload ?? []) rows.push(await save(store, spec, key, role, input));
  return finish(rows, null, spec);
}

/** Ejecuta una consulta sobre Firestore. Nunca lanza: los fallos vuelven en `error`. */
export function createExecutor(store: Store, role: Role): Execute {
  return async (spec) => {
    try {
      if (spec.table === 'learning_content') return await runLessons(store, spec, role);
      if (spec.table === 'exam_questions' || spec.table === 'exam_questions_public') {
        return await runQuestions(store, spec, role);
      }
      // El Admin SDK se salta las reglas: sin usuario, el servidor solo puede leer contenido.
      if (!TABLES[spec.table] || role === 'public' || role === 'grader') {
        throw new BackendException(deniedError(`table ${spec.table}`));
      }
      return await runTable(store, spec, role);
    } catch (err) {
      // Como RLS: leer algo ajeno o inexistente no da filas, en vez de fallar.
      if (role === 'user' && spec.op === 'select' && isDenied(err)) return finish([], 0, spec);
      return fail(toBackendError(err));
    }
  };
}
