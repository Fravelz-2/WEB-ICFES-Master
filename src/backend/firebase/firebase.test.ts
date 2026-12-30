import { beforeEach, describe, expect, it } from 'vitest';
import { packOfQuestion } from './content';
import { createExecutor } from './executor';
import { LEAGUES, nextLeague, syncLeague, weekId } from './leagues';
import { createMemoryStore } from './memoryStore';
import { createFrom } from './query';
import { awardCoins, awardXp, spendCoins } from './rewards';
import { runRpc } from './rpc';
import { isSameOrigin, openSession } from './session';
import { gamificationDefaults, STARTING_COINS } from './tables';
import type { Role, Row } from './types';
import { RANKS } from '@/shared/constants/ranks';
import { STARTING_COINS_BALANCE } from '@/shared/constants/gamification';
import { getIsoWeekId } from '@/services/league/leagueWeekUtils';

const LESSON = 'matematicas-f1-enteros';
const DRAFT = 'matematicas-f1-borrador';
const ANA = 'anaUid0001';
const BETO = 'betoUid002';

const question = (id: string) => ({ id, question: `¿${id}?`, options: ['uno', 'dos'], difficulty: 'media' });

function lesson(id: string, order: number, published = true): Record<string, Row> {
  const light = { id, area: 'matematicas', phase: 1, order_index: order, published };
  const extra = { title: `T ${id}`, summary: 'S', block: 'numeros' };
  return {
    [`learning_content/${id}`]: {
      ...light,
      ...extra,
      content_json: JSON.stringify({ ...extra, body: 'Cuerpo', questions: [question('q1'), question('q2')] }),
    },
    [`learning_keys/${id}`]: {
      id,
      keys_json: JSON.stringify({
        q1: { correct_answer: 1, explanation: 'secreto uno' },
        q2: { correct_answer: 0, explanation: 'secreto dos' },
      }),
    },
    [`catalog:${id}`]: { ...light, ...extra, question_count: 2 },
  };
}

function seed(): Record<string, Row> {
  const { [`catalog:${LESSON}`]: first, ...a } = lesson(LESSON, 2);
  const { [`catalog:${DRAFT}`]: second, ...b } = lesson(DRAFT, 1, false);
  const pack = (level: string, difficulty: string) => ({
    [`exam_packs/matematicas__${level}`]: {
      questions_json: JSON.stringify(
        ['01', '02'].map((n, i) => ({
          id: `sim-matematicas-${level}-${n}`,
          area: 'matematicas',
          text: `Pregunta ${n}`,
          options: [{ id: 'a', letter: 'A', text: 'x' }],
          difficulty,
          published: true,
          order_index: i + 1,
          // Un paquete mal generado no debe llegar así al cliente.
          correct_answer: 'filtrada',
          explanation: 'filtrada',
        }))
      ),
    },
    [`exam_keys/matematicas__${level}`]: {
      keys_json: JSON.stringify({
        [`sim-matematicas-${level}-01`]: { correct_answer: 'a', explanation: 'porque sí' },
        [`sim-matematicas-${level}-02`]: { correct_answer: 'c', explanation: 'porque no' },
      }),
    },
  });
  return {
    ...a,
    ...b,
    'learning_catalog/matematicas': { area: 'matematicas', count: 2, rows_json: JSON.stringify([first, second]) },
    ...pack('basico', 'básico'),
    ...pack('avanzado', 'avanzado'),
    'exam_coverage/matematicas': { area: 'matematicas', count: 4, by_difficulty: { basico: 2, avanzado: 2 } },
  };
}

let memory: ReturnType<typeof createMemoryStore>;
const as = (role: Role) => createFrom(createExecutor(memory.store, role));

beforeEach(() => {
  memory = createMemoryStore(seed());
});

describe('contenido', () => {
  it('lista el catálogo ligero publicado sin abrir lecciones', async () => {
    const { data, count, error } = await as('user')('learning_content')
      .select('id, area, title:content->>title, block:content->>block', { count: 'exact' })
      .eq('published', true)
      .order('order_index')
      .range(0, 499);
    expect(error).toBeNull();
    expect(count).toBe(1);
    expect(data).toEqual([{ id: LESSON, area: 'matematicas', title: `T ${LESSON}`, block: 'numeros' }]);
    expect(memory.reads.filter((path) => !path.startsWith('learning_catalog/'))).toEqual([]);
  });

  it('solo entrega claves de lección a quien califica', async () => {
    const read = async (role: Role) =>
      (await as(role)('learning_content').select('id, content').eq('id', LESSON).maybeSingle()).data as Row;
    for (const role of ['user', 'public'] as const) {
      expect(JSON.stringify(await read(role))).not.toMatch(/correct_answer|secreto/);
    }
    for (const role of ['grader', 'service'] as const) {
      const { questions } = (await read(role)).content as { questions: Row[] };
      expect(questions[0]).toMatchObject({ id: 'q1', correct_answer: 1, explanation: 'secreto uno' });
    }
  });

  it('un borrador solo lo ve el rol de servicio', async () => {
    const read = (role: Role) => as(role)('learning_content').select('id, content').eq('id', DRAFT).maybeSingle();
    expect((await read('user')).data).toBeNull();
    expect((await read('grader')).data).toBeNull();
    expect((await read('service')).data).not.toBeNull();
  });

  it('la vista pública de preguntas nunca trae respuesta ni explicación', async () => {
    const { data, count } = await as('user')('exam_questions_public')
      .select('*', { count: 'exact' })
      .eq('area', 'matematicas');
    expect(count).toBe(4);
    expect(JSON.stringify(data)).not.toMatch(/correct_answer|filtrada|porque/);
    for (const role of ['user', 'public', 'grader'] as const) {
      expect((await as(role)('exam_questions').select('*').eq('area', 'matematicas')).data ?? []).toEqual([]);
    }
  });

  it('califica por ID leyendo solo los paquetes implicados', async () => {
    const { data } = await as('service')('exam_questions')
      .select('id, correct_answer, explanation')
      .in('id', ['sim-matematicas-basico-02', 'uuid-antiguo'])
      .eq('published', true);
    expect(data).toEqual([{ id: 'sim-matematicas-basico-02', correct_answer: 'c', explanation: 'porque no' }]);
    expect(memory.reads).toEqual(['exam_packs/matematicas__basico', 'exam_keys/matematicas__basico']);
  });

  it('falla en vez de calificar sin claves', async () => {
    memory.docs.delete('exam_keys/matematicas__basico');
    const { data, error } = await as('service')('exam_questions').select('*').eq('id', 'sim-matematicas-basico-01');
    expect(data).toBeNull();
    expect(error?.message).toContain('Faltan claves');
  });

  it('cuenta preguntas con la cobertura', async () => {
    const count = (difficulty?: string) => {
      const query = as('user')('exam_questions_public')
        .select('id', { count: 'exact', head: true })
        .eq('area', 'matematicas')
        .eq('published', true);
      return difficulty ? query.eq('difficulty', difficulty) : query;
    };
    expect((await count()).count).toBe(4);
    expect((await count('básico')).count).toBe(2);
    expect(memory.reads.every((path) => path.startsWith('exam_coverage/'))).toBe(true);
  });

  it('deduce el paquete del ID', () => {
    expect(packOfQuestion('sim-sociales-ciudadanas-avanzado-07')).toBe('sociales__avanzado');
    expect(packOfQuestion('sim-otra-basico-01')).toBeNull();
  });
});

describe('edición de lecciones', () => {
  const catalog = (area: string) =>
    JSON.parse(String(memory.docs.get(`learning_catalog/${area}`)?.rows_json ?? '[]')) as Row[];

  it('separa las claves al crear y rechaza un ID repetido', async () => {
    const row = {
      id: 'ingles-f1-verbs',
      area: 'ingles',
      phase: 1,
      order_index: 3,
      published: true,
      content: {
        title: 'Verbs',
        block: 'grammar',
        questions: [{ ...question('q1'), correct_answer: 1, explanation: 'oculta' }],
        quiz: { question: '?', options: ['a'], correctAnswer: 'a', explanation: 'oculta' },
      },
    };
    const { data } = await as('service')('learning_content').insert(row).select('*').single();
    expect(((data as Row).content as { questions: Row[] }).questions[0].correct_answer).toBe(1);
    expect(memory.docs.get('learning_content/ingles-f1-verbs')?.content_json).not.toMatch(/correct|oculta/);
    expect(memory.docs.get('learning_keys/ingles-f1-verbs')?.keys_json).toMatch(/oculta/);
    expect(catalog('ingles')).toMatchObject([{ id: 'ingles-f1-verbs', title: 'Verbs', question_count: 1 }]);
    expect((await as('service')('learning_content').insert(row)).error?.message).toContain('duplicate');
  });

  it('al editar sin tocar las respuestas conserva las claves y mueve el catálogo de área', async () => {
    const content = { title: 'Nuevo', questions: [question('q1'), { ...question('q2'), correct_answer: 1 }] };
    await as('service')('learning_content').update({ area: 'sociales', content }).eq('id', LESSON);
    expect(JSON.parse(String(memory.docs.get(`learning_keys/${LESSON}`)?.keys_json))).toEqual({
      q1: { correct_answer: 1, explanation: 'secreto uno' },
      q2: { correct_answer: 1, explanation: 'secreto dos' },
    });
    expect(catalog('matematicas').map((row) => row.id)).toEqual([DRAFT]);
    expect(catalog('sociales')).toMatchObject([{ id: LESSON, title: 'Nuevo' }]);
  });

  it('borra contenido, claves y catálogo juntos, y solo con rol de servicio', async () => {
    expect((await as('user')('learning_content').delete().eq('id', LESSON)).error?.code).toBe('42501');
    await as('service')('learning_content').delete().eq('id', LESSON);
    expect(memory.docs.has(`learning_content/${LESSON}`)).toBe(false);
    expect(memory.docs.has(`learning_keys/${LESSON}`)).toBe(false);
    expect(catalog('matematicas').map((row) => row.id)).toEqual([DRAFT]);
  });
});

describe('tablas de usuario', () => {
  const attempt = { id: 'migrated_a_2026/01', user_id: ANA, exam_type: 'ingles', completed_at: '2026-01-02', score: 5 };

  it('un intento repetido devuelve un error duplicate', async () => {
    const insert = () => as('user')('exam_results').insert(attempt).select().single();
    expect((await insert()).data).toMatchObject({ id: attempt.id, score: 5 });
    expect((await insert()).error).toMatchObject({ code: '23505', message: expect.stringContaining('duplicate') });
  });

  it('filtra, ordena, pagina y cuenta el total', async () => {
    for (const [id, completed_at] of [
      ['a', '2026-01-01'],
      ['b', '2026-01-03'],
      ['c', '2026-01-02'],
    ]) {
      await as('user')('exam_results').insert({ ...attempt, id, completed_at, questions: { examMode: 'phase-skip' } });
    }
    const { data, count } = await as('user')('exam_results')
      .select('id, exam_mode:questions->>examMode', { count: 'exact' })
      .eq('user_id', ANA)
      .order('completed_at', { ascending: false })
      .range(0, 1);
    expect(count).toBe(3);
    expect(data).toEqual([
      { id: 'b', exam_mode: 'phase-skip' },
      { id: 'c', exam_mode: 'phase-skip' },
    ]);
  });

  it('reemplaza la columna entera, quita undefined y admite listas anidadas', async () => {
    const save = (area_stats: unknown, extra?: undefined) =>
      as('user')('user_progress').upsert({ user_id: ANA, area_stats, last_activity_date: extra });
    await save({ a: 1, b: 2 });
    await save({ rows: [[1, 2], [3]] });
    expect(memory.docs.get(`user_progress/${ANA}`)?.area_stats).toEqual({ __json: '{"rows":[[1,2],[3]]}' });
    const { data } = await as('user')('user_progress').select('*').eq('user_id', ANA).maybeSingle();
    expect(data).toEqual({ user_id: ANA, area_stats: { rows: [[1, 2], [3]] } });
  });

  it('un perfil inicial tardío no borra lo que ya dio el servidor', async () => {
    await awardXp(memory.store, ANA, 50, 'demo_migration');
    const { data } = await as('user')('user_gamification')
      .upsert({ ...gamificationDefaults(ANA), longest_streak: 4 })
      .select()
      .single();
    expect(data).toMatchObject({ xp: 50, longest_streak: 4 });
    expect(memory.docs.get(`user_gamification/${ANA}`)).toMatchObject({ xp: 50, longest_streak: 4 });
  });

  it('actualizar o pedir una fila que no existe imita a PostgREST', async () => {
    const update = await as('user')('users').update({ bio: 'x' }).eq('id', ANA).select().single();
    expect(update.error?.code).toBe('PGRST116');
    expect(await as('user')('users').select('*').eq('id', ANA).maybeSingle()).toMatchObject({
      data: null,
      error: null,
    });
    expect(memory.docs.has(`users/${ANA}`)).toBe(false);
  });

  it('un reporte repetido se informa como duplicado y nace pendiente', async () => {
    const report = () =>
      as('user')('profile_reports').insert({ reporter_id: ANA, reported_user_id: BETO, details: 'x' });
    expect((await report()).error).toBeNull();
    expect((await report()).error?.code).toBe('23505');
    expect([...memory.docs.entries()].find(([path]) => path.startsWith('profile_reports/'))?.[1].status).toBe(
      'pending'
    );
  });

  it('el servidor anónimo no lee tablas de usuario y el de servicio sí las pagina', async () => {
    await as('service')('users').insert([{ id: ANA }, { id: BETO }]);
    expect((await as('grader')('users').select('*')).error?.code).toBe('42501');
    const { data, count } = await as('service')('users').select('*', { count: 'exact' }).range(1, 25);
    expect(data).toEqual([{ id: BETO }]);
    expect(count).toBe(2);
  });

  it('una consulta esperada dos veces se ejecuta una', async () => {
    const query = as('service')('users').insert({ id: ANA });
    await query;
    expect((await query).error).toBeNull();
  });

  it('respeta la señal de cancelación', async () => {
    const { error } = await as('service')('users').select('*').abortSignal(AbortSignal.abort());
    expect(error?.message).toContain('AbortError');
  });
});

describe('recompensas', () => {
  it('paga cada motivo una vez aunque llegue en paralelo', async () => {
    const results = await Promise.all([1, 2, 3].map(() => awardXp(memory.store, ANA, 80, 'lesson_quiz_x')));
    expect(results.filter((result) => result.awarded)).toHaveLength(1);
    await Promise.all([1, 2].map(() => awardCoins(memory.store, ANA, 40, 'lesson_quiz_x')));
    expect(memory.docs.get(`user_gamification/${ANA}`)).toMatchObject({ xp: 80, total_coins: STARTING_COINS + 40 });
  });

  it('aplica el doble XP vigente', async () => {
    const future = new Date(Date.now() + 60_000).toISOString();
    memory.docs.set(`user_gamification/${ANA}`, { ...gamificationDefaults(ANA), double_xp_expires_at: future });
    expect(await awardXp(memory.store, ANA, 10, 'a', { useDoubleXp: true })).toMatchObject({ xp: 20, points: 20 });
    expect(await awardXp(memory.store, ANA, 10, 'b')).toMatchObject({ xp: 30, points: 10 });
  });

  it('no deja gastar más de lo que hay', async () => {
    const spend = () => spendCoins(memory.store, ANA, 60, 'double_xp');
    const results = await Promise.allSettled([spend(), spend()]);
    expect(results.map((result) => result.status).sort()).toEqual(['fulfilled', 'rejected']);
    expect(memory.docs.get(`user_gamification/${ANA}`)?.spent_coins).toBe(60);
  });

  it('usa los mismos valores que la app', () => {
    expect(STARTING_COINS).toBe(STARTING_COINS_BALANCE);
    const ranks = Object.values(RANKS).sort((a, b) => a.order - b.order);
    expect(LEAGUES).toEqual(ranks.map((r) => ({ id: r.id, promote: r.promoteCount, demote: r.demoteCount })));
    for (const day of ['2026-01-01', '2026-12-28', '2027-01-03', '2028-02-29']) {
      const date = new Date(`${day}T03:00:00Z`);
      expect(weekId(date)).toBe(getIsoWeekId(date));
    }
  });
});

describe('RPC', () => {
  const call = (name: string, args: Row = {}, uid: string | null = ANA) => runRpc(memory.store, name, args, uid);

  it('exige sesión, ignora p_user_id ajeno y no expone nada más', async () => {
    expect((await call('get_my_league_state', {}, null)).status).toBe(401);
    expect((await call('constructor')).status).toBe(404);
    await call('add_weekly_xp', { p_user_id: BETO, p_points: 30 });
    expect(memory.docs.get(`user_gamification/${ANA}`)?.weekly_xp).toBe(30);
    expect(memory.docs.has(`user_gamification/${BETO}`)).toBe(false);
    expect((await call('add_weekly_xp', { p_points: 1e9 })).error).not.toBeNull();
  });

  it('agrupa de 30 en 30 y clasifica por XP semanal', async () => {
    for (let i = 0; i < 31; i += 1) await call('add_weekly_xp', { p_points: i + 1 }, `jugador${i}`);
    expect((await call('get_my_league_state', {}, 'jugador0')).data).toMatchObject({ memberCount: 30, myPosition: 30 });
    expect((await call('get_my_league_state', {}, 'jugador30')).data).toMatchObject({ groupNumber: 2, myPosition: 1 });
    const board = (await call('get_my_leaderboard', {}, 'jugador0')).data as Row[];
    expect(board).toHaveLength(30);
    expect(board[0]).toMatchObject({ userId: 'jugador29', weeklyXp: 30 });
  });

  it('cambia de semana de forma perezosa sin alterar el resultado de los demás', async () => {
    const lastWeek = new Date('2026-06-10T12:00:00Z');
    const thisWeek = new Date('2026-06-17T12:00:00Z');
    await syncLeague(memory.store, ANA, 50, lastWeek);
    await syncLeague(memory.store, BETO, 10, lastWeek);
    expect(await syncLeague(memory.store, ANA, 5, thisWeek)).toMatchObject({
      rank: 'explorador',
      members: { [ANA]: 5 },
    });
    expect(await syncLeague(memory.store, BETO, 0, thisWeek)).toMatchObject({ rank: 'novato', members: { [BETO]: 0 } });
  });

  it('desciende solo en grupos grandes', () => {
    const members = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`u${i}`, 100 - i]));
    expect(nextLeague('explorador', members, 'u11')).toBe('novato');
    expect(nextLeague('explorador', { a: 9, b: 8, c: 0 }, 'c')).toBe('explorador');
  });

  it('genera un código único y aplica el referido una sola vez', async () => {
    expect((await call('ensure_referral_code')).data).toBeNull();
    for (const id of [ANA, BETO, 'caroUid03']) memory.docs.set(`users/${id}`, { id });
    const code = (await call('ensure_referral_code')).data as string;
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{8}$/);
    expect((await call('ensure_referral_code')).data).toBe(code);

    const apply = (uid: string, value: string) => call('apply_referral_code', { p_referral_code: value }, uid);
    expect((await apply(ANA, code)).data).toBe(false);
    expect((await apply(BETO, 'NOEXISTE')).data).toBe(false);
    expect((await apply(BETO, code.toLowerCase())).data).toBe(true);
    expect(memory.docs.get(`users/${BETO}`)?.referred_by).toBe(ANA);
    expect(memory.docs.get(`referrals/${BETO}`)).toMatchObject({ referrer_id: ANA, status: 'pending' });

    const other = (await call('ensure_referral_code', {}, 'caroUid03')).data as string;
    await apply(BETO, other);
    expect(memory.docs.get(`users/${BETO}`)?.referred_by).toBe(ANA);
  });

  it('el perfil público no incluye datos privados', async () => {
    memory.docs.set(`users/${ANA}`, { id: ANA, email: 'ana@x.co', display_name: 'Ana', referred_by: BETO });
    const { data } = await call('get_public_profile', { p_user_id: ANA }, null);
    expect(data).toMatchObject({ profile: { id: ANA, displayName: 'Ana' }, gamification: { xp: 0 } });
    expect(JSON.stringify(data)).not.toMatch(/ana@x\.co|betoUid/);
  });
});

describe('sesión', () => {
  const request = (origin?: string) =>
    new Request('https://app.test/api/auth/session/', {
      method: 'POST',
      headers: { host: 'app.test', ...(origin ? { origin } : {}) },
      body: JSON.stringify({ idToken: 'x.y.z' }),
    });

  it('rechaza otro origen, la falta de origen y un token inválido', async () => {
    const withHost = (origin?: string) => ({ headers: new Headers({ host: 'app.test', ...(origin && { origin }) }) });
    expect(isSameOrigin(withHost('https://app.test') as Request)).toBe(true);
    expect(isSameOrigin(withHost('https://malo.test') as Request)).toBe(false);
    expect(isSameOrigin(withHost() as Request)).toBe(false);
    expect((await openSession(request('https://malo.test'))).status).toBe(403);
  });
});
