import { gamificationDefaults } from './tables';
import type { Row, ServerStore } from './types';

/**
 * Ligas semanales. El grupo guarda el XP de cada miembro (`members`), así la clasificación final sigue
 * disponible aunque sus jugadores pasen de semana en momentos distintos.
 */

export const GROUP_SIZE = 30;
const SMALL_GROUP = 10;
export const MAX_WEEKLY_POINTS = 5000;

/** Orden de las ligas con cuántos suben y bajan. Copia de `RANKS`; una prueba comprueba que coinciden. */
export const LEAGUES = [
  { id: 'novato', promote: 15, demote: 0 },
  { id: 'explorador', promote: 10, demote: 5 },
  { id: 'aprendiz', promote: 10, demote: 10 },
  { id: 'competente', promote: 5, demote: 10 },
  { id: 'avanzado', promote: 5, demote: 10 },
  { id: 'experto', promote: 3, demote: 10 },
  { id: 'maestro', promote: 0, demote: 5 },
];

const BOGOTA_DATE = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' });

/** Semana ISO en hora de Bogotá, p. ej. `2026-W24`. */
export function weekId(date = new Date()): string {
  const day = new Date(`${BOGOTA_DATE.format(date)}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + 4 - (day.getUTCDay() || 7));
  const yearStart = Date.UTC(day.getUTCFullYear(), 0, 1);
  const week = Math.ceil(((day.getTime() - yearStart) / 86_400_000 + 1) / 7);
  return `${day.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

type Members = Record<string, number>;

const membersOf = (group: Row | null): Members => (group?.members ?? {}) as Members;

function standings(members: Members): [string, number][] {
  return Object.entries(members).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
}

/** Liga de la semana siguiente según la posición final en el grupo. Sin XP no se asciende. */
export function nextLeague(rank: string, members: Members, userId: string): string {
  const index = Math.max(
    0,
    LEAGUES.findIndex((league) => league.id === rank)
  );
  const table = standings(members);
  const position = table.findIndex(([id]) => id === userId);
  if (position < 0) return LEAGUES[index].id;

  let { promote, demote } = LEAGUES[index];
  if (table.length < SMALL_GROUP) {
    demote = 0;
    promote = Math.min(promote, Math.floor(table.length / 2));
  }
  if (position < promote && table[position][1] > 0) return LEAGUES[Math.min(index + 1, LEAGUES.length - 1)].id;
  if (table.length > demote && position >= table.length - demote) return LEAGUES[Math.max(index - 1, 0)].id;
  return LEAGUES[index].id;
}

export interface LeagueState {
  rank: string;
  week: string;
  groupId: string;
  groupNumber: number;
  members: Members;
}

/** Pone al usuario en un grupo de la semana actual (si aún no está) y le suma `points`. */
export function syncLeague(store: ServerStore, userId: string, points = 0, now = new Date()): Promise<LeagueState> {
  const week = weekId(now);
  return store.transaction(async (tx) => {
    const stored = await tx.get('user_gamification', userId);
    const profile: Row = stored ?? gamificationDefaults(userId);
    const oldGroup = profile.league_group_id ? await tx.get('league_groups', String(profile.league_group_id)) : null;
    const isCurrent = oldGroup?.week === week && userId in membersOf(oldGroup);

    let rank = String(profile.league_rank ?? 'novato');
    let group = oldGroup;
    if (!isCurrent) {
      if (oldGroup && oldGroup.week !== week) rank = nextLeague(rank, membersOf(oldGroup), userId);
      const key = `${week}__${rank}`;
      const groups = await tx.query('league_groups', [['week_rank', key]]);
      group = groups.find((item) => Number(item.member_count) < GROUP_SIZE) ?? {
        id: `${key}__${groups.length + 1}`,
        league_rank: rank,
        week,
        week_rank: key,
        group_number: groups.length + 1,
        created_at: now.toISOString(),
      };
    }

    const current = group as Row;
    const members = { ...membersOf(current) };
    const weeklyXp = (members[userId] ?? 0) + points;
    members[userId] = weeklyXp;
    const groupId = String(current.id);

    if (!isCurrent || points > 0) {
      tx.set('league_groups', groupId, { ...current, members, member_count: Object.keys(members).length });
      tx.set('user_gamification', userId, {
        ...(stored ? {} : profile),
        league_rank: rank,
        league_group_id: groupId,
        weekly_xp: weeklyXp,
        weekly_xp_week: week,
      });
    }
    return { rank, week, groupId, groupNumber: Number(current.group_number), members };
  });
}

export function leagueStateRow(state: LeagueState, userId: string) {
  const mine = state.members[userId] ?? 0;
  return {
    leagueRank: state.rank,
    leagueGroupId: state.groupId,
    groupNumber: state.groupNumber,
    memberCount: Object.keys(state.members).length,
    groupSize: GROUP_SIZE,
    weeklyXp: mine,
    weeklyXpWeek: state.week,
    myPosition: Object.values(state.members).filter((xp) => xp > mine).length + 1,
  };
}

export async function leaderboard(store: ServerStore, state: LeagueState) {
  const table = standings(state.members);
  const ids = table.map(([id]) => id);
  const [users, profiles] = await Promise.all([store.getMany('users', ids), store.getMany('user_gamification', ids)]);
  return table.map(([userId, weeklyXp], i) => ({
    userId,
    weeklyXp,
    displayName: users[i]?.display_name ?? null,
    username: users[i]?.username ?? null,
    profileImage: users[i]?.profile_image ?? null,
    shopInventory: Array.isArray(profiles[i]?.shop_inventory) ? profiles[i]?.shop_inventory : [],
  }));
}
