import { encodeRow, gamificationDefaults } from './tables';
import type { Row, ServerStore } from './types';

/** Economía de servidor: cada operación es una transacción y un `reason` se paga una sola vez. */

const TABLE = 'user_gamification';

/** Varias recompensas a la vez tocan el mismo documento; en fila no compiten entre sí por el bloqueo. */
const queues = new Map<string, Promise<unknown>>();

function inOrder<T>(userId: string, run: () => Promise<T>): Promise<T> {
  const next = (queues.get(userId) ?? Promise.resolve()).then(run, run);
  queues.set(userId, next);
  const clear = () => {
    if (queues.get(userId) === next) queues.delete(userId);
  };
  next.then(clear, clear);
  return next;
}

const list = (value: unknown): Row[] => (Array.isArray(value) ? (value as Row[]) : []);
const hasReason = (history: unknown, reason: string) => list(history).some((entry) => entry?.reason === reason);

function update<T>(store: ServerStore, userId: string, decide: (row: Row, now: string) => { patch?: Row; result: T }) {
  return inOrder(userId, () =>
    store.transaction(async (tx) => {
      const current = await tx.get(TABLE, userId);
      const row = { ...gamificationDefaults(userId), ...current };
      const now = new Date().toISOString();
      const { patch, result } = decide(row, now);
      if (patch) tx.set(TABLE, userId, encodeRow({ ...(current ? {} : row), ...patch, updated_at: now }));
      return result;
    })
  );
}

export function awardXp(
  store: ServerStore,
  userId: string,
  basePoints: number,
  reason: string,
  options: { useDoubleXp?: boolean } = {}
): Promise<{ awarded: boolean; xp: number; points: number }> {
  return update<{ awarded: boolean; xp: number; points: number }>(store, userId, (row, now) => {
    const xp = Number(row.xp ?? 0);
    if (basePoints <= 0 || hasReason(row.xp_history, reason)) return { result: { awarded: false, xp, points: 0 } };
    const active = options.useDoubleXp && Date.parse(String(row.double_xp_expires_at ?? '')) > Date.now();
    const multiplier = active ? 2 : 1;
    const points = basePoints * multiplier;
    const entry = { date: now, points, basePoints, multiplier, reason };
    return {
      patch: { xp: xp + points, xp_history: [...list(row.xp_history), entry] },
      result: { awarded: true, xp: xp + points, points },
    };
  });
}

export function awardCoins(
  store: ServerStore,
  userId: string,
  amount: number,
  reason: string
): Promise<{ awarded: boolean; coins: number }> {
  return update<{ awarded: boolean; coins: number }>(store, userId, (row, now) => {
    const total = Number(row.total_coins ?? 0);
    const spent = Number(row.spent_coins ?? 0);
    if (amount <= 0 || hasReason(row.coins_history, reason)) {
      return { result: { awarded: false, coins: total - spent } };
    }
    const entry = { date: now, amount, reason, type: 'earn' };
    return {
      patch: { total_coins: total + amount, coins_history: [...list(row.coins_history), entry] },
      result: { awarded: true, coins: total + amount - spent },
    };
  });
}

/** No es idempotente por artículo: los consumibles se compran varias veces. */
export function spendCoins(
  store: ServerStore,
  userId: string,
  amount: number,
  item: string
): Promise<{ spent: boolean; balance: number }> {
  return update<{ spent: boolean; balance: number }>(store, userId, (row, now) => {
    const balance = Number(row.total_coins ?? 0) - Number(row.spent_coins ?? 0);
    if (amount <= 0) return { result: { spent: false, balance } };
    if (balance < amount) throw new Error('Monedas insuficientes');
    const entry = { date: now, amount, item, type: 'spend' };
    return {
      patch: {
        spent_coins: Number(row.spent_coins ?? 0) + amount,
        coins_history: [...list(row.coins_history), entry],
      },
      result: { spent: true, balance: balance - amount },
    };
  });
}
