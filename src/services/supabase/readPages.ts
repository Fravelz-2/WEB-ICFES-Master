const READ_TIMEOUT_MS = 8000;
const PAGE_SIZE = 500;

/** Abort fetch and also bound time spent waiting for a session before fetch starts. */
export async function withReadTimeout<T>(
  read: (signal: AbortSignal) => PromiseLike<T>,
  timeoutMs = READ_TIMEOUT_MS
): Promise<T> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new Error('Se agotó el tiempo de lectura'));
    }, timeoutMs);
  });
  try {
    return await Promise.race([read(controller.signal), deadline]);
  } finally {
    clearTimeout(timer);
  }
}

interface PageRequest {
  from: number;
  to: number;
  count?: 'exact';
  signal: AbortSignal;
}

interface PageResult<T> {
  data: T[] | null;
  error: { message: string } | null;
  count: number | null;
}

/** Use a stable, unique order. A short page can be the API cap, not the end. */
export function readPages<T>(
  source: string,
  read: (page: PageRequest) => PromiseLike<PageResult<T>>,
  limit = Infinity,
  timeoutMs = READ_TIMEOUT_MS
): Promise<T[]> {
  return withReadTimeout(async (signal) => {
    const rows: T[] = [];
    let end = limit;
    let knownTotal = false;
    while (rows.length < end) {
      signal.throwIfAborted();
      const from = rows.length;
      const to = Math.min(end, from + PAGE_SIZE) - 1;
      const { data, count, error } = await read({ from, to, count: from === 0 ? 'exact' : undefined, signal });
      if (error) throw new Error(`Error leyendo ${source}: ${error.message}`);
      if (count != null && Number.isFinite(count)) {
        end = Math.min(end, count);
        knownTotal = true;
      }
      if (!data?.length) {
        if (knownTotal && from < end) throw new Error(`Lectura incompleta de ${source}`);
        break;
      }
      rows.push(...data);
    }
    return rows;
  }, timeoutMs);
}
