export type Row = Record<string, unknown>;

export interface BackendError {
  message: string;
  code: string;
  details: string | null;
  hint: string | null;
}

export interface QueryResult {
  data: unknown;
  error: BackendError | null;
  count: number | null;
  status: number;
  statusText: string;
}

export interface Filter {
  column: string;
  op: 'eq' | 'neq' | 'in' | 'gt' | 'gte' | 'lt' | 'lte' | 'notNull' | 'isNull';
  value?: unknown;
}

export interface Order {
  column: string;
  ascending: boolean;
  nullsFirst: boolean;
}

/** Consulta ya construida. Es JSON puro: se puede enviar a una ruta de servidor y ejecutarla allí. */
export interface QuerySpec {
  table: string;
  op: 'select' | 'insert' | 'upsert' | 'update' | 'delete';
  /** Columnas pedidas; null en una escritura sin `.select()`. */
  columns: string | null;
  payload?: Row[];
  filters: Filter[];
  orders: Order[];
  range?: { from: number; to: number };
  count?: boolean;
  head?: boolean;
  single?: 'single' | 'maybeSingle';
}

export type Execute = (spec: QuerySpec) => Promise<QueryResult>;
export type ExecuteRpc = (name: string, args: Row) => Promise<QueryResult>;

/**
 * - `user`: navegador, con las reglas de Firestore.
 * - `public`: servidor sin usuario; solo contenido publicado y sin claves.
 * - `grader`: igual que `public`, pero las lecciones traen sus claves para calificar.
 * - `service`: servidor con acceso total.
 */
export type Role = 'user' | 'public' | 'grader' | 'service';

export interface StoreQuery {
  where?: [string, unknown][];
  orderBy?: { column: string; ascending: boolean };
  offset?: number;
  limit?: number;
}

export interface Tx {
  get(collection: string, id: string): Promise<Row | null>;
  /** Escribe solo los campos dados y reemplaza cada uno entero; crea el documento si no existe. */
  set(collection: string, id: string, fields: Row): void;
  delete(collection: string, id: string): void;
}

export interface Store {
  get(collection: string, id: string): Promise<Row | null>;
  getMany(collection: string, ids: string[]): Promise<(Row | null)[]>;
  query(collection: string, query: StoreQuery): Promise<Row[]>;
  count(collection: string): Promise<number>;
  /** Crea sin leer antes (el navegador no puede leer soporte ni reportes). */
  create(collection: string, id: string, fields: Row): Promise<void>;
  transaction<T>(run: (tx: Tx) => Promise<T>): Promise<T>;
}

export interface ServerTx extends Tx {
  query(collection: string, where: [string, unknown][]): Promise<Row[]>;
}

export interface ServerStore extends Omit<Store, 'transaction'> {
  transaction<T>(run: (tx: ServerTx) => Promise<T>): Promise<T>;
}
