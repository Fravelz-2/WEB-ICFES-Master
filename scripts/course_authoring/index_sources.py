"""Index explicitly selected PDFs locally by page, without uploading their contents."""

import argparse
from hashlib import file_digest
import json
from pathlib import Path
import sqlite3
import subprocess
import sys
from urllib.parse import urlparse


def validate_path(base, relative):
    candidate = base / relative
    absolute = candidate.resolve(strict=True)
    if not absolute.is_relative_to(base) or not absolute.is_file() or candidate.absolute() != absolute:
        raise ValueError(f'Ruta de fuente no admitida: {relative}')
    if any(term in part.casefold() for part in absolute.parts for term in ('filtrad', 'leak')):
        raise ValueError(f'La fuente está en cuarentena: {relative}')
    if absolute.suffix.casefold() != '.pdf':
        raise ValueError(f'Se esperaba un PDF: {relative}')
    return absolute


def extract_pages(path):
    completed = subprocess.run(
        ['pdftotext', '-layout', '-enc', 'UTF-8', str(path), '-'],
        check=True, capture_output=True, text=True, encoding='utf-8', timeout=90,
    )
    text = completed.stdout
    if text.endswith('\f'):
        text = text[:-1]
    return [page.strip() for page in text.split('\f')]


def index(base, sources, connection):
    connection.execute('create table source (id text primary key, sha256 text not null, url text not null, purpose text not null)')
    connection.execute("create virtual table pages using fts5(source_id unindexed, page_no unindexed, body, tokenize='unicode61 remove_diacritics 2')")
    registry = []
    for entry in sources:
        path = validate_path(base, entry['path'])
        url = urlparse(entry['url'])
        if url.scheme != 'https' or not url.hostname or entry['purpose'] not in {'referencia-curricular', 'fuente-autorizada'}:
            raise ValueError(f'Falta origen o uso admitido de {entry["id"]}')
        with path.open('rb') as material:
            hash_ = file_digest(material, 'sha256').hexdigest()
        pages = extract_pages(path)
        with connection:
            connection.execute('insert into source values (?, ?, ?, ?)',
                               (entry['id'], hash_, entry['url'], entry['purpose']))
            useful_pages = [(entry['id'], number, body) for number, body in enumerate(pages, 1) if len(body) >= 40]
            connection.executemany('insert into pages values (?, ?, ?)', useful_pages)
        registry.append({
            'id': entry['id'], 'title': entry['title'], 'url': entry['url'], 'purpose': entry['purpose'],
            'pages': len(pages), 'indexedPages': len(useful_pages), 'sha256': hash_,
        })
    return {'schemaVersion': 1, 'documents': registry}


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--library', type=Path, required=True)
    cli.add_argument('--allowlist', type=Path, required=True)
    cli.add_argument('--index', type=Path, required=True)
    cli.add_argument('--registry', type=Path, required=True)
    options = cli.parse_args()
    try:
        base = options.library.resolve(strict=True)
        sources = json.loads(options.allowlist.read_text(encoding='utf-8'))
        options.index.parent.mkdir(parents=True, exist_ok=True)
        if options.registry.exists():
            raise ValueError('Usa una ruta nueva para el registro.')
        with options.index.open('xb'):
            pass
        try:
            connection = sqlite3.connect(options.index)
            try:
                registry = index(base, sources, connection)
            finally:
                connection.close()
            with options.registry.open('x', encoding='utf-8') as output:
                json.dump(registry, output, ensure_ascii=False, indent=2)
                output.write('\n')
        except Exception:
            options.index.unlink(missing_ok=True)
            raise
    except (ValueError, KeyError, OSError, sqlite3.Error, subprocess.SubprocessError) as error:
        print(error, file=sys.stderr)
        return 1
    print(f'{len(registry["documents"])} documentos autorizados para indexación; '
          f'{sum(entry["indexedPages"] for entry in registry["documents"])} páginas con texto recuperable.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
