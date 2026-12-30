import type { BackendError, Execute, Filter, Order, QueryResult, QuerySpec, Row } from './types';

export function backendError(message: string, code = 'unknown'): BackendError {
  return { message, code, details: null, hint: null };
}

export const duplicateError = (table: string): BackendError =>
  backendError(`duplicate key value violates unique constraint "${table}_pkey"`, '23505');

export const deniedError = (what: string): BackendError => backendError(`permission denied for ${what}`, '42501');

/** Lleva un error propio por una promesa rechazada (por ejemplo, para abortar una transacción). */
export class BackendException extends Error {
  constructor(readonly error: BackendError) {
    super(error.message);
  }
}

/** Traduce cualquier fallo a la forma de error de supabase-js. */
export function toBackendError(err: unknown): BackendError {
  if (err instanceof BackendException) return err.error;
  const { message, code } = (err ?? {}) as { message?: unknown; code?: unknown };
  // El Admin SDK usa códigos gRPC numéricos; el web, textos.
  if (code === 7 || code === 'permission-denied') return deniedError('documento');
  return backendError(typeof message === 'string' ? message : String(err), String(code ?? 'unknown'));
}

export function ok(data: unknown, count: number | null = null): QueryResult {
  return { data, error: null, count, status: 200, statusText: 'OK' };
}

export function fail(error: BackendError, status = 400): QueryResult {
  return { data: null, error, count: null, status, statusText: 'Error' };
}

type SelectOptions = { count?: 'exact'; head?: boolean };

/** Consulta encadenable que se ejecuta al esperarla, como en supabase-js. */
class QueryBuilder implements PromiseLike<QueryResult> {
  private signal?: AbortSignal;
  private pending?: Promise<QueryResult>;

  constructor(
    private readonly execute: Execute,
    private readonly spec: QuerySpec
  ) {}

  select(columns = '*', options: SelectOptions = {}): this {
    this.spec.columns = columns;
    if (options.count) this.spec.count = true;
    if (options.head) this.spec.head = true;
    return this;
  }

  private filter(op: Filter['op'], column: string, value?: unknown): this {
    this.spec.filters.push({ op, column, value });
    return this;
  }

  eq(column: string, value: unknown): this {
    return this.filter('eq', column, value);
  }
  neq(column: string, value: unknown): this {
    return this.filter('neq', column, value);
  }
  in(column: string, values: readonly unknown[]): this {
    return this.filter('in', column, [...values]);
  }
  gt(column: string, value: unknown): this {
    return this.filter('gt', column, value);
  }
  gte(column: string, value: unknown): this {
    return this.filter('gte', column, value);
  }
  lt(column: string, value: unknown): this {
    return this.filter('lt', column, value);
  }
  lte(column: string, value: unknown): this {
    return this.filter('lte', column, value);
  }
  is(column: string, value: null): this {
    if (value !== null) throw new Error('is() solo admite null');
    return this.filter('isNull', column);
  }
  not(column: string, operator: string, value: null): this {
    if (operator !== 'is' || value !== null) throw new Error("not() solo admite ('columna', 'is', null)");
    return this.filter('notNull', column);
  }

  order(column: string, options: { ascending?: boolean; nullsFirst?: boolean } = {}): this {
    const ascending = options.ascending ?? true;
    this.spec.orders.push({ column, ascending, nullsFirst: options.nullsFirst ?? !ascending });
    return this;
  }

  limit(count: number): this {
    const from = this.spec.range?.from ?? 0;
    this.spec.range = { from, to: from + count - 1 };
    return this;
  }

  range(from: number, to: number): this {
    this.spec.range = { from, to };
    return this;
  }

  single(): this {
    this.spec.single = 'single';
    return this;
  }

  maybeSingle(): this {
    this.spec.single = 'maybeSingle';
    return this;
  }

  abortSignal(signal: AbortSignal): this {
    this.signal = signal;
    return this;
  }

  /** El SDK de Firebase ya decide sus reintentos; se acepta para no cambiar a quien llama. */
  retry(_enabled: boolean): this {
    return this;
  }

  private async run(): Promise<QueryResult> {
    const aborted = () => fail(backendError('AbortError: This operation was aborted', '20'), 0);
    const { signal } = this;
    if (signal?.aborted) return aborted();
    const work = this.execute(this.spec).catch((err: unknown) => fail(toBackendError(err)));
    if (!signal) return work;
    return new Promise((resolve) => {
      const onAbort = () => resolve(aborted());
      signal.addEventListener('abort', onAbort, { once: true });
      void work.then((result) => {
        signal.removeEventListener('abort', onAbort);
        resolve(result);
      });
    });
  }

  then<A = QueryResult, B = never>(
    onFulfilled?: ((value: QueryResult) => A | PromiseLike<A>) | null,
    onRejected?: ((reason: unknown) => B | PromiseLike<B>) | null
  ): Promise<A | B> {
    // Una consulta se ejecuta una sola vez aunque se espere dos veces: así no se repite una escritura.
    this.pending ??= this.run();
    return this.pending.then(onFulfilled, onRejected);
  }
}

export function createFrom(execute: Execute) {
  return (table: string) => {
    const start = (op: QuerySpec['op'], payload?: Row | Row[]) =>
      new QueryBuilder(execute, {
        table,
        op,
        columns: null,
        payload: payload === undefined ? undefined : Array.isArray(payload) ? payload : [payload],
        filters: [],
        orders: [],
      });
    return {
      select: (columns?: string, options?: SelectOptions) => start('select').select(columns, options),
      insert: (payload: Row | Row[]) => start('insert', payload),
      upsert: (payload: Row | Row[], _options?: { onConflict?: string }) => start('upsert', payload),
      update: (payload: Row) => start('update', payload),
      delete: () => start('delete'),
    };
  };
}

// ---------------------------------------------------------------------------
// Evaluación en memoria
// ---------------------------------------------------------------------------

function compare(a: unknown, b: unknown): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (typeof a === 'boolean' && typeof b === 'boolean') return Number(a) - Number(b);
  const [x, y] = [String(a), String(b)];
  return x < y ? -1 : x > y ? 1 : 0;
}

export function matches(row: Row, filters: Filter[]): boolean {
  return filters.every(({ column, op, value }) => {
    const cell = row[column] ?? null;
    if (op === 'isNull') return cell === null;
    // Igual que en SQL, un valor nulo no cumple ninguna comparación.
    if (cell === null) return false;
    switch (op) {
      case 'notNull':
        return true;
      case 'eq':
        return cell === value;
      case 'neq':
        return cell !== value;
      case 'in':
        return (value as unknown[]).includes(cell);
      case 'gt':
        return compare(cell, value) > 0;
      case 'gte':
        return compare(cell, value) >= 0;
      case 'lt':
        return compare(cell, value) < 0;
      case 'lte':
        return compare(cell, value) <= 0;
    }
  });
}

export function sortRows(rows: Row[], orders: Order[]): Row[] {
  if (orders.length === 0) return rows;
  return [...rows].sort((a, b) => {
    for (const { column, ascending, nullsFirst } of orders) {
      const [x, y] = [a[column] ?? null, b[column] ?? null];
      if (x === null || y === null) {
        if (x === y) continue;
        return (x === null) === nullsFirst ? -1 : 1;
      }
      const diff = compare(x, y);
      if (diff !== 0) return ascending ? diff : -diff;
    }
    return 0;
  });
}

export function sliceRows(rows: Row[], range: QuerySpec['range']): Row[] {
  return range ? rows.slice(range.from, range.to + 1) : rows;
}

interface Column {
  name: string;
  source: string;
  jsonKey?: string;
}

/** Admite `col`, `alias:col` y `alias:col->>clave`. */
export function parseColumns(columns: string): Column[] | '*' {
  if (columns.trim() === '*') return '*';
  if (columns.includes('(')) throw new Error(`Select no admitido: ${columns}`);
  return columns.split(',').map((part) => {
    const match = /^(?:(\w+):)?(\w+)(?:->>(\w+))?$/.exec(part.trim());
    if (!match) throw new Error(`Columna no admitida: ${part.trim()}`);
    const [, alias, source, jsonKey] = match;
    return { name: alias ?? jsonKey ?? source, source, jsonKey };
  });
}

export function project(row: Row, columns: string): Row {
  const parsed = parseColumns(columns);
  if (parsed === '*') return row;
  return Object.fromEntries(
    parsed.map(({ name, source, jsonKey }) => {
      if (!jsonKey) return [name, row[source] ?? null];
      const nested = row[source];
      // El catálogo ligero guarda `title`, `summary` y `block` como columnas, no dentro de `content`.
      const value = nested && typeof nested === 'object' ? (nested as Row)[jsonKey] : row[jsonKey];
      return [name, value == null ? null : typeof value === 'object' ? JSON.stringify(value) : String(value)];
    })
  );
}

/** Aplica columnas y `single`/`maybeSingle` a las filas ya recortadas. */
export function finish(rows: Row[], count: number | null, spec: QuerySpec): QueryResult {
  if (spec.head) return ok(null, count);
  if (spec.op !== 'select' && spec.columns === null) return ok(null);
  const data = rows.map((row) => project(row, spec.columns ?? '*'));
  if (!spec.single) return ok(data, count);
  if (data.length === 1) return ok(data[0], count);
  if (data.length === 0 && spec.single === 'maybeSingle') return ok(null, count);
  return fail(backendError(`JSON object requested, multiple (or no) rows returned (${data.length})`, 'PGRST116'), 406);
}
