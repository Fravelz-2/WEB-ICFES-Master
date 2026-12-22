"""Common helpers for original, reproducible editorial batches."""

from hashlib import sha256

PHASE_ORDER = ('cimentacion', 'relacion', 'maestria')
PHASE_GRADES = dict(zip(PHASE_ORDER, ((6, 7), (8, 9), (10, 11)), strict=True))
GRADES = tuple(grade for group in PHASE_GRADES.values() for grade in group)
LEVELS = ('base', 'aplicacion', 'transferencia')


def question(prompt, answer, distractors, explanation, family, difficulty):
    options = [answer, *distractors]
    if len(set(options)) != len(options):
        raise ValueError(f'Opciones repetidas en {family}: {options!r}')
    options.sort(key=lambda option: sha256(f'{prompt}\0{option}'.encode()).digest())
    return {'prompt': prompt, 'options': options, 'answerIndex': options.index(answer),
            'explanation': explanation, 'family': family, 'difficulty': difficulty}


def lessons_for_block(phase, block_id, block_title, summary, descriptions, cases, items):
    """Give each of five skills its own nine-item stream from original contexts."""
    result = []
    for index, (id_, title, strategy) in enumerate(descriptions):
        bank = []
        for round_number, case in enumerate(cases):
            prompt, answer, distractors, reason = items(case, index)
            bank.append(question(prompt, answer, distractors, reason, f'{block_id}-{id_}',
                                 LEVELS[round_number // 3]))
        example = bank[0]['explanation']
        result.append({
            'phase': phase, 'blockId': block_id, 'blockTitle': block_title, 'blockSummary': summary,
            'id': id_, 'title': title, 'objective': strategy, 'explanation': strategy,
            'example': example, 'questions': bank,
        })
    return result
