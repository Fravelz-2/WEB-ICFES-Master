"""Compile and verify a versioned release of the ICFES Master course catalog."""

import argparse
from collections import Counter, defaultdict
from hashlib import sha256
from itertools import zip_longest
import json
from pathlib import Path
import re
import shutil
import sys
import unicodedata

from preview import PHASES
from authoring import GRADES, PHASE_GRADES

AREAS = {
    'matematicas': 'Matemáticas',
    'lectura-critica': 'Lectura Crítica',
    'ciencias-naturales': 'Ciencias Naturales',
    'sociales-ciudadanas': 'Sociales y Ciudadanas',
    'ingles': 'Inglés',
}
DIFFICULTIES = {'base', 'aplicacion', 'transferencia'}
SCOPES = {'lesson', 'block', 'cumulative', 'phase', 'area', 'global'}
SLUG = re.compile(r'^[a-z0-9]+(?:-[a-z0-9]+)*$')
EDITION = re.compile(r'^[a-z0-9][a-z0-9-]{1,80}$')
TABLES = {
    'nodes': 'id text, parent_id text, kind text, position int, title text, summary text, body jsonb',
    'questions': 'id text, lesson_id text, family text, difficulty text, prompt text, options jsonb',
    'answer_keys': 'question_id text, answer_index int, explanation text',
    'exams': 'id text, owner_id text, scope text, title text, passing_percent int',
    'exam_lessons': 'exam_id text, lesson_id text, position int',
    'exam_questions': 'exam_id text, question_id text, position int',
}
CURRICULUM = {
    'matematicas': 'Interpretación y representación, formulación y ejecución, argumentación.',
    'lectura-critica': 'Comprender información local, relacionar partes y evaluar el texto.',
    'ciencias-naturales': 'Uso del conocimiento, explicación de fenómenos e indagación.',
    'sociales-ciudadanas': 'Pensamiento social, interpretación de perspectivas y pensamiento sistémico.',
    'ingles': 'Comprensión de avisos, vocabulario, diálogos, lectura y uso de la lengua en contexto.',
}


def insist(condition, message):
    if not condition:
        raise ValueError(message)


def canonical(value):
    return (json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':')) + '\n').encode()


def fingerprint(value):
    folded = unicodedata.normalize('NFKC', value).casefold()
    return ' '.join(folded.split())


def interleave(groups):
    return [item for row in zip_longest(*groups) for item in row if item is not None]


def pick(bank, lesson_ids, slots, limit):
    streams = [[bank[lesson_id][slot] for slot in slots] for lesson_id in lesson_ids]
    return interleave(streams)[:limit]


def coverage_by_grade(nodes, questions):
    lesson_grades = {node['id']: node['body']['grade'] for node in nodes if node['kind'] == 'lesson'}
    lesson_counts = Counter(lesson_grades.values())
    question_counts = Counter(lesson_grades[question['lesson_id']] for question in questions)
    return {str(grade): {'lessons': lesson_counts[grade], 'questions': question_counts[grade]} for grade in GRADES}


def append_grade_lessons(source, editorial):
    """Append one original grade lesson to each existing block, keeping the prior identities."""
    extended = []
    for phase, grades in PHASE_GRADES.items():
        blocks = defaultdict(list)
        for lesson in source:
            if lesson['phase'] == phase:
                blocks[lesson['blockId']].append(lesson)
        insist(len(blocks) == len(grades), f'Se esperan dos bloques en la fase {phase}.')
        for grade, lessons in zip(grades, blocks.values(), strict=True):
            block = lessons[0]
            metadata = {key: block[key] for key in ('phase', 'blockId', 'blockTitle', 'blockSummary')}
            extended.extend(lessons)
            extended.append({**editorial[grade], **metadata, 'grade': grade})
    return extended


def compile_edition(edition_id, lesson_sources):
    insist(EDITION.fullmatch(edition_id), 'ID de edición inválido.')
    data = {table: [] for table in TABLES}
    bank = {}
    origins = {}
    global_lessons = {}
    node_ids = set()

    def node(id_, parent, kind, position, title, summary, body=None):
        insist(id_ not in node_ids and SLUG.fullmatch(id_), f'ID duplicado o inválido: {id_}')
        insist(bool(title.strip()) and len(title) <= 180, f'Título inválido: {id_}')
        node_ids.add(id_)
        data['nodes'].append(dict(id=id_, parent_id=parent, kind=kind, position=position,
                                  title=title, summary=summary, body=body or {}))

    def exam(id_, owner, scope, title, lesson_ids, question_ids):
        insist(scope in SCOPES and bool(lesson_ids) and bool(question_ids), f'Examen vacío: {id_}')
        insist(len(set(lesson_ids)) == len(lesson_ids), f'Lección repetida en {id_}')
        insist(len(set(question_ids)) == len(question_ids), f'Pregunta repetida en {id_}')
        for question_id in question_ids:
            insist(origins[question_id] in lesson_ids, f'Pregunta fuera del alcance de {id_}')
        data['exams'].append(dict(id=id_, owner_id=owner, scope=scope, title=title, passing_percent=70))
        data['exam_lessons'].extend(dict(exam_id=id_, lesson_id=lesson_id, position=position)
                                    for position, lesson_id in enumerate(lesson_ids, 1))
        data['exam_questions'].extend(dict(exam_id=id_, question_id=question_id, position=position)
                                      for position, question_id in enumerate(question_ids, 1))

    for area_order, (area_id, area_title) in enumerate(AREAS.items(), 1):
        source = lesson_sources[area_id]
        node(area_id, None, 'area', area_order, area_title, CURRICULUM[area_id])
        previous_blocks = []
        all_lessons = []
        grade_lessons = {grade: [] for grade in GRADES}
        for phase_order, (phase_id, phase_title, phase_summary) in enumerate(PHASES, 1):
            phase_key = f'{area_id}-{phase_id}'
            grades = PHASE_GRADES[phase_id]
            grade_band = '–'.join(map(str, grades))
            node(phase_key, area_id, 'phase', phase_order, phase_title, phase_summary,
                 {'gradeBand': grade_band, 'grades': list(grades)})
            blocks = defaultdict(list)
            for source_item in source:
                if source_item['phase'] == phase_id:
                    blocks[source_item['blockId']].append(source_item)
            insist(len(blocks) >= 2, f'Fase sin dos bloques: {phase_key}')
            phase_lessons = []
            for block_order, (block_id, lessons) in enumerate(blocks.items(), 1):
                insist(len(lessons) >= 2, f'Bloque sin lecciones suficientes: {phase_key}/{block_id}')
                block_key = f'{phase_key}-{block_id}'
                block_first = lessons[0]
                node(block_key, phase_key, 'block', block_order, block_first['blockTitle'],
                     block_first['blockSummary'], {'reward': {
                         'title': 'Cofre de progreso',
                         'unlockAfter': [f'{block_key}-block', f'{block_key}-cumulative'],
                     }})
                block_lessons = []
                for lesson_order, lesson in enumerate(lessons, 1):
                    lesson_key = f'{block_key}-{lesson["id"]}'
                    grade = lesson.get('grade', grades[min(block_order - 1, len(grades) - 1)])
                    insist(type(grade) is int and grade in grades, f'Grado fuera de la fase: {lesson_key}')
                    explanation = lesson['explanation'].strip()
                    example = lesson['example'].strip()
                    objective = lesson['objective'].strip()
                    insist(all((explanation, example, objective)), f'Lección incompleta: {lesson_key}')
                    source_refs = lesson.get('sourceRefs', ['producto-notas-1-3', f'marco-{area_id}'])
                    insist(isinstance(source_refs, list) and bool(source_refs) and all(
                        isinstance(source, str) and SLUG.fullmatch(source) for source in source_refs
                    ), f'Referencias inválidas: {lesson_key}')
                    body = {
                        'objective': objective,
                        'gradeBand': grade_band,
                        'grade': grade,
                        'minutes': lesson.get('minutes', 7),
                        'sources': source_refs,
                        'blocks': [
                            {'id': 'idea', 'type': 'text', 'text': explanation},
                            {'id': 'ejemplo', 'type': 'callout', 'title': 'Ejemplo resuelto', 'text': example},
                            *lesson.get('visuals', []),
                        ],
                    }
                    node(lesson_key, block_key, 'lesson', lesson_order, lesson['title'], objective, body)
                    block_lessons.append(lesson_key)
                    grade_lessons[grade].append(lesson_key)
                    bank[lesson_key] = []
                    insist(len(lesson['questions']) >= 9, f'La lección necesita un mínimo de 9 preguntas: {lesson_key}')
                    for number, question in enumerate(lesson['questions'], 1):
                        id_ = f'{lesson_key}-q{number:02d}'
                        options = question['options']
                        prompt = question['prompt'].strip()
                        explanation = question['explanation'].strip()
                        answer_index = question['answerIndex']
                        insist(bool(prompt) and bool(explanation), f'Pregunta incompleta: {id_}')
                        insist(isinstance(options, list) and 2 <= len(options) <= 7 and all(
                            isinstance(option, str) and option.strip() for option in options), f'Opciones inválidas: {id_}')
                        insist(len({fingerprint(option) for option in options}) == len(options), f'Opciones duplicadas: {id_}')
                        insist(type(answer_index) is int and 0 <= answer_index < len(options), f'Clave fuera de rango: {id_}')
                        insist(question['difficulty'] in DIFFICULTIES and question['family'], f'Etiquetas inválidas: {id_}')
                        bank[lesson_key].append(id_)
                        origins[id_] = lesson_key
                        data['questions'].append(dict(id=id_, lesson_id=lesson_key, family=question['family'],
                                                      difficulty=question['difficulty'], prompt=prompt, options=options))
                        data['answer_keys'].append(dict(question_id=id_, answer_index=answer_index, explanation=explanation))
                    exam(f'{lesson_key}-lesson', lesson_key, 'lesson', 'Examen de lección',
                         [lesson_key], bank[lesson_key][:3])
                phase_lessons.extend(block_lessons)
                all_lessons.extend(block_lessons)
                previous_blocks.append(block_lessons)
                exam(f'{block_key}-block', block_key, 'block', 'Examen del bloque', block_lessons,
                     pick(bank, block_lessons, [3, 4], 12))
                # One question from every block first, then distribute remaining places across lessons.
                rotated = [group[block_order % len(group):] + group[:block_order % len(group)]
                           for group in previous_blocks]
                cumulative_bank = interleave(rotated)
                exam(f'{block_key}-cumulative', block_key, 'cumulative', 'Examen acumulativo',
                     all_lessons.copy(), pick(bank, cumulative_bank, [5], 18))
            exam(f'{phase_key}-phase', phase_key, 'phase', 'Examen de fase', phase_lessons,
                 pick(bank, phase_lessons, [8], 20))

        insist(all(grade_lessons.values()), f'Faltan grados en {area_title}.')
        lessons_in_exam_order = interleave([list(reversed(group)) for group in grade_lessons.values()])
        exam(f'{area_id}-area', area_id, 'area', f'Examen final de {area_title}', all_lessons,
             pick(bank, lessons_in_exam_order, [6], 30))
        global_lessons[area_id] = (all_lessons, lessons_in_exam_order)

    global_questions = interleave([
        pick(bank, lessons_in_exam_order, [7], 10) for _, lessons_in_exam_order in global_lessons.values()
    ])
    exam('saber-11-global-corto', None, 'global', 'Simulacro global corto',
         [lesson for lessons, _ in global_lessons.values() for lesson in lessons], global_questions)
    exact = Counter(fingerprint(question['prompt']) for question in data['questions'])
    insist(all(count == 1 for count in exact.values()), f'Enunciados duplicados: {[key for key, v in exact.items() if v > 1][:5]}')
    return data


def write_sql(path, edition_id, data, digest, summary):
    payload = canonical(data).decode()
    tag = f'$icfes_{digest[:20]}$'
    insist(tag not in payload, 'El delimitador interno aparece en los datos.')
    statements = [
        "begin;",
        f"do $publish_{digest[:20]}$",
        "declare",
        f"  edition_key constant text := '{edition_id}';",
        f"  checksum constant text := '{digest}';",
        f"  payload constant jsonb := {tag}{payload}{tag}::jsonb;",
        "  previous_checksum text;",
        "begin",
        "  perform pg_advisory_xact_lock(hashtextextended('icfes-edition:' || edition_key, 0));",
        "  select digest into previous_checksum from icfes_content.editions where id = edition_key;",
        "  if found then",
        "    if previous_checksum <> checksum then",
        "      raise exception 'El ID de edición ya existe con otro contenido.';",
        "    end if;",
        "    return;",
        "  end if;",
        "  insert into icfes_content.editions (id, digest, manifest)",
        f"    values (edition_key, checksum, {tag}{canonical(summary).decode()}{tag}::jsonb);",
    ]
    for table, fields in TABLES.items():
        columns = ', '.join(field.split()[0] for field in fields.split(', '))
        statements.extend([
            f"  insert into icfes_content.{table} (edition_id, {columns})",
            f"  select edition_key, {columns} from jsonb_to_recordset(payload -> '{table}') as entry({fields})"
            + (' order by case kind when \'area\' then 1 when \'phase\' then 2 when \'block\' then 3 else 4 end;'
               if table == 'nodes' else ';'),
        ])
    statements.extend(['end', f'$publish_{digest[:20]}$;', 'commit;', ''])
    path.write_text('\n'.join(statements), encoding='utf-8')


def write_package(output, edition_id, data, migration, source_registry=None, handbook=None):
    insist(not output.exists() or not any(output.iterdir()), 'Usa un directorio nuevo o vacío para la edición.')
    output.mkdir(parents=True, exist_ok=True)
    digest = sha256(canonical(data)).hexdigest()
    status = 'borrador-editorial'
    counts = Counter(row['kind'] for row in data['nodes'])
    scopes = Counter(row['scope'] for row in data['exams'])
    counts_by_area = {
        area: {
            'lessons': sum(node['kind'] == 'lesson' and node['id'].startswith(f'{area}-') for node in data['nodes']),
            'questions': sum(question['lesson_id'].startswith(f'{area}-') for question in data['questions']),
        } for area in AREAS
    }
    for area, counts_for_area in counts_by_area.items():
        counts_for_area['grades'] = coverage_by_grade(
            [node for node in data['nodes'] if node['id'].startswith(f'{area}-')],
            [question for question in data['questions'] if question['lesson_id'].startswith(f'{area}-')],
        )
    manifest = {
        'schemaVersion': 1, 'editionId': edition_id, 'dataSha256': digest,
        'status': status, 'nodes': counts, 'questions': len(data['questions']),
        'questionFamilies': len({question['family'] for question in data['questions']}),
        'exams': scopes, 'areas': counts_by_area,
        'grades': coverage_by_grade(data['nodes'], data['questions']),
    }
    public = output / 'catalogo'
    private = output / 'privado'
    public.mkdir()
    private.mkdir(mode=0o700)
    for area in AREAS:
        nodes = [node for node in data['nodes'] if node['id'] == area or node['id'].startswith(f'{area}-')]
        exams = [exam for exam in data['exams'] if exam['id'].startswith(f'{area}-')]
        exam_ids = {exam['id'] for exam in exams}
        lesson_ids = {node['id'] for node in nodes if node['kind'] == 'lesson'}
        (public / f'{area}.json').write_bytes(canonical({
            'schemaVersion': 1, 'editionId': edition_id, 'nodes': nodes, 'exams': exams,
            'questions': [question for question in data['questions'] if question['lesson_id'] in lesson_ids],
            'examQuestions': [row for row in data['exam_questions'] if row['exam_id'] in exam_ids],
            'examLessons': [row for row in data['exam_lessons'] if row['exam_id'] in exam_ids],
        }))
    global_ids = {exam['id'] for exam in data['exams'] if exam['scope'] == 'global'}
    (public / 'simulacro-global.json').write_bytes(canonical({
        'editionId': edition_id,
        'exams': [exam for exam in data['exams'] if exam['id'] in global_ids],
        'examQuestions': [row for row in data['exam_questions'] if row['exam_id'] in global_ids],
        'examLessons': [row for row in data['exam_lessons'] if row['exam_id'] in global_ids],
    }))
    (private / 'claves.json').write_bytes(canonical(data['answer_keys']))
    shutil.copyfile(migration, output / '01-esquema-supabase.sql')
    if source_registry:
        registry = json.loads(source_registry.read_text(encoding='utf-8'))
        registry['productNotes'] = ['nota.md', 'nota2.md', 'nota3.md']
        (output / 'fuentes.json').write_bytes(canonical(registry))
    if handbook:
        shutil.copyfile(handbook, output / 'README.md')
    write_sql(private / '02-importar-edicion.sql', edition_id, data, digest, manifest)
    for path in private.iterdir():
        path.chmod(0o600)
    manifest['files'] = {
        str(path.relative_to(output)): sha256(path.read_bytes()).hexdigest()
        for path in sorted(output.rglob('*')) if path.is_file()
    }
    (output / 'manifiesto.json').write_bytes(canonical(manifest))
    return manifest


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--edition', required=True)
    parser.add_argument('--output', required=True, type=Path)
    parser.add_argument('--source-registry', type=Path)
    parser.add_argument('--manuscripts', type=Path, help='Directorio con uno o más JSON de lecciones revisadas por materia')
    args = parser.parse_args()
    from math_items import build as build_math
    from reading_items import build as build_reading
    from science_items import build as build_science
    from social_items import build as build_social
    from english_items import build as build_english
    from grade_items import build as build_grade_lessons

    sources = dict(zip(AREAS, [build_math(), build_reading(), build_science(), build_social(), build_english()], strict=True))
    sources = {area: append_grade_lessons(lessons, build_grade_lessons(area)) for area, lessons in sources.items()}
    if args.manuscripts:
        files = sorted(args.manuscripts.glob('*.json'))
        insist(bool(files), 'El directorio de manuscritos está vacío.')
        for path in files:
            insist(path.stem in AREAS, f'Identificador de materia desconocido: {path.stem}')
            sources[path.stem] = json.loads(path.read_text(encoding='utf-8'))
    data = compile_edition(args.edition, sources)
    root = Path(__file__).resolve().parents[2]
    migrations = root / 'supabase' / 'migrations'
    candidates = list(migrations.glob('*_icfes_versioned_course_content.sql'))
    insist(len(candidates) == 1, 'Se requiere una sola migración del esquema de ediciones.')
    handbook = root / 'docs' / 'es' / 'data' / 'publicar-edicion-local.md'
    result = write_package(args.output, args.edition, data, candidates[0], args.source_registry, handbook)
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    try:
        main()
    except (KeyError, OSError, TypeError, ValueError) as error:
        print(error, file=sys.stderr)
        sys.exit(1)
