import type { Row } from './types';

/** Tablas que se guardan tal cual, una fila por documento. El contenido va aparte (`content.ts`). */
interface TableDef {
  /** Columna cuyo valor es el ID del documento. */
  key: string;
  /** Valores que en Postgres ponía el DEFAULT de la columna. */
  defaults?: (row: Row) => Row;
}

const REPORT_DEFAULTS = () => ({ status: 'pending', created_at: new Date().toISOString() });

export const STARTING_COINS = 100;

export const gamificationDefaults = (userId: string): Row => ({
  user_id: userId,
  xp: 0,
  total_coins: STARTING_COINS,
  spent_coins: 0,
  achievements: [],
  xp_history: [],
  coins_history: [],
  streak_dates: [],
  longest_streak: 0,
  shop_inventory: [],
  equipped_logo_id: null,
  double_xp_expires_at: null,
  personal_logos: [],
  streak_shield_count: 0,
  league_rank: 'novato',
  league_group_id: null,
  weekly_xp: 0,
  weekly_xp_week: null,
  referral_qualified_count: 0,
  support_approved_count: 0,
  profile_report_approved_count: 0,
});

export const TABLES: Record<string, TableDef> = {
  users: { key: 'id' },
  user_gamification: { key: 'user_id' },
  user_progress: { key: 'user_id' },
  exam_results: { key: 'id' },
  support_requests: { key: 'id', defaults: () => ({ id: crypto.randomUUID(), ...REPORT_DEFAULTS() }) },
  profile_reports: {
    key: 'id',
    // Un reporte por persona, perfil y mes: el segundo choca con el ID y se informa como duplicado.
    defaults: (row) => {
      const defaults = REPORT_DEFAULTS();
      return { id: `${row.reporter_id}_${row.reported_user_id}_${defaults.created_at.slice(0, 7)}`, ...defaults };
    },
  },
  referrals: { key: 'invitee_id', defaults: (row) => ({ id: row.invitee_id, created_at: new Date().toISOString() }) },
  league_groups: { key: 'id' },
  league_rank_config: { key: 'id' },
};

/** Solo el servidor las escribe. En el navegador se quitan antes de guardar sobre una fila que ya existe. */
export const SERVER_COLUMNS: Record<string, string[]> = {
  users: ['role', 'referral_code', 'referred_by'],
  user_gamification: [
    'xp',
    'total_coins',
    'spent_coins',
    'xp_history',
    'coins_history',
    'league_rank',
    'league_group_id',
    'weekly_xp',
    'weekly_xp_week',
    'referral_qualified_count',
    'support_approved_count',
    'profile_report_approved_count',
  ],
};

/** Un ID de Firestore no admite `/`. */
export const docId = (value: unknown): string => String(value).replaceAll('/', '%2F');

const JSON_KEY = '__json';

function hasNestedArray(value: unknown, insideArray = false): boolean {
  if (Array.isArray(value)) return insideArray || value.some((item) => hasNestedArray(item, true));
  if (value && typeof value === 'object') return Object.values(value).some((item) => hasNestedArray(item));
  return false;
}

/** Quita `undefined` y guarda como `{__json: texto}` las columnas con listas dentro de listas. */
export function encodeRow(row: Row): Row {
  const clean = JSON.parse(JSON.stringify(row)) as Row;
  return Object.fromEntries(
    Object.entries(clean).map(([key, value]) => [
      key,
      hasNestedArray(value) ? { [JSON_KEY]: JSON.stringify(value) } : value,
    ])
  );
}

export function decodeRow(collection: string, id: string, data: Row): Row {
  const row: Row = Object.fromEntries(
    Object.entries(data).map(([key, value]) => {
      const text = value && typeof value === 'object' ? (value as Row)[JSON_KEY] : undefined;
      return [key, typeof text === 'string' ? (JSON.parse(text) as unknown) : value];
    })
  );
  const key = TABLES[collection]?.key;
  if (key) row[key] ??= id;
  return row;
}
