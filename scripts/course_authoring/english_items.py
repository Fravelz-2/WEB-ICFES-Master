"""Práctica original de Inglés en seis bloques de dificultad creciente."""

from collections.abc import Callable

from authoring import question


Item = tuple[str, str, tuple[str, ...], str]
Exercise = Callable[[int, int], Item]


def _alternatives(values: tuple[str, ...], answer: str, start: int) -> tuple[str, ...]:
    rotated = values[start:] + values[:start]
    wrong = tuple(dict.fromkeys(value for value in rotated if value != answer))[:3]
    if len(wrong) != 3:
        raise ValueError(f"Hay menos de tres distractores para «{answer}».")
    return wrong


_WORDS = (
    ("a library", (
        ("shelf", "a flat place where you put books"),
        ("borrow", "to take an item and agree to return it later"),
        ("receipt", "a piece of paper that shows what you paid"),
        ("quiet", "making little or no noise"),
        ("librarian", "a person who helps readers find books"),
    )),
    ("a train station", (
        ("platform", "the place beside the tracks where people get on"),
        ("arrive", "to get to a place after travelling"),
        ("timetable", "a list that shows departure times"),
        ("late", "happening after the expected time"),
        ("passenger", "a person who travels in a vehicle"),
    )),
    ("a market", (
        ("basket", "a container that can hold things while you shop"),
        ("weigh", "to measure how heavy something is"),
        ("price tag", "a label that tells you the cost of an item"),
        ("fresh", "recently picked or made"),
        ("cashier", "a person who takes payments at a store"),
    )),
    ("a workshop", (
        ("toolbox", "a case where tools are kept"),
        ("repair", "to make something work again"),
        ("instructions", "information that explains how to do something"),
        ("broken", "damaged so that it does not work correctly"),
        ("mechanic", "someone who fixes machines or vehicles"),
    )),
    ("a sports centre", (
        ("locker", "a small cupboard you can close with a key"),
        ("stretch", "to extend your arms or legs to warm up"),
        ("scoreboard", "a display that shows points in a game"),
        ("tired", "needing to rest because you have used energy"),
        ("coach", "a person who trains a team"),
    )),
    ("a garden", (
        ("seed", "a small part from which a plant can grow"),
        ("water", "to pour liquid on soil so a plant can grow"),
        ("hose", "a long flexible tube for carrying water"),
        ("dry", "having very little or no water"),
        ("gardener", "a person who looks after plants"),
    )),
    ("a cinema", (
        ("screen", "the surface on which a film appears"),
        ("watch", "to look at something for a period of time"),
        ("ticket", "a card or document that lets you enter"),
        ("crowded", "full of people"),
        ("usher", "a person who shows you to your seat"),
    )),
    ("a clinic", (
        ("thermometer", "a tool used to measure temperature"),
        ("wait", "to stay in a place until something happens"),
        ("appointment", "an arranged time to see a professional"),
        ("healthy", "well and not ill"),
        ("nurse", "a person trained to care for patients"),
    )),
    ("a school", (
        ("board", "a surface a teacher can write on at the front of a room"),
        ("explain", "to make an idea clear by giving details"),
        ("notebook", "a book of blank pages for writing notes"),
        ("ready", "prepared to do something"),
        ("classmate", "someone who studies in the same class as you"),
    )),
)


def _words(case: int, skill: int) -> Item:
    location, vocabulary = _WORDS[case]
    answer, definition = vocabulary[skill]
    labels = tuple(word for word, _ in vocabulary)
    prompt = f"Think of words used in {location}. Which word matches this definition? «{definition}»"
    reason = f"«{answer}» corresponde a la descripción «{definition}» en el contexto dado."
    return prompt, answer, _alternatives(labels, answer, skill), reason


# Text, place, permitted action, time or schedule, required item, group.
_NOTICES = (
    (
        "Weekend lap swimming. Members may swim in lanes 1 and 2 on Saturday from 8 to 10 a.m. Show your club card at the front desk.",
        "At a swimming pool", "Swim in lanes 1 and 2", "On Saturday from 8 to 10 a.m.", "A club card", "Members of the club",
    ),
    (
        "Borrow a bike for the river trail. Registered riders may collect one bike on Sunday from 9 to 11 a.m. Bring the receipt from the booking desk.",
        "At a bicycle rental shop", "Collect one bike for the trail", "On Sunday from 9 to 11 a.m.", "The booking receipt", "Registered riders",
    ),
    (
        "Members can return borrowed novels using the blue box on Monday from 7 to 9 p.m. Put your loan slip inside the book before leaving.",
        "At a library", "Return a borrowed novel in the blue box", "On Monday from 7 to 9 p.m.", "A loan slip", "Library members",
    ),
    (
        "Passport photos. Customers with an appointment may enter the studio on Wednesday from 2 to 5 p.m. Please show your appointment message.",
        "At a photo studio", "Enter the studio for a passport photo", "On Wednesday from 2 to 5 p.m.", "An appointment message", "Customers with an appointment",
    ),
    (
        "Collect your stage costume on Thursday from noon to 2 p.m. Members of the cast should bring their fitting number.",
        "At a theatre", "Collect a stage costume", "On Thursday from noon to 2 p.m.", "A fitting number", "Members of the cast",
    ),
    (
        "Repair your lamp at the community workshop. People enrolled in the course can enter on Tuesday from 4 to 6 p.m. Show the confirmation email.",
        "At a repair workshop", "Get help repairing a lamp", "On Tuesday from 4 to 6 p.m.", "A confirmation email", "People enrolled in the course",
    ),
    (
        "Art supplies can be collected on Friday between 3 and 4 p.m. Students in the painting class must bring their exchange voucher.",
        "At an art classroom", "Collect art supplies", "On Friday between 3 and 4 p.m.", "An exchange voucher", "Students in the painting class",
    ),
    (
        "Garden seed exchange. Neighbours may trade seeds on Saturday between 10 a.m. and noon. Bring your seeds in a labelled envelope.",
        "At a community garden", "Trade seeds with other neighbours", "On Saturday between 10 a.m. and noon", "A labelled envelope", "Neighbours",
    ),
    (
        "First-aid practice. Volunteers may use a training kit on Wednesday from 6 to 7 p.m. Show your volunteer badge at the entrance.",
        "At a first-aid training room", "Use a training kit", "On Wednesday from 6 to 7 p.m.", "A volunteer badge", "Volunteers",
    ),
)

_NOTICE_PROMPTS = (
    "Where would you most likely see this notice?",
    "What action does the notice allow?",
    "When can the activity take place?",
    "What should a visitor show or bring?",
    "Who can take part according to the notice?",
)


def _notices(case: int, skill: int) -> Item:
    notice, *details = _NOTICES[case]
    answer = details[skill]
    alternatives = tuple(row[skill + 1] for row in _NOTICES)
    prompt = f"Read this notice. «{notice}» {_NOTICE_PROMPTS[skill]}"
    if skill == 0:
        reason = f"El aviso describe la actividad y sus implementos. Ese contexto corresponde a «{answer}»."
    else:
        reason = f"El aviso da la condición de forma explícita. El dato que responde la pregunta es «{answer}»."
    return prompt, answer, _alternatives(alternatives, answer, case), reason


# Place, resource, condition, open time, backup action, reason.
_SERVICES = (
    ('the media desk', 'the camera', 'your project card', '2 p.m.', 'reserve a phone tripod', 'the camera battery is charging'),
    ('the back office', 'the room key', 'a printed reservation', '9 a.m.', 'use the shared study room', 'the first group is still inside'),
    ('the bicycle stand', 'the repair kit', 'a membership number', '4 p.m.', 'borrow a pump from security', 'the last kit has already been borrowed'),
    ('the information booth', 'the trail map', 'your entrance ticket', '10 a.m.', 'download the plain-text directions', 'the printer has run out of paper'),
    ('the art studio', 'the drying rack', 'a label with your name', '1 p.m.', 'leave the work on the marked table', 'the rack is full'),
    ('the water station', 'the spare bottle', 'your team badge', '11 a.m.', 'use the small cups by the door', 'the delivery is running late'),
    ('the theatre desk', 'the guest pass', 'a confirmation email', '6 p.m.', 'ask to join the waiting list', 'all the passes for this show are taken'),
    ('the library counter', 'the study kit', 'your library card', '8 a.m.', 'take a set of practice sheets', 'another class is using the kit'),
    ('the community office', 'the seed packet', 'an empty envelope', '3 p.m.', 'collect the seeds the next day', 'the seeds have not arrived yet'),
)


def _dialogs(case: int, skill: int) -> Item:
    place, resource, condition, time, backup, reason = _SERVICES[case]
    context = f"Two people are speaking about {resource} at {place}."
    rows = (
        (f"Where can I collect {resource}?", f"At {place}.",
         (f"From {time}.", f"Because {reason}.", "It is possible on a different day."),
         '«Where» pide un lugar.'),
        (f"What should I show or bring to collect {resource}?", f"Please bring {condition}.",
         (f"Try to {backup}.", f"They open at {time}.", f"It is at {place}."),
         '«What should I bring?» pide un objeto, documento o requisito.'),
        (f"What time can I come for {resource}?", f"You can come from {time}.",
         (f"Come to {place}.", f"Show {condition}.", "It depends on the type of activity."),
         '«What time» pide una hora, expresada aquí por «from».'),
        (f"{resource.capitalize()} is not available. What else can I do?", f"You can {backup}.",
         (f"The desk opens at {time}.", f"Because {reason}.", "The place is usually busy."),
         'La respuesta propone una alternativa cuando el recurso no está disponible.'),
        (f"Why is {resource} not available right now?", f"Because {reason}.",
         (f"At {place}.", f"From {time}.", f"You can {backup}."),
         '«Why» pregunta por una causa. «Because» introduce la razón.'),
    )
    prompt, answer, distractors, rule = rows[skill]
    return f"{context} Choose the most useful reply. «{prompt}»", answer, distractors, f"{rule} «{answer}»."


# Name, simple present, past, bare verb, singular noun, plural noun, location.
_ROUTINES = (
    ('Iris', 'checks', 'checked', 'check', 'a sign', 'two signs', 'in the hall'),
    ('Leo', 'carries', 'carried', 'carry', 'a box', 'two boxes', 'near the door'),
    ('Aria', 'writes', 'wrote', 'write', 'a note', 'two notes', 'on the desk'),
    ('Teo', 'brings', 'brought', 'bring', 'a bottle', 'two bottles', 'by the sink'),
    ('Noor', 'finds', 'found', 'find', 'a card', 'two cards', 'under the chair'),
    ('Eva', 'takes', 'took', 'take', 'a photo', 'two photos', 'inside the building'),
    ('Ella', 'makes', 'made', 'make', 'a model', 'two models', 'on the shelf'),
    ('Hugo', 'chooses', 'chose', 'choose', 'a book', 'two books', 'in the library'),
    ('Ana', 'puts', 'put', 'put', 'a marker', 'two markers', 'beside the board'),
)


def _grammar(case: int, skill: int) -> Item:
    name, present, past, verb, one, many, location = _ROUTINES[case]
    rows = (
        (f"{name} usually ___ {one} {location}.", present, (verb, f"to {verb}", f"does {present}"),
         'La rutina habitual de una persona usa presente simple en tercera persona.'),
        (f"Yesterday {name} ___ {one} {location}.", past, (present, f"will {verb}", f"can {verb}"),
         '«Yesterday» sitúa esta acción terminada en el pasado.'),
        (f"{name} can ___ {one} {location}.", verb, (present, f"to {verb}", f"will {verb}"),
         'Después de un modal como «can» se usa la forma base del verbo.'),
        (f"There ___ {many} {location}.", "are", ("is", "has", "be"),
         '«There are» concuerda con un grupo nominal plural en una descripción actual.'),
        (f"There ___ {one} {location} right now.", "is", ("are", "were", "be"),
         '«There is» concuerda con un grupo nominal singular en una descripción actual.'),
    )
    prompt, answer, distractors, rule = rows[skill]
    return f"Complete the sentence. «{prompt}»", answer, distractors, f"{rule} La opción correcta es «{answer}»."


# Paragraph followed by facts and interpretations that are supported by its words.
_ARTICLES = (
    ("Rosa used to walk to the main library on Saturday. In May a volunteer began opening a reading corner on her street on Tuesdays. Rosa still visits the library for new books, but she now reads near home after school.",
     'The reading corner began to open on Tuesdays', 'There is a place to read near her home', 'She still goes there for new books', 'A nearby reading corner changed Rosa’s routine', 'Rosa needed access to two kinds of service'),
    ("A repair café recorded which items people brought. Most brought lamps, but the team had prepared mainly for bicycles. Before the next meeting it asked a volunteer who knew how to check lamp cords. It kept the bicycle tools too.",
     'Most visitors brought lamps', 'The team planned to handle more lamps next time', 'The café kept the bicycle tools', 'A repair café adjusted to what visitors brought', 'The team used its records to plan a change'),
    ("Kai’s school opened a water station near the sports field. At first players were the main users. When a path from the bus stop opened, commuters began to use it too. The station now records how many people use it at different times.",
     'Players were the main users at first', 'The new path helped more people reach the station', 'The school started counting users by time', 'Better access changed who used a water station', 'Location and access can affect who uses a service'),
    ("In the first week of Elena’s delivery project, drivers arrived early and had to wait. Elena asked the shop to publish its packing times. The drivers then matched their arrivals to the list. They still used the same road and vehicles.",
     'Drivers had to wait in the first week', 'The list helped drivers plan arrival times', 'The drivers used the same road and vehicles', 'Shared information reduced waiting in a delivery project', 'Coordination can change results without new equipment'),
    ("The garden team moved its seeds from a closed cabinet to a desk near the entrance. It first recorded more visits but also found some empty seed packets. The team added a short label telling visitors how many seeds to take.",
     'Some seed packets were left empty', 'The team wanted to keep some seeds for later visitors', 'The label told people how many seeds to take', 'A garden team adjusted a more accessible service', 'Making something easier to reach can create new demands'),
    ("The school theatre sold fewer tickets on rainy afternoons. It tried sending a note explaining the covered path to the door. The next rainy show attracted more people, but it was also the day a popular band played.",
     'A popular band played at the later show', 'The note alone may not explain the larger audience', 'The note explained the covered path', 'Two changes complicate an explanation of ticket sales', 'A second factor can change how results are interpreted'),
    ("A local museum invited families to try an audio guide. Some could not hear it clearly near the entrance, where crowds talked. The museum tested the same guide in a quieter room before deciding whether to record it again.",
     'Crowds talked near the entrance', 'Results in a quiet room can help assess the recording', 'The museum used the same audio guide for the comparison', 'A museum tests an alternative explanation for an audio problem', 'Changing one condition can help identify a cause'),
    ("Jules planned a lunchtime bicycle group. The first survey asked only current riders, so it mostly found people who owned a helmet. Jules then asked all students about equipment and learned that some needed helmets before they could join.",
     'The first survey asked current riders', 'The first group did not represent all potential riders', 'A later survey included all students', 'A broader survey found an overlooked barrier', 'Whom you ask can change what you learn'),
    ("A shop posted weekly prices on a board by the door. Some evening customers could not read it in the dark. A worker moved the board towards a lamp and kept the prices and layout identical. Customers then reported fewer problems with the board.",
     'The board was moved towards a lamp', 'Lighting probably mattered more than the layout in that trial', 'The shop used the same prices and layout', 'A simple change made a price board easier to read', 'Holding details fixed helps compare conditions'),
)
_ARTICLE_PROMPTS = (
    "Which event or fact does the writer state?",
    "Which inference is best supported by the article?",
    "Which detail introduced later is accurate?",
    "Which title best summarises the whole article?",
    "Which conclusion about the case is best supported?",
)


def _articles(case: int, skill: int) -> Item:
    paragraph, *facts = _ARTICLES[case]
    answer = facts[skill]
    alternatives = tuple(row[skill + 1] for row in _ARTICLES)
    return (
        f"Read the short article. «{paragraph}» {_ARTICLE_PROMPTS[skill]}",
        answer, _alternatives(alternatives, answer, case),
        f"El texto y la acción posterior sostienen la opción «{answer}». Las otras opciones describen situaciones diferentes.",
    )


# Initial plan, contrasting outcome, cause, condition, two dated steps.
_COHESION = (
    ('The club planned to meet on the roof', 'the wind pushed the tables over', 'the storm made the roof unsafe',
     'it gets dark', 'Before the meeting, Sara checked the room', 'After the meeting, she locked it'),
    ('The market expected more customers', 'the first hour was unusually quiet', 'the main road was closed',
     'the bus route reopens', 'Before closing, the team counted the change', 'After closing, it printed a report'),
    ('The team intended to use the bus', 'no service was running', 'the timetable had changed',
     'the driver confirms the stop', 'Before starting, Jo looked at the route', 'After arriving, Jo sent a message'),
    ('The art group booked an outdoor table', 'it had to move the exhibition inside', 'rain damaged the paper',
     'the paper stays dry', 'Before the show, Mia hung the labels', 'After the show, she packed the work'),
    ('A courier planned two stops before noon', 'the second address was inaccessible', 'workers were fixing the road',
     'the gate is open', 'Before leaving, Sam loaded the parcel', 'After the delivery, Sam saved the receipt'),
    ('The team chose a quiet hall', 'a concert began in the next room', 'the hall was shared with another group',
     'the next room is free', 'Before recording, Rosa closed the windows', 'After recording, Rosa saved the file'),
    ('The school scheduled a test run', 'the computer failed to start', 'a power cut affected the building',
     'the power returns', 'Before the test, Kai put out the signs', 'After the test, Kai counted the responses'),
    ('The museum hired a new guide', 'she did not work on the busiest shift', 'her training ran on that day',
     'the trainer approves the change', 'Before opening, Iris checked the map', 'After closing, Iris called the trainer'),
    ('The garden expected a large harvest', 'few tomatoes reached the right size', 'a dry period slowed the plants',
     'water levels improve', 'Before picking, Hugo sorted the boxes', 'After picking, Hugo noted the weight'),
)


def _cohesion(case: int, skill: int) -> Item:
    plan, outcome, cause, condition, first, last = _COHESION[case]
    upper_outcome = outcome[0].upper() + outcome[1:]
    rows = (
        (f"{plan}. ___, {outcome}.", 'However', ('Therefore', 'For example', 'Also'),
         '«However» contrasta el plan con lo que ocurrió.'),
        (f"{upper_outcome} ___ {cause}.", 'because', ('where', 'if', 'although'),
         '«Because» presenta la causa que explica el resultado.'),
        (f"We can continue ___ {condition}; otherwise, we will stop.", 'if', ('because', 'before', 'although'),
         '«If» introduce la condición necesaria. «Otherwise» presenta la otra posibilidad.'),
        (f"{first}. {last}. Which phrase introduces the later action in this account?", last.split(',')[0],
         (first.split(',')[0], 'During lunch', 'In the morning'),
         '«After» ubica la segunda acción con respecto al momento que nombra.'),
        (f"The article first says: «{plan}.» Then it says: «This plan changed when {cause}.» What does «this plan» refer to?",
         plan, (outcome, cause, condition), '«This plan» recupera la decisión mencionada en la oración anterior.'),
    )
    stem, answer, distractors, explanation = rows[skill]
    prompt = f"Read the lines from the report. {stem}" if skill >= 3 else f"Complete the report. «{stem}»"
    return prompt, answer, distractors, explanation


_BLOCKS = (
    ('cimentacion', 'vocabulary', 'Vocabulario por contexto', 'Reconoce palabras y definiciones de entornos cotidianos.', _words, (
        ('objects', 'Identifica objetos', 'Relaciona una definición concreta con el objeto que describe.'),
        ('common-verbs', 'Reconoce acciones', 'Distingue verbos de uso frecuente según lo que una persona hace.'),
        ('everyday-labels', 'Lee etiquetas cotidianas', 'Reconoce nombres de objetos, documentos y etiquetas dentro de un lugar.'),
        ('adjectives', 'Comprende descripciones', 'Identifica el adjetivo que describe el estado o característica del ejemplo.'),
        ('roles', 'Ubica personas por su función', 'Relaciona profesiones y roles cotidianos con sus acciones.'),
    )),
    ('cimentacion', 'notices', 'Avisos y mensajes', 'Identifica lugar, acción, horario, requisito y público de un aviso.', _notices, (
        ('place', 'Localiza un aviso', 'Usa palabras clave para identificar dónde se encontraría un aviso.'),
        ('activity', 'Lee una instrucción', 'Relaciona la acción solicitada con los verbos de permiso o instrucción.'),
        ('time', 'Lee horario y fecha', 'Vincula una actividad con su hora y día, incluyendo a.m. y p.m.'),
        ('requirement', 'Reconoce un requisito', 'Identifica qué pide el aviso mediante verbos como bring o show.'),
        ('audience', 'Identifica destinatarios', 'Busca a quién aplica un aviso y distingue su condición de participación.'),
    )),
    ('relacion', 'conversations', 'Conversaciones breves', 'Escoge una respuesta que cumpla la intención de la pregunta.', _dialogs, (
        ('where', 'Responde dónde', 'Reconoce preguntas con where y responde con la ubicación apropiada.'),
        ('what-to-bring', 'Resuelve un requisito', 'Identifica qué objeto o documento responde una pregunta con what.'),
        ('what-time', 'Pregunta por una hora', 'Distingue una hora de servicio de un lugar o motivo.'),
        ('alternatives', 'Propone una alternativa', 'Reconoce una respuesta útil cuando el recurso esperado no está disponible.'),
        ('why', 'Explica una razón', 'Relaciona why con una respuesta que expresa una causa.'),
    )),
    ('relacion', 'grammar-context', 'Gramática en contexto', 'Usa concordancia y pistas de tiempo para completar un mensaje.', _grammar, (
        ('present-simple', 'Presente en una rutina', 'Combina un sujeto singular con la forma verbal de tercera persona.'),
        ('past-simple', 'Acciones terminadas', 'Identifica una marca clara de pasado y elige la forma correspondiente.'),
        ('modal-can', 'Capacidad y permiso', 'Usa el verbo base después de un modal como can.'),
        ('there-are', 'Existencia en plural', 'Completa descripciones con there are cuando el grupo descrito es plural.'),
        ('there-is', 'Existencia en singular', 'Completa descripciones singulares con there is.'),
    )),
    ('maestria', 'reading-articles', 'Lectura de textos fácticos', 'Interpreta información e inferencias en artículos breves.', _articles, (
        ('literal-evidence', 'Encuentra un hecho', 'Distingue un hecho escrito en el pasaje de una suposición.'),
        ('supported-inference', 'Construye una inferencia', 'Conecta pistas del artículo para justificar una conclusión probable.'),
        ('later-detail', 'Lee un cambio de situación', 'Busca un hecho posterior sin confundirlo con la situación inicial.'),
        ('main-idea', 'Escoge un título', 'Resume la idea del texto completo mediante un título preciso.'),
        ('transfer', 'Evalúa una conclusión', 'Escoge una conclusión que mantenga el alcance de los hechos descritos.'),
    )),
    ('maestria', 'cohesion', 'Cohesión en textos', 'Sigue el contraste, causa, condición, orden y referencia en un texto.', _cohesion, (
        ('contrast', 'Lee un contraste', 'Reconoce la relación entre un plan y un resultado contrario.'),
        ('reason', 'Elige un conector de causa', 'Completa la explicación usando una conjunción causal.'),
        ('condition', 'Expresa condiciones', 'Vincula una acción con la condición necesaria para que ocurra.'),
        ('sequence', 'Ordena acciones', 'Identifica la acción que aparece después de un acontecimiento.'),
        ('reference', 'Recupera un referente', 'Relaciona expresiones como this plan con la idea anterior.'),
    )),
)


def build():
    levels = ('base', 'aplicacion', 'transferencia')
    lessons = []
    for phase, block_id, title, summary, factory, skills in _BLOCKS:
        for skill, (id_, lesson_title, objective) in enumerate(skills):
            questions = []
            first_example = ''
            for case in range(9):
                prompt, answer, distractors, explanation = factory(case, skill)
                questions.append(question(prompt, answer, distractors, explanation,
                                          f'ingles-{block_id}-{id_}', levels[case // 3]))
                if case == 0:
                    first_example = f'{prompt} {explanation}'
            lessons.append({'phase': phase, 'blockId': block_id, 'blockTitle': title, 'blockSummary': summary,
                            'id': id_, 'title': lesson_title, 'objective': objective,
                            'explanation': f'{objective} Comprueba la respuesta con una palabra o frase concreta del texto del ejercicio.',
                            'example': first_example, 'questions': questions})
    return lessons
