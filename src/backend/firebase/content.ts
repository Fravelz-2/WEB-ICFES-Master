/**
 * Contenido: lecciones y simulacros. En Firestore las claves (respuesta y explicación) viven en
 * documentos aparte que el navegador no puede leer; aquí se separan al guardar y se unen al calificar.
 */
import {
  backendError,
  BackendException,
  deniedError,
  duplicateError,
  finish,
  matches,
  parseColumns,
  sliceRows,
  sortRows,
  ok,
} from './query';
import type { Filter, QueryResult, QuerySpec, Role, Row, Store } from './types';

export const SLUG_TO_DB_AREA: Record<string, string> = {
  matematicas: 'matematicas',
  'lectura-critica': 'lectura_critica',
  'ciencias-naturales': 'ciencias_naturales',
  'sociales-ciudadanas': 'sociales',
  ingles: 'ingles',
};
const DB_AREAS = Object.values(SLUG_TO_DB_AREA);
const LEVELS: Record<string, string> = { básico: 'basico', intermedio: 'intermedio', avanzado: 'avanzado' };

const json = <T>(value: unknown, fallback: T): T => (typeof value === 'string' ? (JSON.parse(value) as T) : fallback);

/** Valores que una consulta admite para una columna, o null si no la limita. */
function allowed(filters: Filter[], column: string): string[] | null {
  const found = filters.find((f) => f.column === column && (f.op === 'eq' || f.op === 'in'));
  if (!found) return null;
  return [...new Set((found.op === 'in' ? (found.value as unknown[]) : [found.value]).map(String))];
}

const present = (rows: (Row | null)[]): Row[] => rows.filter((row): row is Row => row !== null);

// ---------------------------------------------------------------------------
// Claves de lección
// ---------------------------------------------------------------------------

type Keys = Record<string, Row>;

/** Recorre cada pregunta de la lección con el ID bajo el que se guarda su clave. */
function mapQuestions(content: Row, visit: (question: Row, keyId: string) => Row): Row {
  const list = (value: unknown, prefix: string) =>
    Array.isArray(value)
      ? value.map((item, index) => {
          if (!item || typeof item !== 'object') return item;
          const id = (item as Row).id || `q${index + 1}`;
          return visit({ ...(item as Row), id }, `${prefix}${id}`);
        })
      : value;

  const next = { ...content };
  if ('questions' in next) next.questions = list(next.questions, '');
  if (next.quiz && typeof next.quiz === 'object' && !Array.isArray(next.quiz)) {
    const quiz = visit(next.quiz as Row, 'quiz');
    if ('questions' in quiz) quiz.questions = list(quiz.questions, 'quiz:');
    next.quiz = quiz;
  }
  return next;
}

/** Saca respuesta y explicación del contenido. Una pregunta que no las trae conserva las que ya tenía. */
export function splitLessonKeys(content: Row, previous: Keys = {}): { content: Row; keys: Keys } {
  const keys: Keys = {};
  const clean = mapQuestions(content, (question, keyId) => {
    const { correct_answer, correctAnswer, explanation, ...rest } = question;
    const { explanation: oldExplanation, ...oldAnswer } = previous[keyId] ?? {};
    const answer = correct_answer != null ? { correct_answer } : correctAnswer != null ? { correctAnswer } : oldAnswer;
    const text = explanation ?? oldExplanation;
    const key = { ...answer, ...(text == null ? {} : { explanation: text }) };
    if (Object.keys(key).length > 0) keys[keyId] = key;
    return rest;
  });
  return { content: clean, keys };
}

export function mergeLessonKeys(content: Row, keys: Keys): Row {
  return mapQuestions(content, (question, keyId) => ({ ...question, ...keys[keyId] }));
}

// ---------------------------------------------------------------------------
// learning_content
// ---------------------------------------------------------------------------

const LIGHT_COLUMNS = ['id', 'area', 'phase', 'order_index', 'published', 'updated_at'];
const LIGHT_JSON_KEYS = ['title', 'summary', 'block'];

function needsDocument(columns: string | null): boolean {
  const parsed = parseColumns(columns ?? 'id');
  if (parsed === '*') return true;
  return parsed.some(({ source, jsonKey }) =>
    jsonKey ? !LIGHT_JSON_KEYS.includes(jsonKey) : !LIGHT_COLUMNS.includes(source)
  );
}

function lessonRow(doc: Row, keys: Keys | null): Row {
  const content = json<Row>(doc.content_json, {});
  return {
    id: doc.id,
    area: doc.area,
    phase: doc.phase,
    order_index: doc.order_index,
    published: doc.published,
    created_at: doc.created_at ?? null,
    updated_at: doc.updated_at ?? null,
    content: keys ? mergeLessonKeys(content, keys) : splitLessonKeys(content).content,
  };
}

async function loadLessons(store: Store, ids: string[], withKeys: boolean): Promise<Row[]> {
  const [docs, keys] = await Promise.all([
    store.getMany('learning_content', ids),
    withKeys ? store.getMany('learning_keys', ids) : null,
  ]);
  return docs.flatMap((doc, i) => (doc ? [lessonRow(doc, keys && json<Keys>(keys[i]?.keys_json, {}))] : []));
}

async function readLessons(store: Store, spec: QuerySpec, role: Role): Promise<QueryResult> {
  const withKeys = role === 'service' || role === 'grader';
  const filters: Filter[] =
    role === 'service' ? spec.filters : [...spec.filters, { column: 'published', op: 'eq', value: true }];

  const ids = allowed(filters, 'id');
  if (ids) {
    const full = needsDocument(spec.columns);
    const rows = sortRows(
      (await loadLessons(store, ids, withKeys && full)).filter((row) => matches(row, filters)),
      spec.orders
    );
    return finish(sliceRows(rows, spec.range), rows.length, spec);
  }

  // Sin IDs se resuelve con el catálogo ligero (una lectura por área) y solo se abren las lecciones de la página.
  const areas = (allowed(filters, 'area') ?? DB_AREAS).filter((area) => DB_AREAS.includes(area));
  const catalogs = present(await store.getMany('learning_catalog', areas));
  const rows = sortRows(
    catalogs.flatMap((catalog) => json<Row[]>(catalog.rows_json, [])).filter((row) => matches(row, filters)),
    spec.orders
  );
  const page = sliceRows(rows, spec.range);
  if (spec.head || !needsDocument(spec.columns)) return finish(page, rows.length, spec);
  return finish(
    await loadLessons(
      store,
      page.map((row) => String(row.id)),
      withKeys
    ),
    rows.length,
    spec
  );
}

const text = (value: unknown): string | null => (typeof value === 'string' && value ? value : null);

/** Guarda o borra una lección y deja iguales el contenido, las claves y el catálogo de su área. */
async function writeLesson(store: Store, op: QuerySpec['op'], id: string, input: Row): Promise<Row | null> {
  return store.transaction(async (tx) => {
    const [current, storedKeys] = await Promise.all([tx.get('learning_content', id), tx.get('learning_keys', id)]);
    if (op === 'insert' && current) throw new BackendException(duplicateError('learning_content'));
    if (!current && (op === 'update' || op === 'delete')) return null;

    const now = new Date().toISOString();
    const previousKeys = json<Keys>(storedKeys?.keys_json, {});
    const row: Row = { phase: 1, order_index: 0, published: false, ...current, ...input, id };
    const area = String(row.area);
    if (op !== 'delete' && !DB_AREAS.includes(area)) {
      throw new BackendException(backendError(`Área desconocida: ${area}`, '23514'));
    }

    const source = input.content ?? json<Row>(current?.content_json, {});
    const { content, keys } = splitLessonKeys(source as Row, previousKeys);
    const block = text(content.block) ?? text(content.blockId);
    if (block) Object.assign(content, { block, blockId: block });

    const light = {
      id,
      area,
      phase: row.phase,
      order_index: row.order_index,
      published: row.published,
      title: text(content.title),
      summary: text(content.summary),
      block,
    };
    const questions = Array.isArray(content.questions) ? content.questions : [];

    const areas = [...new Set([current?.area, op === 'delete' ? null : area].filter(Boolean).map(String))];
    const catalogs = await Promise.all(areas.map((name) => tx.get('learning_catalog', name)));

    areas.forEach((name, i) => {
      const rows = json<Row[]>(catalogs[i]?.rows_json, []).filter((item) => item.id !== id);
      if (op !== 'delete' && name === area) rows.push({ ...light, question_count: questions.length, updated_at: now });
      const sorted = sortRows(rows, [
        { column: 'order_index', ascending: true, nullsFirst: false },
        { column: 'id', ascending: true, nullsFirst: false },
      ]);
      tx.set('learning_catalog', name, { area: name, count: sorted.length, rows_json: JSON.stringify(sorted) });
    });

    if (op === 'delete') {
      tx.delete('learning_content', id);
      tx.delete('learning_keys', id);
      return lessonRow(current as Row, previousKeys);
    }

    const doc = {
      ...light,
      content_json: JSON.stringify(content),
      created_at: current?.created_at ?? now,
      updated_at: now,
    };
    tx.set('learning_content', id, doc);
    tx.set('learning_keys', id, { id, keys_json: JSON.stringify(keys) });
    return lessonRow(doc, keys);
  });
}

async function writeLessons(store: Store, spec: QuerySpec): Promise<QueryResult> {
  const rows: Row[] = [];
  if (spec.op === 'insert' || spec.op === 'upsert') {
    for (const input of spec.payload ?? []) {
      const id = text(input.id);
      if (!id) throw new BackendException(backendError('Falta el ID de la lección', '23502'));
      rows.push(...present([await writeLesson(store, spec.op, id, input)]));
    }
  } else {
    const ids = allowed(spec.filters, 'id');
    if (!ids) throw new BackendException(backendError('Las lecciones se editan y borran por ID', '21000'));
    for (const id of ids) rows.push(...present([await writeLesson(store, spec.op, id, spec.payload?.[0] ?? {})]));
  }
  return finish(rows, null, spec);
}

export function runLessons(store: Store, spec: QuerySpec, role: Role): Promise<QueryResult> {
  if (spec.op === 'select') return readLessons(store, spec, role);
  if (role !== 'service') throw new BackendException(deniedError('table learning_content'));
  return writeLessons(store, spec);
}

// ---------------------------------------------------------------------------
// exam_questions y su vista pública
// ---------------------------------------------------------------------------

const QUESTION_ID = new RegExp(
  `^sim-(${Object.keys(SLUG_TO_DB_AREA).join('|')})-(${Object.values(LEVELS).join('|')})-\\d+$`
);

export function packOfQuestion(id: string): string | null {
  const match = QUESTION_ID.exec(id);
  return match ? `${SLUG_TO_DB_AREA[match[1]]}__${match[2]}` : null;
}

function packsFor(filters: Filter[]): string[] {
  const ids = allowed(filters, 'id');
  if (ids) return [...new Set(ids.map(packOfQuestion).filter((pack): pack is string => pack !== null))];
  const areas = (allowed(filters, 'area') ?? DB_AREAS).filter((area) => DB_AREAS.includes(area));
  const levels = (allowed(filters, 'difficulty') ?? Object.keys(LEVELS)).flatMap((name) => LEVELS[name] ?? []);
  return areas.flatMap((area) => levels.map((level) => `${area}__${level}`));
}

async function countQuestions(store: Store, filters: Filter[]): Promise<number> {
  if (filters.some((f) => f.column === 'published' && f.value !== true)) return 0;
  const areas = (allowed(filters, 'area') ?? DB_AREAS).filter((area) => DB_AREAS.includes(area));
  const levels = allowed(filters, 'difficulty');
  const docs = present(await store.getMany('exam_coverage', areas));
  return docs.reduce((total, doc) => {
    if (!levels) return total + Number(doc.count ?? 0);
    const byLevel = (doc.by_difficulty ?? {}) as Row;
    return total + levels.reduce((sum, name) => sum + Number(byLevel[LEVELS[name]] ?? 0), 0);
  }, 0);
}

const COVERED_COLUMNS = ['area', 'difficulty', 'published'];

export async function runQuestions(store: Store, spec: QuerySpec, role: Role): Promise<QueryResult> {
  const withKeys = spec.table === 'exam_questions';
  if (withKeys && role !== 'service') throw new BackendException(deniedError('table exam_questions'));
  if (spec.op !== 'select') throw new BackendException(deniedError(`table ${spec.table} (solo lectura)`));

  const countable = spec.filters.every((f) => COVERED_COLUMNS.includes(f.column) && (f.op === 'eq' || f.op === 'in'));
  if (spec.head && countable) return ok(null, await countQuestions(store, spec.filters));

  const packIds = packsFor(spec.filters);
  const packs = await store.getMany('exam_packs', packIds);
  const packOf = new Map<unknown, string>();
  const all = packs.flatMap((pack, i) =>
    json<Row[]>(pack?.questions_json, []).map((question) => {
      // La vista pública conserva la columna `explanation`, siempre vacía.
      const { correct_answer: _answer, explanation: _explanation, ...rest } = question;
      packOf.set(rest.id, packIds[i]);
      return { ...rest, explanation: null } as Row;
    })
  );
  const rows = sortRows(
    all.filter((row) => matches(row, spec.filters)),
    spec.orders
  );
  let page = sliceRows(rows, spec.range);

  if (withKeys && !spec.head) {
    const needed = [...new Set(page.map((row) => packOf.get(row.id) as string))];
    const keyDocs = await store.getMany('exam_keys', needed);
    const missing = needed.filter((_, i) => !keyDocs[i]);
    // Sin claves no se puede calificar: mejor un error que dar todo por incorrecto.
    if (missing.length > 0) throw new BackendException(backendError(`Faltan claves de ${missing.join(', ')}`));
    const keys: Keys = Object.assign({}, ...keyDocs.map((doc) => json<Keys>(doc?.keys_json, {})));
    page = page.map((row) => ({ ...row, ...keys[String(row.id)] }));
  }
  return finish(page, rows.length, spec);
}
