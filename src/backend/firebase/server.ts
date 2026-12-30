import 'server-only';

/** Entrada para rutas y servicios de servidor. */
import { getAdminStore } from './admin';
import * as rewards from './rewards';
import { runRpc } from './rpc';
import { verifyIdToken } from './token';
import type { QuerySpec, Row } from './types';

export async function awardXp(userId: string, points: number, reason: string, options?: { useDoubleXp?: boolean }) {
  return rewards.awardXp(await getAdminStore(), userId, points, reason, options);
}

export async function awardCoins(userId: string, amount: number, reason: string) {
  return rewards.awardCoins(await getAdminStore(), userId, amount, reason);
}

export async function spendCoins(userId: string, amount: number, item: string) {
  return rewards.spendCoins(await getAdminStore(), userId, amount, item);
}

/** Usuario del encabezado `Authorization: Bearer`, o null. */
export async function getBearerUser(request: Request) {
  const header = request.headers.get('authorization') ?? '';
  return header.startsWith('Bearer ') ? verifyIdToken(header.slice(7)) : null;
}

/** Cuerpo de `POST /api/backend/rpc/{nombre}/`. */
export async function handleRpc(name: string, args: Row, userId: string | null): Promise<Response> {
  const headers = { 'Cache-Control': 'no-store' };
  try {
    const { data, error, status } = await runRpc(await getAdminStore(), name, args, userId);
    if (error) return Response.json({ error: error.message, code: error.code }, { status, headers });
    return Response.json({ data }, { headers });
  } catch (err) {
    console.error(`[rpc/${name}]`, err instanceof Error ? err.message : err);
    return Response.json({ error: 'El servicio no está disponible en este momento' }, { status: 503, headers });
  }
}

/**
 * Ejecuta con acceso total una consulta construida en el navegador. Úsalo solo tras comprobar que quien llama
 * es administrador: aquí no se valida nada.
 */
export async function runAdminQuery(spec: QuerySpec) {
  const { createExecutor } = await import('./executor');
  return createExecutor(await getAdminStore(), 'service')(spec);
}
