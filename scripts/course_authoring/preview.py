"""Small, self-contained study routes for the web and Flutter previews."""

import argparse
import json
from pathlib import Path
import unicodedata

PHASES = [
    ('cimentacion', 'Cimentación', 'Empieza con las habilidades que vas a usar durante todo el recorrido.'),
    ('relacion', 'Relación', 'Cruza información y aplica las herramientas que ya conoces.'),
    ('maestria', 'Maestría', 'Justifica tus decisiones frente a situaciones nuevas.'),
]

# Each lesson has a concept, an example prompt, its solution and two distinct misconceptions.
AREAS = [
    ('matematicas', 'Matemáticas', [
        [('Razones y proporciones', [
            ('Lee una razón', 'Compara cantidades en el orden que indica el problema.', 'Una jarra tiene 2 partes de jugo y 5 de agua. ¿Cuál es la razón jugo a agua?', '2 a 5', '5 a 2', '2 a 7'),
            ('Calcula una tasa unitaria', 'Divide por la cantidad de unidades para comparar en la misma escala.', 'Cuatro cuadernos cuestan $12.000. ¿Cuánto cuesta un cuaderno?', '$3.000', '$4.000', '$48.000'),
        ]), ('Porcentajes cotidianos', [
            ('Encuentra el descuento', 'Multiplica el precio original por la fracción que representa el descuento.', 'Una maleta de $80.000 tiene 25 % de descuento. ¿Cuánto se descuenta?', '$20.000', '$60.000', '$2.000'),
            ('Calcula un precio final', 'Identifica si la pregunta pide el cambio o el valor después del cambio.', 'Una camiseta vale $40.000 y baja $6.000. ¿Cuál es el precio final?', '$34.000', '$46.000', '$6.000'),
        ])],
        [('Tablas y variación', [
            ('Compara dos tarifas', 'Usa la misma cantidad en ambos planes antes de comparar el costo total.', 'Un plan cobra $2.000 más $1.000 por hora. Otro cobra $1.500 por hora. ¿Cuál es más barato a 2 horas?', 'El segundo', 'El primero', 'Cuestan lo mismo'),
            ('Reconoce una pendiente', 'Compara cuánto cambia el resultado cuando la entrada aumenta una unidad.', 'Una tabla registra 8 litros al minuto 2 y 12 al minuto 3. ¿Cuánto subió el volumen?', '4 litros', '20 litros', '1 litro'),
        ]), ('Medidas y escalas', [
            ('Interpreta una escala', 'La misma razón permite pasar de longitudes del dibujo a longitudes reales.', 'Un centímetro en el plano representa 4 m. ¿Cuánto representan 3 cm?', '12 m', '7 m', '1,33 m'),
            ('Descompón una superficie', 'Divide una figura compuesta en regiones sencillas que no se solapen.', 'Una región une dos rectángulos sin superposición, de 6 m² y 10 m². ¿Cuál es el área total?', '16 m²', '60 m²', '4 m²'),
        ])],
        [('Justifica comparaciones', [
            ('Distingue aumento relativo', 'El porcentaje de cambio depende del valor inicial.', 'A sube de 20 a 30 y B de 50 a 60. ¿Cuál crece más en porcentaje?', 'A', 'B', 'Crecen lo mismo'),
            ('Busca un contraejemplo', 'Una sola situación válida basta para refutar una afirmación universal.', '¿Cuál contradice la frase «todo número par es múltiplo de 4»?', '6', '8', '5'),
        ]), ('Modelos y decisiones', [
            ('Interpreta un punto de equilibrio', 'Un empate se obtiene al igualar las expresiones de los dos costos.', 'Dos planes cuestan 3x + 2 y x + 10. ¿Para qué x empatan?', '4', '6', '8'),
            ('Contrasta promedios', 'Las medias de grupos con tamaños distintos se combinan usando sus cantidades.', 'Dos grupos de 10 y 30 personas tienen medias 70 y 90. ¿Cuál es la media conjunta?', '85', '80', '160'),
        ])],
    ]),
    ('lectura-critica', 'Lectura Crítica', [
        [('Comprensión', [
            ('Ubica un dato explícito', 'Busca el dato pedido y verifica que se refiere a la persona, acción o fecha correcta.', '«La biblioteca abre a las 8 de lunes a viernes. Los sábados abre a las 10». ¿Cuándo abre un sábado?', 'A las 10', 'A las 8', 'Al mediodía'),
            ('Reconoce a qué se refiere', 'Un pronombre puede recuperar información de una oración previa.', '«Nora se fue temprano. Juana guardó la llave porque ella debía cerrar al final del día». ¿Quién se quedó a cargo del cierre?', 'A Juana', 'A la llave', 'A la puerta'),
        ]), ('Información en avisos', [
            ('Separa fecha y condición', 'Una restricción limita a qué casos aplica un mensaje.', '«Entrada gratis el domingo con carné estudiantil». ¿Qué debe mostrar una estudiante el domingo?', 'El carné estudiantil', 'Un recibo de pago', 'Una reserva del lunes'),
            ('Encuentra un detalle', 'Compara las palabras del enunciado con la fila o el apartado relevante.', '«Taller de dibujo: martes; club de ciencias: jueves». ¿Qué actividad se reúne el jueves?', 'Club de ciencias', 'Taller de dibujo', 'Las dos actividades'),
        ])],
        [('Cómo se organiza un texto', [
            ('Relaciona dos ideas', 'Un conector de contraste introduce una idea que matiza la anterior.', '«La salida era corta. Sin embargo, el camino estaba inundado». ¿Qué señala el conector?', 'Una dificultad frente a la idea anterior', 'Un ejemplo de la corta duración', 'El orden de dos fechas'),
            ('Encuentra el propósito de un párrafo', 'Identifica qué añade cada párrafo al propósito del texto completo.', 'Un artículo defiende reducir plástico y luego cuenta la experiencia de una tienda. ¿Qué aporta ese caso?', 'Un ejemplo de la propuesta', 'Una definición de tienda', 'Una respuesta sobre el autor'),
        ]), ('Lectura entre líneas', [
            ('Infiere con una pista', 'Sustenta una inferencia con palabras o acciones que aparezcan en el texto.', '«Salió con paraguas, miró las nubes y volvió por las botas». ¿Qué parece anticipar?', 'Que puede llover', 'Que la calle está cerrada', 'Que olvidó su llave'),
            ('Integra un aviso y su excepción', 'Lee las condiciones juntas antes de decidir a quién se aplica la regla.', '«No se presta material los viernes; los préstamos en curso sí se reciben». ¿Qué puede hacer Ana un viernes?', 'Devolver un préstamo en curso', 'Pedir material nuevo', 'Renovar cualquier préstamo'),
        ])],
        [('Argumentos y evidencia', [
            ('Separa tesis y respaldo', 'La tesis es la posición que se defiende. El respaldo muestra por qué aceptarla.', '«El bus escolar debe conservarse. Cuarenta estudiantes lo usan a diario». ¿Cuál es el respaldo?', 'Que cuarenta estudiantes lo usan', 'Que debe conservarse', 'Que todos han pagado'),
            ('Detecta una generalización', 'Revisa si los casos observados representan al grupo descrito por la conclusión.', 'Tres vecinos compraron un filtro. Alguien concluye que todo el barrio lo comprará. ¿Cuál es la debilidad?', 'Generaliza a partir de pocos casos', 'Presenta demasiadas cifras', 'Describe el costo exacto'),
        ]), ('Perspectivas y propósito', [
            ('Evalúa la intención', 'Fíjate en las acciones que pide un texto y en cómo intenta persuadir.', '«Firma hoy para conservar el parque del barrio». ¿Qué quiere lograr el autor?', 'Conseguir apoyo para conservar el parque', 'Narrar la historia del parque', 'Vender entradas al parque'),
            ('Contrasta dos fuentes', 'Busca primero el hecho compartido y luego compara las interpretaciones.', 'Dos textos coinciden en que bajó la matrícula. Uno lo atribuye al transporte y el otro al costo. ¿En qué discrepan?', 'En la explicación de la caída', 'En si la matrícula cayó', 'En el significado de matrícula'),
        ])],
    ]),
    ('ciencias-naturales', 'Ciencias Naturales', [
        [('Observa y describe', [
            ('Reconoce una observación', 'Una observación registra lo visto o medido.', '¿Cuál enunciado registra una observación?', 'La temperatura medida fue 31 °C', 'La olla se calentó porque era gruesa', 'La temperatura seguirá subiendo'),
            ('Lee una medida', 'Incluye la unidad para comunicar una medida con precisión.', 'Un cronómetro marca 18 segundos. ¿Qué magnitud mide?', 'Tiempo', 'Longitud', 'Masa'),
        ]), ('Materia y ecosistemas', [
            ('Identifica un cambio de estado', 'Un cambio de estado conserva la sustancia y modifica su organización física.', '¿Qué cambio ocurre cuando se derrite el hielo?', 'De sólido a líquido', 'De líquido a gas', 'De gas a sólido'),
            ('Reconoce una relación alimentaria', 'Identifica qué organismo obtiene alimento de otro.', 'Un conejo come hojas. ¿De qué organismo obtiene alimento directamente?', 'De la planta', 'Del zorro', 'Del hongo'),
        ])],
        [('Relaciones de causa y efecto', [
            ('Relaciona calor y evaporación', 'Compara las condiciones de dos casos e identifica la variable que cambió.', 'Dos vasos tienen igual volumen. Uno está a mayor temperatura. En condiciones iguales, ¿en cuál se evapora agua más rápido?', 'En el más caliente', 'En el más frío', 'En ambos porque tienen igual volumen'),
            ('Interpreta una cadena', 'Cambiar un grupo puede afectar a quienes dependen de él para alimentarse.', 'Si escasean los insectos, ¿qué grupo recibe el efecto directo en una cadena de insectos y aves insectívoras?', 'Las aves insectívoras', 'Las nubes', 'Todos los árboles por igual'),
        ]), ('Ciencia y comunidad', [
            ('Lee datos de consumo', 'Contrasta la cantidad de recursos que usa cada alternativa.', 'Dos duchas duran lo mismo. Una consume 5 L/min y la otra 9 L/min. ¿Cuál usa menos agua?', 'La de 5 L/min', 'La de 9 L/min', 'Usan igual porque duran lo mismo'),
            ('Evalúa una consecuencia', 'Relaciona la intervención con el mecanismo físico o biológico que afecta.', '¿Cuál efecto directo puede tener reparar una fuga?', 'Reducir el agua perdida', 'Aumentar la lluvia', 'Cambiar el punto de ebullición'),
        ])],
        [('Indagación', [
            ('Identifica una variable controlada', 'Para atribuir un efecto a un factor, conserva comparables las demás condiciones.', 'Para probar el efecto de la luz en un brote, ¿qué conviene mantener igual?', 'La cantidad de agua', 'Las horas de luz', 'El resultado de crecimiento'),
            ('Repite las mediciones', 'Las repeticiones permiten examinar variación y reducir el efecto de un caso aislado.', 'Al medir la germinación, ¿por qué usar varias semillas por condición?', 'Para observar la variación entre semillas', 'Para cambiar dos factores a la vez', 'Para garantizar que germinen todas'),
        ]), ('Interpreta resultados', [
            ('Revisa el alcance de una conclusión', 'Una conclusión se limita a las condiciones medidas.', 'Tres macetas crecieron más con 6 horas de luz que con 3. ¿Qué puede afirmarse?', 'En ese ensayo, las de 6 horas crecieron más', 'Toda planta necesita exactamente 6 horas', 'Más luz siempre duplica el crecimiento'),
            ('Distingue correlación y causa', 'Una asociación por sí sola no descarta factores alternativos.', 'En días cálidos aumentan las ventas de helados y de agua. ¿Qué explicación comparten?', 'El calor pudo influir en ambas ventas', 'El agua convierte el helado en calor', 'Comprar helado causa el clima cálido'),
        ])],
    ]),
    ('sociales-ciudadanas', 'Sociales y Ciudadanas', [
        [('Derechos y participación', [
            ('Reconoce un derecho', 'Identifica la necesidad protegida en la situación.', 'Un colegio impide inscribirse a una estudiante por su origen. ¿Qué principio se afecta directamente?', 'Igualdad', 'Libertad de tránsito', 'Privacidad postal'),
            ('Ubica una decisión colectiva', 'La participación da a la comunidad una forma de intervenir en decisiones comunes.', '¿Qué acción permite escuchar propuestas vecinales para un espacio público?', 'Convocar un diálogo abierto', 'Cerrar el parque sin informar', 'Excluir a quienes viven cerca'),
        ]), ('Instituciones y territorio', [
            ('Identifica el nivel local', 'Una necesidad municipal suele corresponder a una autoridad del territorio.', '¿Qué instancia suele gestionar una solicitud sobre el parque de un barrio?', 'La administración municipal', 'Una embajada', 'Un parlamento extranjero'),
            ('Lee una convención cartográfica', 'Usa la leyenda para interpretar el significado del símbolo.', 'La leyenda indica que una cruz representa un centro de salud. ¿Qué señala una cruz en el mapa?', 'Un centro de salud', 'Una zona industrial', 'Un puente'),
        ])],
        [('Perspectivas ciudadanas', [
            ('Distingue intereses', 'Identifica qué desea proteger cada persona y por qué.', 'Vendedores piden acceso de carga; peatones piden menos vehículos. ¿Qué interés expresa el segundo grupo?', 'Seguridad al caminar', 'Más acceso de camiones', 'Mayor horario de bodega'),
            ('Busca un punto en común', 'Una solución puede reconocer objetivos compartidos sin borrar el desacuerdo.', 'Dos grupos quieren usos distintos para una cancha, pero ambos piden iluminación. ¿Qué comparten?', 'Que la cancha tenga iluminación', 'El horario de uso', 'El deporte que se juega'),
        ]), ('Entiende fuentes', [
            ('Identifica la perspectiva de la fuente', 'Ten en cuenta quién habla y qué relación tiene con el asunto.', 'Un comunicado de una empresa afirma que una obra beneficia su operación. ¿De quién es esa perspectiva?', 'De la empresa', 'De todos los vecinos', 'De la autoridad ambiental'),
            ('Contrasta evidencias', 'Busca registros que permitan comprobar una afirmación con un criterio observable.', '¿Qué evidencia sirve mejor para comparar cuántos buses pasan antes y después de un cambio?', 'Conteos en horarios comparables', 'Una opinión sin datos', 'Un mapa sin frecuencias'),
        ])],
        [('Decisiones con varios efectos', [
            ('Conecta dos dimensiones', 'Una política puede beneficiar un objetivo y generar costos en otro.', 'Una vía reduce tiempos pero divide un corredor de fauna. ¿Qué dos dimensiones aparecen?', 'Movilidad y ambiente', 'Solo clima', 'Únicamente precio de vivienda'),
            ('Compara criterios', 'Examina con qué objetivo cada propuesta resulta mejor.', 'Una ciclorruta protege peatones, pero reduce estacionamiento. ¿Qué debe discutir el comité?', 'Cómo ponderar seguridad y acceso', 'Cuál pintura es más llamativa', 'Quién llegó primero a la reunión'),
        ]), ('Evalúa propuestas', [
            ('Anticipa efectos indirectos', 'Una medida puede redistribuir el problema en vez de resolverlo.', 'Una calle se cierra al tráfico y los carros se desvían a otra. ¿Qué revisar para evaluar la medida?', 'El tráfico en ambas calles', 'Solo el color de los vehículos', 'Únicamente un aviso de cierre'),
            ('Encuentra información que falta', 'Identifica qué evidencia permitiría escoger entre dos explicaciones.', 'Bajaron los visitantes tras subir la tarifa y cambiar el horario. ¿Qué información ayuda a distinguir las causas?', 'Afluencia en días comparables con uno de los cambios', 'El tamaño del recinto', 'El diseño de los boletos'),
        ])],
    ]),
    ('ingles', 'Inglés', [
        [('Avisos y vocabulario', [
            ('Entiende un aviso', 'Busca el verbo que indica la regla del aviso.', 'What does “Keep the door closed” ask you to do?', 'Close the door and leave it closed', 'Keep the door open', 'Replace the door'),
            ('Relaciona palabra y definición', 'Identifica el significado por la acción descrita.', 'What do you use to tell the time?', 'A watch', 'A cup', 'A coat'),
        ]), ('Mensajes cortos', [
            ('Lee un horario', 'Asocia cada acción con el día o la hora indicada.', '“Art class starts at ten on Monday.” When does it start?', 'At ten on Monday', 'At ten on Friday', 'At one on Monday'),
            ('Completa un diálogo', 'La respuesta debe contestar la intención de quien habla.', '“Where is the bus stop?”', 'Next to the bank.', 'At eight o’clock.', 'Yes, please.'),
        ])],
        [('Gramática en contexto', [
            ('Relaciona sujeto y verbo', 'Comprueba el sujeto al elegir una forma del presente.', 'My sister usually ___ her bike to school.', 'rides', 'ride', 'riding'),
            ('Lee conectores', 'Identifica si la segunda idea añade, explica o contrasta.', '“I wanted to walk, but it started raining.” What does “but” signal?', 'A contrast', 'A list', 'A time of day'),
        ]), ('Comprensión de textos breves', [
            ('Recupera una razón', 'Busca el conector que introduce la causa.', '“The shop closed early because the owner was ill.” Why did it close early?', 'The owner was ill.', 'The shop was full.', 'It needed more signs.'),
            ('Infiere una expectativa', 'Une dos pistas cercanas antes de elegir la opción.', '“Mia brought a sweater. The forecast said it would be windy.” Why did she probably bring it?', 'She expected cool, windy weather.', 'She was looking for a new sweater.', 'She forgot the forecast.'),
        ])],
        [('Lectura y propósito', [
            ('Identifica intención en un correo', 'Observa la petición central y la acción solicitada.', '“Please send your answer by Friday so we can reserve seats.” What does the writer want?', 'A reply before the reservation', 'A ticket from the reader', 'A different event'),
            ('Infiere a partir de dos frases', 'Conecta el cambio descrito con la pista que ayuda a explicarlo.', '“The gym had few visitors at 8 a.m. After it opened at 6, many workers started going.” What likely helped?', 'The earlier schedule', 'Fewer workers in the city', 'A later opening time'),
        ]), ('Cohesión en textos', [
            ('Completa una relación de causa', 'Prueba el conector contra el sentido de ambas ideas.', '“We changed the route ___ the bridge was closed.”', 'because', 'although', 'unless'),
            ('Resuelve una referencia', 'Comprueba a qué grupo puede referirse el pronombre en la segunda oración.', '“The volunteers met the students. The volunteers then taught them to plant seeds.” Who does “them” refer to?', 'The students', 'The volunteers', 'The seeds'),
        ])],
    ]),
]


def slug(value):
    normalized = unicodedata.normalize('NFKD', value).encode('ascii', 'ignore').decode()
    return '-'.join(normalized.lower().split()).replace(',', '')


def test(owner, scope, title, lessons, question_offset=0):
    candidates = lessons[question_offset:] + lessons[:question_offset]
    limit = 1 if scope == 'lesson' else min(len(candidates), 2)
    return {
        'id': f'{owner}-{scope}', 'title': title, 'scope': scope,
        'lessonIds': [lesson['id'] for lesson in lessons],
        'questions': [lesson['exam']['questions'][0] for lesson in candidates[:limit]],
    }


def build():
    areas = []
    for area_id, name, curriculum in AREAS:
        phases = []
        area_lessons = []
        for (phase_id, title, summary), phase_groups in zip(PHASES, curriculum, strict=True):
            phase_key = f'{area_id}-{phase_id}'
            blocks = []
            phase_lessons = []
            for block_order, (block_title, prompts) in enumerate(phase_groups, 1):
                block_id = f'{phase_key}-{slug(block_title)}'
                lessons = []
                for lesson_order, (lesson_title, rule, prompt, answer, *distractors) in enumerate(prompts, 1):
                    lesson_id = f'{block_id}-{slug(lesson_title)}'
                    answer_index = (lesson_order + block_order) % 3
                    options = distractors.copy()
                    options.insert(answer_index, answer)
                    lessons.append({
                        'id': lesson_id, 'title': lesson_title, 'summary': rule,
                        'minutes': 4 + lesson_order + block_order,
                        'paragraphs': [rule, f'Antes de responder, comprueba qué pide el enunciado. Ejemplo: {prompt}'],
                        'exam': {
                            'id': f'{lesson_id}-lesson', 'title': 'Examen de lección',
                            'scope': 'lesson', 'lessonIds': [lesson_id],
                            'questions': [{
                                'prompt': prompt, 'options': options, 'answerIndex': answer_index,
                                'explanation': f'{answer}. {rule}',
                            }],
                        },
                    })
                phase_lessons.extend(lessons)
                area_lessons.extend(lessons)
                blocks.append({
                    'id': block_id, 'title': block_title,
                    'summary': ' '.join(lesson['summary'] for lesson in lessons),
                    'lessons': lessons,
                    'exam': test(block_id, 'block', 'Examen del bloque', lessons, 1),
                    'cumulativeExam': test(block_id, 'cumulative', 'Examen acumulativo', area_lessons.copy(), len(area_lessons) - 1),
                    'reward': {'id': f'{block_id}-reward', 'title': 'Cofre de progreso',
                               'description': 'Se abre al aprobar los dos exámenes del bloque en esta muestra.'},
                })
            phases.append({
                'id': phase_id, 'title': title, 'summary': summary, 'blocks': blocks,
                'exam': test(phase_key, 'phase', 'Examen de fase', phase_lessons, 1),
            })
        areas.append({
            'id': area_id, 'name': name, 'phases': phases,
            'exam': test(area_id, 'area', 'Examen global de la materia', area_lessons, 2),
        })
    return {'schemaVersion': 1, 'areas': areas}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('outputs', nargs='+', type=Path)
    args = parser.parse_args()
    payload = json.dumps(build(), ensure_ascii=False, separators=(',', ':')) + '\n'
    for path in args.outputs:
        path.write_text(payload, encoding='utf-8')
