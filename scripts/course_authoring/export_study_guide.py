"""Export public lesson content from a verified course edition for web and Flutter."""

import argparse
from collections import defaultdict
import json
from pathlib import Path

from authoring import GRADES
from release import AREAS
from verify_package import verify_package


def read_json(path):
    return json.loads(path.read_text(encoding='utf-8'))


def export_guide(package):
    manifest = verify_package(package)
    if 'grades' not in manifest:
        raise ValueError('La guía requiere una edición con cobertura por grado.')
    areas = []
    for area_id in AREAS:
        course = read_json(package / 'catalogo' / f'{area_id}.json')
        nodes = {node['id']: node for node in course['nodes']}
        lessons_by_grade = defaultdict(list)

        for lesson in course['nodes']:
            if lesson['kind'] != 'lesson':
                continue
            body = lesson['body']
            grade = body['grade']
            if type(grade) is not int or grade not in GRADES:
                raise ValueError(f'Grado inválido para {lesson["id"]}: {grade!r}')

            block = nodes[lesson['parent_id']]
            phase = nodes[block['parent_id']]
            lessons_by_grade[grade].append({
                'id': lesson['id'],
                'title': lesson['title'],
                'objective': body['objective'],
                'minutes': body['minutes'],
                'topic': block['title'],
                'blocks': [block for block in body['blocks']
                           if block['type'] != 'text' or block['text'] != body['objective']],
                'order': (phase['position'], block['position'], lesson['position']),
            })

        if set(lessons_by_grade) != set(GRADES):
            raise ValueError(f'{area_id} debe incluir lecciones en los seis grados.')

        for lessons in lessons_by_grade.values():
            lessons.sort(key=lambda lesson: lesson['order'])
            for lesson in lessons:
                del lesson['order']

        areas.append({
            'id': area_id,
            'title': nodes[area_id]['title'],
            'lessonsByGrade': {grade: lessons_by_grade[grade] for grade in GRADES},
        })

    return {'schemaVersion': 1, 'editionId': manifest['editionId'], 'areas': areas}


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('package', type=Path)
    cli.add_argument('outputs', type=Path, nargs='+')
    options = cli.parse_args()
    catalog = export_guide(options.package)
    payload = json.dumps(catalog, ensure_ascii=False, separators=(',', ':')) + '\n'
    for output in options.outputs:
        output.write_text(payload, encoding='utf-8')
    print(f'Guía {catalog["editionId"]} preparada para web y móvil.')


if __name__ == '__main__':
    main()
