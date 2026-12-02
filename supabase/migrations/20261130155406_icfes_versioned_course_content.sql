-- Independent content namespace. Accounts, legacy lessons and existing attempts keep their IDs.
begin;

create schema icfes_content;
revoke all on schema icfes_content from public, anon, authenticated;

create table icfes_content.editions (
  id text primary key check (id ~ '^[a-z0-9][a-z0-9-]{1,80}$'),
  digest text not null check (digest ~ '^[0-9a-f]{64}$'),
  manifest jsonb not null,
  staged_at timestamptz not null default now(),
  approved_at timestamptz
);

create table icfes_content.nodes (
  edition_id text not null references icfes_content.editions (id),
  id text not null,
  parent_id text,
  kind text not null check (kind in ('area', 'phase', 'block', 'lesson')),
  position integer not null check (position >= 1),
  title text not null check (length(title) between 1 and 180),
  summary text not null,
  body jsonb not null default '{}',
  primary key (edition_id, id),
  unique nulls not distinct (edition_id, parent_id, position),
  check ((kind = 'area') = (parent_id is null)),
  foreign key (edition_id, parent_id) references icfes_content.nodes (edition_id, id)
);

create table icfes_content.questions (
  edition_id text not null,
  id text not null,
  lesson_id text not null,
  family text not null,
  difficulty text not null check (difficulty in ('base', 'aplicacion', 'transferencia')),
  prompt text not null check (length(prompt) > 0),
  options jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) between 2 and 7),
  primary key (edition_id, id),
  foreign key (edition_id, lesson_id) references icfes_content.nodes (edition_id, id)
);
create index on icfes_content.questions (edition_id, lesson_id);

create table icfes_content.answer_keys (
  edition_id text not null,
  question_id text not null,
  answer_index integer not null check (answer_index between 0 and 6),
  explanation text not null check (length(explanation) > 0),
  primary key (edition_id, question_id),
  foreign key (edition_id, question_id) references icfes_content.questions (edition_id, id)
);

create table icfes_content.exams (
  edition_id text not null references icfes_content.editions (id),
  id text not null,
  owner_id text,
  scope text not null check (scope in ('lesson', 'block', 'cumulative', 'phase', 'area', 'global')),
  title text not null,
  passing_percent integer not null check (passing_percent between 0 and 100),
  primary key (edition_id, id),
  unique nulls not distinct (edition_id, owner_id, scope),
  check ((scope = 'global') = (owner_id is null)),
  foreign key (edition_id, owner_id) references icfes_content.nodes (edition_id, id)
);

create table icfes_content.exam_lessons (
  edition_id text not null,
  exam_id text not null,
  lesson_id text not null,
  position integer not null check (position >= 1),
  primary key (edition_id, exam_id, position),
  unique (edition_id, exam_id, lesson_id),
  foreign key (edition_id, exam_id) references icfes_content.exams (edition_id, id),
  foreign key (edition_id, lesson_id) references icfes_content.nodes (edition_id, id)
);
create index on icfes_content.exam_lessons (edition_id, lesson_id);

create table icfes_content.exam_questions (
  edition_id text not null,
  exam_id text not null,
  question_id text not null,
  position integer not null check (position >= 1),
  primary key (edition_id, exam_id, position),
  unique (edition_id, exam_id, question_id),
  foreign key (edition_id, exam_id) references icfes_content.exams (edition_id, id),
  foreign key (edition_id, question_id) references icfes_content.questions (edition_id, id)
);
create index on icfes_content.exam_questions (edition_id, question_id);

create table icfes_content.publication (
  singleton boolean primary key default true check (singleton),
  edition_id text references icfes_content.editions (id)
);
insert into icfes_content.publication (edition_id) values (null);
create index on icfes_content.publication (edition_id);

alter table icfes_content.editions enable row level security;
alter table icfes_content.nodes enable row level security;
alter table icfes_content.questions enable row level security;
alter table icfes_content.answer_keys enable row level security;
alter table icfes_content.exams enable row level security;
alter table icfes_content.exam_lessons enable row level security;
alter table icfes_content.exam_questions enable row level security;
alter table icfes_content.publication enable row level security;
revoke all on all tables in schema icfes_content from public, anon, authenticated;

create function icfes_content.activate(target text, expected_previous text)
returns void
language plpgsql
set search_path = ''
as $$
declare
  current_id text;
begin
  select edition_id into current_id
  from icfes_content.publication where singleton for update;
  if current_id is distinct from expected_previous then
    raise exception 'La edición activa cambió. Revisa el puntero antes de continuar.';
  end if;
  if target is not null and not exists (
    select 1 from icfes_content.editions where id = target and approved_at is not null
  ) then
    raise exception 'Solo se puede activar una edición aprobada.';
  end if;
  update icfes_content.publication set edition_id = target where singleton;
end
$$;
revoke all on function icfes_content.activate(text, text) from public, anon, authenticated;

-- The application server validates the student's session and owns submission limits.
-- This function always grades against the edition originally returned with the exam.
create function icfes_content.grade_exam(edition_key text, exam_key text, answers jsonb)
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
declare
  test icfes_content.exams%rowtype;
  total integer;
  matched integer;
  correct integer;
  percentage integer;
  feedback jsonb;
begin
  select exam.* into test
  from icfes_content.exams exam
  join icfes_content.editions edition on edition.id = exam.edition_id
  where exam.id = exam_key and edition.id = edition_key and edition.approved_at is not null;
  if not found then
    raise exception 'Examen o edición desconocida.';
  end if;

  if jsonb_typeof(answers) is distinct from 'object' or exists (
    select 1 from jsonb_each(answers) option
    where jsonb_typeof(option.value) <> 'number' or option.value::text !~ '^[0-6]$'
  ) then
    raise exception 'Selecciona una opción válida por pregunta.';
  end if;

  select count(*), count(*) filter (where selected.option_index is not null),
    count(*) filter (where selected.option_index = key.answer_index),
    jsonb_agg(jsonb_build_object('id', question.id, 'correct', selected.option_index = key.answer_index,
      'explanation', key.explanation) order by entry.position)
  into total, matched, correct, feedback
  from icfes_content.exam_questions entry
  join icfes_content.questions question
    on question.edition_id = entry.edition_id and question.id = entry.question_id
  join icfes_content.answer_keys key
    on key.edition_id = question.edition_id and key.question_id = question.id
  left join lateral (
    select (answers ->> question.id)::int as option_index
    where (answers ->> question.id)::int < jsonb_array_length(question.options)
  ) selected on true
  where entry.edition_id = edition_key and entry.exam_id = exam_key;

  if total = 0 or matched <> total or (select count(*) from jsonb_object_keys(answers)) <> total then
    raise exception 'Las respuestas no coinciden con las preguntas del examen.';
  end if;

  percentage := floor(100.0 * correct / total)::int;
  return jsonb_build_object('edition', edition_key, 'examId', exam_key, 'correct', correct,
    'total', total, 'percent', percentage, 'passed', percentage >= test.passing_percent, 'feedback', feedback);
end
$$;
revoke all on function icfes_content.grade_exam(text, text, jsonb) from public, anon, authenticated;
grant usage on schema icfes_content to service_role;
grant execute on function icfes_content.grade_exam(text, text, jsonb) to service_role;

-- Public wrappers project only content from the approved pointer. Keys are never part of the payload.
create function icfes_content.read_catalog()
returns jsonb
language sql stable security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'edition', edition.edition_id,
    'nodes', coalesce((
      select jsonb_agg(
        jsonb_build_object('id', node.id, 'parentId', node.parent_id, 'kind', node.kind,
          'position', node.position, 'title', node.title, 'summary', node.summary)
        order by node.parent_id nulls first, node.position
      )
      from icfes_content.nodes node where node.edition_id = edition.edition_id
    ), '[]'::jsonb),
    'exams', coalesce((
      select jsonb_agg(
        jsonb_build_object('id', exam.id, 'ownerId', exam.owner_id, 'scope', exam.scope,
          'title', exam.title, 'passingPercent', exam.passing_percent)
        order by exam.id
      )
      from icfes_content.exams exam where exam.edition_id = edition.edition_id
    ), '[]'::jsonb)
  )
  from icfes_content.publication edition where edition.singleton
$$;

create function icfes_content.read_lesson(lesson_key text)
returns jsonb
language sql stable security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'edition', lesson.edition_id, 'id', lesson.id, 'title', lesson.title,
    'summary', lesson.summary, 'body', lesson.body
  )
  from icfes_content.publication edition
  join icfes_content.nodes lesson using (edition_id)
  where edition.singleton and lesson.kind = 'lesson' and lesson.id = lesson_key
$$;

create function icfes_content.read_exam(exam_key text)
returns jsonb
language sql stable security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'edition', exam.edition_id, 'id', exam.id, 'title', exam.title, 'scope', exam.scope,
    'passingPercent', exam.passing_percent,
    'questions', coalesce((
      select jsonb_agg(
        jsonb_build_object('id', question.id, 'prompt', question.prompt, 'options', question.options)
        order by entry.position
      )
      from icfes_content.exam_questions entry
      join icfes_content.questions question
        on question.edition_id = entry.edition_id and question.id = entry.question_id
      where entry.edition_id = exam.edition_id and entry.exam_id = exam.id
    ), '[]'::jsonb)
  )
  from icfes_content.publication edition
  join icfes_content.exams exam using (edition_id)
  where edition.singleton and exam.id = exam_key
$$;

-- The private schema stays outside the Supabase Data API exposed schemas.
revoke all on function icfes_content.read_catalog() from public;
revoke all on function icfes_content.read_lesson(text) from public;
revoke all on function icfes_content.read_exam(text) from public, anon;
grant usage on schema icfes_content to anon, authenticated;
grant execute on function icfes_content.read_catalog(), icfes_content.read_lesson(text) to anon, authenticated;
grant execute on function icfes_content.read_exam(text) to authenticated;

create function public.icfes_course_catalog()
returns jsonb language sql stable set search_path = ''
as $$ select icfes_content.read_catalog() $$;

create function public.icfes_course_lesson(lesson_key text)
returns jsonb language sql stable set search_path = ''
as $$ select icfes_content.read_lesson(lesson_key) $$;

create function public.icfes_course_exam(exam_key text)
returns jsonb language sql stable set search_path = ''
as $$ select icfes_content.read_exam(exam_key) $$;

create function public.icfes_course_grade(edition_key text, exam_key text, answers jsonb)
returns jsonb language sql stable set search_path = ''
as $$ select icfes_content.grade_exam(edition_key, exam_key, answers) $$;

revoke all on function public.icfes_course_catalog() from public;
revoke all on function public.icfes_course_lesson(text) from public;
revoke all on function public.icfes_course_exam(text) from public, anon;
revoke all on function public.icfes_course_grade(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.icfes_course_catalog() to anon, authenticated;
grant execute on function public.icfes_course_lesson(text) to anon, authenticated;
grant execute on function public.icfes_course_exam(text) to authenticated;
grant execute on function public.icfes_course_grade(text, text, jsonb) to service_role;

commit;
