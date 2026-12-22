"""Verify the manifest and the complete course structure of a local edition."""

import argparse
from collections import Counter, defaultdict
import hashlib
import json
from pathlib import Path, PurePosixPath
import re
import sys
import unicodedata


AREAS = ('matematicas', 'lectura-critica', 'ciencias-naturales', 'sociales-ciudadanas', 'ingles')
PHASES = ('cimentacion', 'relacion', 'maestria')
PHASE_GRADES = dict(zip(PHASES, ((6, 7), (8, 9), (10, 11)), strict=True))
DIFFICULTIES = {'base', 'aplicacion', 'transferencia'}
SCOPES = {'lesson', 'block', 'cumulative', 'phase', 'area', 'global'}
LEAK_KEYS = {
    'answer', 'answerid', 'answerindex', 'answerkey', 'answerkeys', 'answers',
    'correct', 'correctanswer', 'correctindex', 'correctoption', 'correctoptionid',
    'iscorrect', 'solutionkey',
}
HEX_DIGEST = re.compile(r'[a-f0-9]{64}')
SLUG = re.compile(r'[a-z0-9]+(?:-[a-z0-9]+)*')
EDITION = re.compile(r'[a-z0-9][a-z0-9-]{1,80}')
FIELDS = {
    'nodes': {'id', 'parent_id', 'kind', 'position', 'title', 'summary', 'body'},
    'questions': {'id', 'lesson_id', 'family', 'difficulty', 'prompt', 'options'},
    'answer_keys': {'question_id', 'answer_index', 'explanation'},
    'exams': {'id', 'owner_id', 'scope', 'title', 'passing_percent'},
    'exam_lessons': {'exam_id', 'lesson_id', 'position'},
    'exam_questions': {'exam_id', 'question_id', 'position'},
}
SHARD_COLUMNS = {'exams': 'exams', 'exam_lessons': 'examLessons', 'exam_questions': 'examQuestions'}
REQUIRED_FILES = {
    '01-esquema-supabase.sql', 'privado/claves.json', 'privado/02-importar-edicion.sql',
    'catalogo/simulacro-global.json', *(f'catalogo/{area}.json' for area in AREAS),
}


class PackageError(ValueError):
    """The package failed an integrity or structural check."""


def check(condition, message):
    if not condition:
        raise PackageError(message)


def nonempty(value):
    return isinstance(value, str) and bool(value.strip())


def digest_ok(value):
    return isinstance(value, str) and HEX_DIGEST.fullmatch(value)


def slug_ok(value):
    return isinstance(value, str) and SLUG.fullmatch(value)


def fingerprint(value):
    return ' '.join(unicodedata.normalize('NFKC', value).casefold().split())


def canonical(value):
    return (json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':')) + '\n').encode()


def _unique_object(pairs):
    value = {}
    for key, entry in pairs:
        check(key not in value, f'Propiedad JSON duplicada: {key}')
        value[key] = entry
    return value


def _invalid_constant(value):
    raise PackageError(f'Valor fuera de JSON: {value}')


def parse_json(source):
    return json.loads(source, object_pairs_hook=_unique_object, parse_constant=_invalid_constant)


def read_json(filename):
    try:
        return parse_json(filename.read_bytes())
    except (ValueError, UnicodeError) as error:
        raise PackageError(f'{filename.name}: {error}') from error


def regular_inside(root, name):
    posix = PurePosixPath(name)
    check(
        not posix.is_absolute() and bool(posix.parts) and '..' not in posix.parts and
        posix.as_posix() == name and '\\' not in name,
        f'Ruta inválida en el manifiesto: {name}',
    )
    path = root
    for part in posix.parts:
        path = path / part
        check(not path.is_symlink(), f'Enlace simbólico dentro de la edición: {name}')
    check(path.is_file(), f'Falta el archivo: {name}')
    return path


def verify_files(root, manifest):
    paths = manifest.get('files')
    check(isinstance(paths, dict), 'Falta el listado de archivos del manifiesto.')
    missing = REQUIRED_FILES - paths.keys()
    check(not missing, f'Archivos obligatorios fuera del manifiesto: {sorted(missing)}')
    check('manifiesto.json' not in paths, 'El manifiesto no debe declararse a sí mismo.')
    for name, expected in paths.items():
        check(digest_ok(expected), f'Hash inválido para {name}')
        with regular_inside(root, name).open('rb') as file:
            actual = hashlib.file_digest(file, 'sha256').hexdigest()
        check(actual == expected, f'El SHA-256 de {name} no coincide.')
    for folder in ('catalogo', 'privado'):
        for path in (root / folder).rglob('*'):
            relative = path.relative_to(root).as_posix()
            check(not path.is_symlink(), f'Enlace simbólico dentro de la edición: {relative}')
            check(not path.is_file() or relative in paths, f'Archivo sin registrar: {relative}')


def fields(value, required, context):
    check(isinstance(value, dict) and value.keys() == required, f'Campos inválidos en {context}.')


def rows(value, table):
    check(isinstance(value, list), f'{table} debe ser una lista.')
    for row in value:
        fields(row, FIELDS[table], table)
    return value


def keyed(rows_, key, context):
    result = {}
    for row in rows_:
        id_ = row[key]
        check(slug_ok(id_) and id_ not in result, f'ID repetido o inválido en {context}: {id_}')
        result[id_] = row
    return result


def ordered(rows_, key, context):
    check(all(type(row['position']) is int and row['position'] > 0 for row in rows_),
          f'Posición inválida en {context}.')
    chain = sorted(rows_, key=lambda row: row['position'])
    check([row['position'] for row in chain] == list(range(1, len(chain) + 1)),
          f'Posiciones repetidas o con saltos en {context}.')
    return [row[key] for row in chain]


def no_answer_keys(item, where):
    if isinstance(item, dict):
        for key, value in item.items():
            normalized = re.sub(r'[^a-z]', '', key.casefold())
            check(normalized not in LEAK_KEYS, f'Campo de respuesta en catálogo público ({where}): {key}')
            no_answer_keys(value, where)
    elif isinstance(item, list):
        for value in item:
            no_answer_keys(value, where)


def public_catalog(path, edition, *, global_catalog=False):
    catalog = read_json(path)
    expected = {'editionId', *SHARD_COLUMNS.values()}
    if not global_catalog:
        expected |= {'schemaVersion', 'nodes', 'questions'}
    fields(catalog, expected, path.name)
    check(catalog['editionId'] == edition, f'Edición incorrecta en {path.name}.')
    check(catalog.get('schemaVersion', 1) == 1, f'Versión incompatible en {path.name}.')
    no_answer_keys(catalog, path.name)
    result = {table: rows(catalog[key], table) for table, key in SHARD_COLUMNS.items()}
    if not global_catalog:
        result['nodes'] = rows(catalog['nodes'], 'nodes')
        result['questions'] = rows(catalog['questions'], 'questions')
    ids = keyed(result['exams'], 'id', path.name)
    for relation in ('exam_lessons', 'exam_questions'):
        for row in result[relation]:
            check(slug_ok(row['exam_id']) and row['exam_id'] in ids,
                  f'Un examen de {relation} no pertenece a {path.name}.')
    for exam in result['exams']:
        check((exam['scope'] == 'global') == global_catalog,
              f'Examen fuera de su catálogo: {exam["id"]}')
    return result


def node_tree(nodes_, area, root_order):
    nodes = keyed(nodes_, 'id', area)
    area_node = nodes.get(area)
    check(area_node and area_node['kind'] == 'area' and area_node['parent_id'] is None,
          f'Falta el nodo raíz de {area}.')
    check(type(area_node['position']) is int and area_node['position'] == root_order,
          f'Orden de área incorrecto: {area}')
    parents = {'phase': 'area', 'block': 'phase', 'lesson': 'block'}
    children = defaultdict(list)
    block_ids = set()
    lesson_ids = set()
    for node in nodes_:
        id_ = node['id']
        kind = node['kind']
        body = node['body']
        check(nonempty(node['title']) and isinstance(node['summary'], str) and isinstance(body, dict),
              f'Metadatos de nodo inválidos: {id_}')
        if id_ == area:
            continue
        check(isinstance(kind, str) and kind in parents and id_.startswith(f'{area}-'),
              f'Tipo o área incorrecta para el nodo {id_}.')
        parent_id = node['parent_id']
        check(slug_ok(parent_id) and parent_id in nodes and nodes[parent_id]['kind'] == parents[kind],
              f'Padre incorrecto para {id_}.')
        children[parent_id].append(node)
        if kind == 'block':
            block_ids.add(id_)
        if kind == 'lesson':
            lesson_ids.add(id_)
            blocks = body.get('blocks')
            check(nonempty(body.get('objective')) and isinstance(blocks, list) and blocks,
                  f'Lección incompleta: {id_}')
            check(all(isinstance(block, dict) and nonempty(block.get('id')) and
                      nonempty(block.get('type')) for block in blocks),
                  f'Bloques de contenido inválidos para {id_}.')
            check(len({block['id'] for block in blocks}) == len(blocks),
                  f'Bloque de contenido repetido: {id_}')
    phase_ids = ordered(children[area], 'id', area)
    check(phase_ids == [f'{area}-{phase}' for phase in PHASES], f'Fases faltantes o desordenadas: {area}')
    area_lessons = []
    scopes = {}
    for phase_id in phase_ids:
        ordered_blocks = ordered(children[phase_id], 'id', phase_id)
        check(len(ordered_blocks) >= 2, f'Fase con menos de dos bloques: {phase_id}')
        phase_lessons = []
        for block_id in ordered_blocks:
            block_lessons = ordered(children[block_id], 'id', block_id)
            check(len(block_lessons) >= 2, f'Bloque con menos de dos lecciones: {block_id}')
            for lid in block_lessons:
                scopes[('lesson', lid)] = [lid]
            area_lessons.extend(block_lessons)
            phase_lessons.extend(block_lessons)
            scopes[('block', block_id)] = block_lessons
            scopes[('cumulative', block_id)] = area_lessons.copy()
        scopes[('phase', phase_id)] = phase_lessons
    check(set(area_lessons) == lesson_ids, f'Lecciones fuera del recorrido de {area}.')
    scopes[('area', area)] = area_lessons
    return lesson_ids, block_ids, scopes


def question_bank(questions, lesson_ids, context):
    normalized = set()
    for question in questions.values():
        id_ = question['id']
        options = question['options']
        check(slug_ok(question['lesson_id']) and question['lesson_id'] in lesson_ids,
              f'Lección de pregunta desconocida: {id_}')
        check(nonempty(question['family']) and nonempty(question['prompt']) and
              isinstance(question['difficulty'], str) and question['difficulty'] in DIFFICULTIES,
              f'Metadatos de pregunta inválidos: {id_}')
        check(isinstance(options, list) and 2 <= len(options) <= 7 and all(map(nonempty, options)),
              f'Opciones inválidas: {id_}')
        check(len(set(map(fingerprint, options))) == len(options), f'Opciones repetidas: {id_}')
        prompt = fingerprint(question['prompt'])
        check(prompt not in normalized, f'Enunciado repetido en {context}: {id_}')
        normalized.add(prompt)
    check({q['lesson_id'] for q in questions.values()} == lesson_ids,
          f'Faltan preguntas para lecciones de {context}.')
    return normalized


def grade_coverage(nodes, questions, area):
    """Recompute coverage from the tree, independently of declared manifest totals."""
    by_id = {node['id']: node for node in nodes}
    counts = {str(grade): {'lessons': 0, 'questions': 0} for grade in range(6, 12)}
    grades = {}
    for phase, pair in PHASE_GRADES.items():
        metadata = by_id[f'{area}-{phase}']['body']
        check(canonical(metadata.get('grades')) == canonical(pair) and
              metadata.get('gradeBand') == '–'.join(map(str, pair)),
              f'Grados de fase incorrectos: {area}-{phase}')
    for lesson in nodes:
        if lesson['kind'] != 'lesson':
            continue
        block = by_id[lesson['parent_id']]
        phase = by_id[block['parent_id']]['body']
        grade = lesson['body'].get('grade')
        check(type(grade) is int and grade in phase['grades'] and
              lesson['body'].get('gradeBand') == phase['gradeBand'],
              f'Grado fuera de su fase: {lesson["id"]}')
        grades[lesson['id']] = str(grade)
        counts[str(grade)]['lessons'] += 1
    for question in questions.values():
        counts[grades[question['lesson_id']]]['questions'] += 1
    check(all(min(row.values()) > 0 for row in counts.values()),
          f'Faltan lecciones o preguntas por grado en {area}.')
    return counts


def relations_by_exam(relations, exams, target, target_ids):
    result = defaultdict(list)
    for relation in relations:
        exam_id = relation['exam_id']
        value = relation[target]
        check(slug_ok(exam_id) and exam_id in exams and slug_ok(value) and value in target_ids,
              f'Referencia inválida de {target} en {exam_id}.')
        result[exam_id].append(relation)
    return result


def exam_scopes(data, expected, question_by_id, block_ids):
    exams = keyed(data['exams'], 'id', 'exámenes')
    lesson_ids = {question['lesson_id'] for question in question_by_id.values()}
    lesson_links = relations_by_exam(data['exam_lessons'], exams, 'lesson_id', lesson_ids)
    question_links = relations_by_exam(data['exam_questions'], exams, 'question_id', question_by_id)
    owners = {}
    nodes = keyed(data['nodes'], 'id', 'catálogo completo')
    graded = any('grade' in node['body'] for node in data['nodes'] if node['kind'] == 'lesson')
    for exam_id, exam in exams.items():
        scope, owner = exam['scope'], exam['owner_id']
        check(isinstance(scope, str) and scope in SCOPES and
              (owner is None if scope == 'global' else slug_ok(owner)),
              f'Propietario o tipo inválido: {exam_id}')
        kind = (scope, owner)
        check(kind in expected and kind not in owners, f'Alcance inesperado o duplicado: {exam_id}')
        owners[kind] = exam_id
        passing = exam['passing_percent']
        check(nonempty(exam['title']) and type(passing) is int and 1 <= passing <= 100,
              f'Metadatos del examen inválidos: {exam_id}')
        actual = ordered(lesson_links[exam_id], 'lesson_id', f'lecciones de {exam_id}')
        check(actual == expected[kind], f'Alcance de lecciones incorrecto: {exam_id}')
        items = ordered(question_links[exam_id], 'question_id', f'preguntas de {exam_id}')
        check(items and len(items) == len(set(items)), f'Preguntas vacías o repetidas: {exam_id}')
        allowed = set(actual)
        check(all(question_by_id[item]['lesson_id'] in allowed for item in items),
              f'Pregunta fuera del alcance de {exam_id}.')
        if graded and scope in ('area', 'global'):
            def area_grade(lesson_id):
                lesson = nodes[lesson_id]
                block = nodes[lesson['parent_id']]
                return nodes[block['parent_id']]['parent_id'], lesson['body']['grade']

            expected_pairs = {area_grade(lesson_id) for lesson_id in actual}
            tested_pairs = {area_grade(question_by_id[item]['lesson_id']) for item in items}
            check(tested_pairs == expected_pairs, f'Faltan materias o grados en el examen {exam_id}.')
    check(owners.keys() == expected.keys(), 'Faltan uno o más exámenes de la jerarquía.')
    for block_id in block_ids:
        reward = nodes[block_id]['body'].get('reward')
        check(isinstance(reward, dict) and nonempty(reward.get('title')) and
              reward.get('unlockAfter') == [owners[('block', block_id)], owners[('cumulative', block_id)]],
              f'Cofre sin los dos requisitos de cierre: {block_id}')


def verify_answers(data, questions):
    answers = keyed(data['answer_keys'], 'question_id', 'claves')
    check(answers.keys() == questions.keys(), 'El banco y las claves no contienen los mismos IDs.')
    for qid, key in answers.items():
        index = key['answer_index']
        check(type(index) is int and 0 <= index < len(questions[qid]['options']) and nonempty(key['explanation']),
              f'Clave o explicación inválida: {qid}')


def verify_sql_payload(path, data, manifest):
    expected_digest = manifest['dataSha256']
    computed = hashlib.sha256(canonical(data)).hexdigest()
    check(computed == expected_digest, 'dataSha256 no coincide con el catálogo y las claves.')
    sql = path.read_text(encoding='utf-8')
    delimiter = f'$icfes_{computed[:20]}$'
    sql_parts = sql.split(delimiter)
    check(len(sql_parts) == 5 and 'payload constant jsonb :=' in sql_parts[0],
          'No se encontró el contenido esperado dentro del importador SQL.')
    check(canonical(parse_json(sql_parts[1])) == canonical(data),
          'El importador SQL contiene datos distintos del catálogo.')
    metadata = {key: value for key, value in manifest.items() if key != 'files'}
    check(canonical(parse_json(sql_parts[3])) == canonical(metadata),
          'El importador SQL declara un manifiesto distinto.')
    check(f"edition_key constant text := '{manifest['editionId']}';" in sql_parts[0] and
          f"checksum constant text := '{computed}';" in sql_parts[0],
          'El importador SQL declara un ID de edición o hash distinto.')


def verify_package(directory):
    check(directory.is_dir() and not directory.is_symlink(), 'Indica un directorio de edición real.')
    root = directory.resolve(strict=True)
    manifest = read_json(regular_inside(root, 'manifiesto.json'))
    check(isinstance(manifest, dict), 'Manifiesto inválido.')
    edition = manifest.get('editionId')
    check(type(manifest.get('schemaVersion')) is int and manifest['schemaVersion'] == 1 and
          isinstance(edition, str) and EDITION.fullmatch(edition) and
          digest_ok(manifest.get('dataSha256')), 'Versión, ID o hash de edición inválido.')
    verify_files(root, manifest)

    data = {table: [] for table in FIELDS}
    area_counts = {}
    expected = {}
    block_ids = set()
    prompts = set()
    for order, area in enumerate(AREAS, 1):
        shard = public_catalog(root / 'catalogo' / f'{area}.json', edition)
        lesson_ids, blocks, scopes = node_tree(shard['nodes'], area, order)
        questions = keyed(shard['questions'], 'id', f'banco de {area}')
        check(all(question_id.startswith(f'{area}-') for question_id in questions),
              f'Pregunta en el catálogo de un área incorrecta: {area}')
        check(all(exam['id'].startswith(f'{area}-') for exam in shard['exams']),
              f'Examen en el catálogo de un área incorrecta: {area}')
        local_prompts = question_bank(questions, lesson_ids, area)
        check(not prompts.intersection(local_prompts), f'Enunciados repetidos entre áreas: {area}')
        prompts.update(local_prompts)
        block_ids.update(blocks)
        expected.update(scopes)
        area_counts[area] = {'lessons': len(lesson_ids), 'questions': len(questions)}
        if 'grades' in manifest:
            area_counts[area]['grades'] = grade_coverage(shard['nodes'], questions, area)
        else:
            check(not any('grade' in node['body'] or 'grades' in node['body'] for node in shard['nodes']),
                  f'Falta la cobertura de grados en el manifiesto: {area}')
        for table, entries in shard.items():
            data[table].extend(entries)

    global_shard = public_catalog(root / 'catalogo/simulacro-global.json', edition, global_catalog=True)
    for table, entries in global_shard.items():
        data[table].extend(entries)
    expected['global', None] = [lesson for area in AREAS for lesson in expected['area', area]]
    questions = keyed(data['questions'], 'id', 'banco completo')
    data['answer_keys'] = rows(read_json(root / 'privado/claves.json'), 'answer_keys')

    verify_answers(data, questions)
    exam_scopes(data, expected, questions, block_ids)
    summary = {
        'areas': area_counts,
        'nodes': Counter(node['kind'] for node in data['nodes']),
        'exams': Counter(exam['scope'] for exam in data['exams']),
        'questions': len(questions),
        'questionFamilies': len({q['family'] for q in questions.values()}),
    }
    if 'grades' in manifest:
        summary['grades'] = {
            str(grade): {
                key: sum(area['grades'][str(grade)][key] for area in area_counts.values())
                for key in ('lessons', 'questions')
            } for grade in range(6, 12)
        }
    for column, value in summary.items():
        check(canonical(manifest.get(column)) == canonical(value), f'Recuento incorrecto: {column}')
    verify_sql_payload(root / 'privado/02-importar-edicion.sql', data, manifest)
    return manifest


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('package', type=Path, help='Carpeta que contiene manifiesto.json')
    args = parser.parse_args()
    try:
        manifest = verify_package(args.package)
    except (ValueError, OSError, TypeError, KeyError) as error:
        print(f'Edición inválida: {error}', file=sys.stderr)
        return 1
    print(f'Edición {manifest["editionId"]} verificada. '
          f'{manifest["nodes"]["lesson"]} lecciones, {manifest["questions"]} preguntas '
          f'y {sum(manifest["exams"].values())} exámenes.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
