"""Create a small, reviewable generation packet from a local curriculum index."""

import argparse
import json
from pathlib import Path
import re
import sqlite3
import sys
from urllib.parse import quote

from release import AREAS, canonical
from authoring import PHASE_ORDER
from hashlib import sha256

IGNORED = {'para', 'como', 'cual', 'sobre', 'unas', 'unos', 'entre', 'parte', 'donde', 'leccion', 'aprendizaje'}


def packet(index, area, phase, block, objective, search, max_chars):
    terms = list(dict.fromkeys(term.lower() for term in re.findall(r'[^\W\d_]{4,}', search) if term.lower() not in IGNORED))
    if not terms:
        raise ValueError('Indica palabras distintivas de la habilidad para buscar en los documentos.')
    query = ' OR '.join(f'"{term}"' for term in terms[:12])
    index_uri = f'file:{quote(str(index.resolve(strict=True)))}?mode=ro'
    with sqlite3.connect(index_uri, uri=True) as conn:
        rows = conn.execute(
            'select source_id, page_no, source.url, substr(pages.body, 1, 1400) '
            'from pages join source on source.id = pages.source_id where pages match ? '
            'and (source_id = ? or source_id = ? or source.purpose = ?) order by bm25(pages) limit 8',
            (query, f'marco-{area}', f'desempeno-{area}', 'fuente-autorizada'),
        ).fetchall()
    references = []
    for source_id, page, url, body in rows:
        excerpt = body[:min(max_chars, 1100)].strip()
        if not excerpt:
            break
        max_chars -= len(excerpt)
        references.append({'id': source_id, 'page': page, 'url': url, 'excerpt': excerpt})
    if not references:
        raise ValueError('El índice no devolvió referencias para esta materia y habilidad.')

    task = {
        'schemaVersion': 1,
        'areaId': area,
        'phase': phase,
        'blockId': block,
        'objective': objective,
        'sourceRefs': references,
        'instruction': (
            'Genera una lección y nueve preguntas originales de selección única. Usa estos fragmentos para '
            'verificar la evidencia curricular. Escribe situaciones, estímulos y opciones nuevos; devuelve solo JSON. '
            'Explica cómo resolver cada pregunta y razona los errores de los distractores en la ficha de revisión. '
            'Usa tres preguntas por dificultad. En la lección, sourceRefs contiene solo los IDs de referencia. '
            'Entrega texto propio para cada enunciado, estímulo, opción y explicación.'
        ),
        'fields': {
            'lesson': ['phase', 'blockId', 'blockTitle', 'blockSummary', 'id', 'title',
                       'objective', 'explanation', 'example', 'sourceRefs', 'questions'],
            'question': ['prompt', 'options', 'answerIndex', 'explanation', 'family', 'difficulty'],
            'difficulty': ['base', 'aplicacion', 'transferencia'],
        },
        'status': 'borrador-editorial',
    }
    task['inputSha256'] = sha256(canonical(task)).hexdigest()
    return task


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--index', required=True, type=Path)
    cli.add_argument('--area', choices=AREAS, required=True)
    cli.add_argument('--phase', choices=PHASE_ORDER, required=True)
    cli.add_argument('--block', required=True)
    cli.add_argument('--objective', required=True)
    cli.add_argument('--search', required=True)
    cli.add_argument('--max-chars', default=2600, type=int, choices=range(1, 5001), metavar='[1–5000]')
    cli.add_argument('--output', type=Path, required=True)
    options = cli.parse_args()
    try:
        result = packet(options.index, options.area, options.phase, options.block, options.objective, options.search, options.max_chars)
        with options.output.open('x', encoding='utf-8') as output:
            json.dump(result, output, ensure_ascii=False, indent=2)
            output.write('\n')
    except (OSError, sqlite3.Error, ValueError) as error:
        print(error, file=sys.stderr)
        return 1
    print(f'Paquete generado con {len(result["sourceRefs"])} referencias locales.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
