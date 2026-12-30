import { GROUP_SIZE, leaderboard, leagueStateRow, MAX_WEEKLY_POINTS, syncLeague } from './leagues';
import { backendError, BackendException, fail, ok } from './query';
import { applyReferralCode, ensureReferralCode } from './referrals';
import type { QueryResult, Row, ServerStore } from './types';

export const USER_ID = /^[A-Za-z0-9_-]{6,128}$/;

type Handler = (store: ServerStore, userId: string, args: Row) => Promise<unknown>;

/** Funciones del usuario de la sesión. `p_user_id` se ignora: siempre actúan sobre `userId`. */
const HANDLERS: Record<string, Handler> = {
  async add_weekly_xp(store, userId, args) {
    const points = Number(args.p_points);
    if (!Number.isInteger(points) || points <= 0 || points > MAX_WEEKLY_POINTS)
      throw new BackendException(backendError('Puntos inválidos', '22023'));
    await syncLeague(store, userId, points);
    return null;
  },
  async assign_league_group(store, userId) {
    // También cubre a la app móvil, que crea su fila de usuario sin pasar por la web.
    const [state] = await Promise.all([syncLeague(store, userId), ensureReferralCode(store, userId)]);
    return state.groupId;
  },
  ensure_referral_code: (store, userId) => ensureReferralCode(store, userId),
  get_my_league_state: async (store, userId) => leagueStateRow(await syncLeague(store, userId), userId),
  get_my_leaderboard: async (store, userId) => leaderboard(store, await syncLeague(store, userId)),
  apply_referral_code: (store, userId, args) => applyReferralCode(store, userId, args),
};

async function publicProfile(store: ServerStore, userId: string) {
  const [user, stats] = await Promise.all([store.get('users', userId), store.get('user_gamification', userId)]);
  if (!user) return null;

  const groupId = typeof stats?.league_group_id === 'string' ? stats.league_group_id : null;
  const group = groupId ? await store.get('league_groups', groupId) : null;
  const weeklyXp = Number(stats?.weekly_xp ?? 0);
  const others = Object.values((group?.members ?? {}) as Record<string, number>);
  const achievements = (stats?.achievements ?? {}) as Row;
  const studyTime = (achievements._studyTime ?? {}) as Row;

  return {
    profile: {
      id: userId,
      displayName: user.display_name ?? null,
      username: user.username ?? null,
      bio: user.bio ?? null,
      profileImage: user.profile_image ?? null,
      createdAt: user.created_at ?? null,
    },
    gamification: {
      xp: Number(stats?.xp ?? 0),
      achievements,
      studyTimeMinutes: Number(studyTime.totalMinutes ?? 0),
      equippedLogoId: stats?.equipped_logo_id ?? null,
      shopInventory: Array.isArray(stats?.shop_inventory) ? stats.shop_inventory : [],
      league: {
        leagueRank: stats?.league_rank ?? 'novato',
        weeklyXp,
        groupNumber: group ? Number(group.group_number ?? 1) : null,
        memberCount: group ? Number(group.member_count ?? 0) : null,
        groupSize: GROUP_SIZE,
        myPosition: group && weeklyXp > 0 ? others.filter((xp) => xp > weeklyXp).length + 1 : null,
        inGroup: group !== null,
      },
    },
  };
}

/** Ejecuta una RPC. `userId` es el usuario ya verificado, o null si no hay sesión. */
export async function runRpc(store: ServerStore, name: string, args: Row, userId: string | null): Promise<QueryResult> {
  if (name === 'get_public_profile') {
    // Es la única que mira a otra persona, y solo devuelve lo que ya es público.
    const target = String(args.p_user_id ?? '');
    return USER_ID.test(target) ? ok(await publicProfile(store, target)) : fail(backendError('ID inválido', '22P02'));
  }
  const handler = Object.hasOwn(HANDLERS, name) ? HANDLERS[name] : undefined;
  if (!handler) return fail(backendError(`Could not find the function public.${name}`, 'PGRST202'), 404);
  if (!userId || !USER_ID.test(userId)) return fail(backendError('No autenticado', '42501'), 401);
  try {
    return ok(await handler(store, userId, args));
  } catch (err) {
    // Un fallo interno lo registra quien llama; al cliente solo le llega el rechazo previsto.
    if (err instanceof BackendException) return fail(err.error);
    throw err;
  }
}
