"""Original passages for the local Lectura Crítica question bank."""

from authoring import lessons_for_block

NOTICES = [
    ('biblioteca', 'club de lectura', 'barrio La Alameda', 'lunes', 'jueves', 'estudiantes de séptimo', 'carné del colegio', 'inscripción a distancia'),
    ('Casa de la Cultura', 'taller de fotografía', 'barrio La Playa', 'martes', 'viernes', 'jóvenes de 14 a 17 años', 'formulario diligenciado', 'préstamo de cámaras'),
    ('polideportivo', 'semillero de atletismo', 'sector El Molino', 'miércoles', 'sábado', 'adolescentes del municipio', 'autorización familiar', 'sesión de nivelación'),
    ('museo de ciencias', 'visita de laboratorio', 'centro histórico', 'jueves', 'domingo', 'grupos escolares', 'lista del grupo', 'recorrido breve'),
    ('salón comunal', 'encuentro de huertas', 'barrio San Pablo', 'viernes', 'miércoles', 'personas que cultivan en casa', 'registro de participante', 'entrega de semillas'),
    ('aula de música', 'ensayo abierto', 'sector La Estación', 'sábado', 'martes', 'integrantes nuevos', 'credencial de inscripción', 'práctica individual'),
    ('parque lineal', 'jornada de reconocimiento de aves', 'ribera del río', 'domingo', 'jueves', 'familias del sector', 'reserva impresa o digital', 'explicación inicial'),
    ('centro juvenil', 'club de programación', 'barrio Las Brisas', 'martes', 'sábado', 'estudiantes de noveno', 'ficha firmada', 'recuperación de la sesión'),
    ('mercado municipal', 'ruta de oficios', 'plaza principal', 'miércoles', 'domingo', 'grupos inscritos', 'confirmación de la reserva', 'recorrido accesible'),
]
OPINIONS = [
    ('Camila', 'mantener el bus escolar', '37 estudiantes lo usan al menos tres días por semana', 'la encuesta se hizo en un curso', 'la ruta cubre barrios con poco transporte'),
    ('Rafael', 'ampliar el horario de la biblioteca', '22 personas llegaron durante la última media hora', 'solo se observó un martes', 'algunos usuarios salen tarde del trabajo'),
    ('Marta', 'instalar bebederos en el parque', 'el conteo registró 64 visitantes en horas de calor', 'el conteo se hizo en verano', 'tomar agua facilita el uso del parque'),
    ('Irene', 'conservar la zona de árboles', 'la zona sombreada midió cuatro grados menos', 'se compararon dos puntos', 'la sombra mejora el recorrido peatonal'),
    ('Andrés', 'prolongar los préstamos de libros', 'la mitad de las devoluciones llegó el día límite', 'se revisaron veinte préstamos', 'hay libros que requieren más tiempo de lectura'),
    ('Salomé', 'publicar el menú escolar con antelación', 'nueve familias preguntaron por ingredientes en una semana', 'varias preguntas vinieron de un solo grado', 'planear compras ayuda a algunas familias'),
    ('Julio', 'crear un punto de reparación de bicicletas', 'el taller comunitario reparó doce bicicletas en una tarde', 'la actividad fue gratuita', 'un arreglo facilita seguir usando la bicicleta'),
    ('Valeria', 'abrir un cruce peatonal cerca de la escuela', '32 personas cruzaron allí durante la salida', 'se contó durante un solo día', 'hay un desvío largo hasta el cruce actual'),
    ('Lina', 'programar recorridos guiados de distintos tamaños', 'los grupos de más de veinte tardaron más en subir', 'solo se observaron dos recorridos', 'el espacio de la escalera es estrecho'),
]
STRUCTURES = [
    ('un puente temporal', 'facilitó el tránsito a pie', 'las bicicletas grandes chocaban con las barandas', 'una medición posterior confirmó el ancho menor', 'ajustar la entrada'),
    ('un préstamo de materiales', 'redujo las compras repetidas', 'algunos objetos se devolvían sin registro', 'una lista de entrega ayudó a ubicar objetos', 'mejorar el seguimiento'),
    ('un comedor escolar', 'aumentó sus cupos', 'dos turnos se cruzaban en la puerta', 'los horarios mostraron quince minutos de cruce', 'escalonar los turnos'),
    ('un mercado vecinal', 'atrajo más puestos', 'algunos espacios impedían evacuar', 'el plano marcó un pasillo estrecho', 'reubicar los puestos del pasillo'),
    ('una guía de museo', 'hizo más breve la explicación', 'los visitantes preguntaban por términos nuevos', 'las preguntas se concentraron en cuatro términos', 'añadir un glosario'),
    ('un canal comunitario', 'informaba con rapidez', 'algunas alertas eran duplicadas', 'el registro permitió rastrear mensajes repetidos', 'unificar los avisos repetidos'),
    ('una campaña de recolección', 'aumentó las entregas', 'llegaban residuos mezclados', 'un control mostró errores en el recipiente verde', 'aclarar qué recibe el recipiente'),
    ('una feria cultural', 'atrajo más público', 'las filas bloqueaban el acceso al salón', 'las horas de mayor espera coincidieron con las charlas', 'separar el acceso y la fila'),
    ('un cambio de ruta de buses', 'ahorró minutos de recorrido', 'una parada quedó lejos de un centro médico', 'los caminantes midieron la distancia adicional', 'revisar la ubicación de la parada'),
]
TABLES = [
    ('préstamos de libros', 'Biblioteca A', 'Biblioteca B', 18, 24, 30, 24, 'visitantes registrados'),
    ('visitas al museo', 'Sala Norte', 'Sala Sur', 25, 12, 39, 12, 'guías disponibles'),
    ('reservas de cancha', 'Cancha Central', 'Cancha Auxiliar', 20, 15, 28, 15, 'minutos por reserva'),
    ('talleres dictados', 'Casa del Barrio', 'Centro Juvenil', 9, 7, 15, 7, 'material entregado'),
    ('viajes registrados', 'Parada Alameda', 'Parada Jardín', 36, 42, 54, 42, 'precio de pasaje'),
    ('bolsas de reciclaje', 'Punto Uno', 'Punto Dos', 14, 16, 23, 16, 'masa de cada bolsa'),
    ('asistencias al club', 'Club de Ciencias', 'Club de Arte', 16, 19, 25, 19, 'duración del encuentro'),
    ('pedidos entregados', 'Sector Este', 'Sector Oeste', 43, 50, 65, 50, 'distancia del recorrido'),
    ('reservas de visita', 'Ruta Mirador', 'Ruta Quebrada', 15, 18, 32, 18, 'asistencia efectiva'),
]
CRITIQUES = [
    ('una empresa de luminarias', 'instalar más faroles', 'bajaron seis reportes de caídas tras la instalación', 'también se repararon los andenes', 'comparar con calles en las que solo se renovó la luz'),
    ('un proveedor de filtros', 'comprar filtros de agua', 'tres hogares informaron mejor sabor', 'los hogares escogieron participar', 'medir calidad del agua en una muestra seleccionada antes del uso'),
    ('un comercio de termos', 'usar sus termos', 'un curso redujo la compra de botellas', 'el colegio ofreció agua gratis a ese curso', 'comparar cursos con el mismo acceso al agua'),
    ('un proveedor de bicicletas', 'comprar bicicletas', 'aumentaron los viajes a la escuela', 'abrió una ciclorruta el mismo mes', 'comparar viajes con igual acceso a ciclorrutas'),
    ('un operador de transporte', 'ampliar su ruta', 'se observaron menos retrasos en una semana', 'esa semana no hubo clases', 'medir retrasos durante semanas escolares comparables'),
    ('una aplicación de lectura', 'contratar su plan', 'siete estudiantes leyeron más libros', 'los siete se inscribieron por interés', 'examinar un grupo más diverso con un grupo de comparación'),
    ('un vendedor de aislantes', 'instalar sus paneles', 'un salón registró menos ruido', 'también cambió el horario de recreo', 'medir a la misma hora antes y después o usar un control'),
    ('un contratista de parques', 'ampliar el espacio de juego', 'aumentaron las visitas del domingo', 'ese día hubo un festival con entrada libre', 'contar visitas en domingos sin festival'),
    ('un fabricante de compostadores', 'comprar su equipo', 'un grupo produjo menos basura', 'aplicó al mismo tiempo una política de empaques', 'comparar grupos con la misma política de empaques'),
]
SOURCES = [
    ('la plaza', 'el cierre retiró doce vehículos de la vía principal', 'Asociación de peatonalización', 'seguridad al caminar', 'Agrupación de comerciantes', 'acceso para carga', 'registro de incidentes peatonales y entregas en ambas calles'),
    ('el acueducto', 'el consumo cayó durante dos semanas', 'Empresa de servicios', 'ahorro de agua', 'Veeduría ciudadana', 'continuidad del servicio', 'datos de consumo y duración de cortes por sector'),
    ('la biblioteca', 'se redujo el horario los lunes', 'Equipo de operación', 'cobertura de turnos', 'Club de Lectura', 'acceso de estudiantes', 'registro de turnos y visitas en la franja cerrada'),
    ('la cancha', 'se añadieron dos franjas deportivas', 'Liga juvenil', 'más espacio de entrenamiento', 'Vecinos cercanos', 'descanso en la noche', 'mediciones de ruido y asistencia por franja'),
    ('el mercado', 'se reubicaron veinte puestos', 'Comité de emergencias', 'pasillos de evacuación libres', 'Puestos reubicados', 'conservar su clientela', 'mediciones de paso y ventas antes y después'),
    ('la escuela', 'se cambió el punto de salida de buses', 'Dirección escolar', 'evitar cruces de estudiantes y buses', 'Familias con niños pequeños', 'acortar la caminata', 'registros de incidentes y distancia recorrida por familias'),
    ('el parque', 'se habilitó una zona para eventos', 'Asociación cultural', 'programar actividades gratuitas', 'Grupo de observación de aves', 'proteger zonas de descanso de fauna', 'registro de eventos y observaciones de fauna por horario'),
    ('el río', 'se restringió el paso a una parte del sendero', 'Equipo ambiental', 'proteger la vegetación', 'Guías de turismo', 'mantener recorridos accesibles', 'conteos de visitantes y evaluación del estado de la vegetación'),
    ('el barrio', 'se cambió la frecuencia de recolección', 'Empresa de aseo', 'organizar mejor sus recorridos', 'Junta comunal', 'evitar acumulación de bolsas', 'registros de rutas y acumulación por día'),
]


def notice(case, i):
    place, activity, sector, main, alternate, audience, requirement, service = case
    passage = f'El centro de atención es {place}, en {sector}. El {main} comienza {activity}, dirigido a {audience}. Para participar se recibe {requirement}. El {alternate} se ofrece {service} a quienes se inscribieron.'
    options = [
        ('¿En qué sede se anuncia la actividad?', place, [activity, sector, service], f'El aviso identifica {place} como centro de atención y usa {sector} para ubicarlo.'),
        ('¿A quién se dirige la actividad?', audience, ['Cualquier persona sin distinción', 'Solo a quienes trabajan en atención', 'Únicamente al equipo que publicó el aviso'], f'La frase «dirigido a» delimita el público a {audience}.'),
        ('¿Qué requisito pide el aviso para participar?', requirement, ['Un pago por adelantado', 'Un comprobante de domicilio', 'Una recomendación de otra sede'], f'El requisito se lee después de «Para participar»: {requirement}.'),
        ('¿Qué se ofrece a las personas ya inscritas en la segunda jornada?', service, [activity, requirement, 'Una nueva matrícula obligatoria'], f'La última oración especifica que se ofrece {service} a las personas inscritas.'),
        ('¿Qué día comienza la actividad principal?', main, [alternate, 'El aviso no fija un día', 'En cualquiera de los dos días'], f'El comienzo está ligado al {main}. El {alternate} corresponde al servicio adicional.'),
    ]
    stem, key, distractors, why = options[i]
    return f'Aviso para la comunidad: «{passage}»\n\n{stem}', key, distractors, why


def opinion(case, i):
    name, claim, evidence, limitation, reason = case
    passage = f'{name} afirma que conviene {claim}, porque {reason}. Para respaldar su postura aporta un registro: {evidence}. En una nota aclara que {limitation}.'
    options = [
        ('¿Cuál es la propuesta que el texto busca defender?', claim, [evidence, limitation, reason], f'La tesis recomienda {claim}. Las otras frases funcionan como apoyo o salvedad.'),
        ('¿Cuál frase presenta un dato de respaldo?', evidence, [claim, limitation, reason], f'«{evidence}» es el dato explícitamente presentado como respaldo.'),
        ('¿Qué limitación reconoce el texto?', limitation, [claim, evidence, reason], f'La nota delimita el alcance del dato al aclarar que {limitation}.'),
        ('¿Cuál frase expone la razón declarada antes de mostrar los datos?', reason, [claim, evidence, limitation], f'El conector «porque» introduce como razón que {reason}.'),
        ('¿Qué descripción representa cómo se construye este argumento?', 'Una propuesta, su razón, un dato y una salvedad', ['Una secuencia de instrucciones de uso', 'Dos narraciones sin relación', 'Una noticia que omite toda propuesta'], f'El texto propone {claim}, ofrece un dato y delimita su alcance.'),
    ]
    stem, key, distractors, why = options[i]
    return f'Carta de {name}: «{passage}»\n\n{stem}', key, distractors, why


def structure(case, i):
    topic, benefit, issue, evidence, plan = case
    passage = f'Al comienzo, {topic} {benefit}. Sin embargo, {issue}. Para aclarar la dificultad, {evidence}. Por eso, el equipo propuso {plan}.'
    options = [
        ('¿Qué relación establece «sin embargo»?', 'Introduce una dificultad frente a la ventaja inicial', ['Repite la ventaja con otras palabras', 'Presenta una causa temporal del inicio', 'Termina la explicación con una orden'], f'Primero se valora una ventaja. Luego aparece una dificultad: {issue}.'),
        ('¿Qué aporta la tercera oración a la estructura del texto?', 'Evidencia que ayuda a entender la dificultad', ['Un segundo final de la historia', 'El autor del texto', 'La ventaja inicial sin cambios'], f'La tercera traduce la dificultad en evidencia: {evidence}.'),
        ('¿Qué introduciría el conector «por eso» en este texto?', 'Una acción propuesta ante la dificultad', ['Un hecho sin relación con la evidencia', 'Una cita de la primera oración', 'La fecha exacta del inicio'], f'La evidencia conduce a la propuesta de {plan}.'),
        ('¿Qué hecho justifica más directamente revisar el diseño?', issue, [benefit, plan, 'El texto se escribió en cuatro oraciones'], f'La revisión responde al problema de que {issue}.'),
        ('¿Qué título recoge el sentido de las cuatro oraciones?', f'Una propuesta para ajustar {topic}', [f'Qué objetos contiene {topic}', f'Por qué se eliminó {topic}', f'Quién inventó {topic}'], f'El texto presenta beneficios, dificultades y una propuesta de ajuste para {topic}.'),
    ]
    stem, key, distractors, why = options[i]
    return f'Informe sobre {topic}: «{passage}»\n\n{stem}', key, distractors, why


def table(case, i):
    measure, first, second, first_before, second_before, first_after, second_after, missing = case
    passage = f'Registro de {measure}.\nLugar | Semana 1 | Semana 2\n{first} | {first_before} | {first_after}\n{second} | {second_before} | {second_after}'
    options = [
        ('¿Qué fila muestra la misma cantidad en las dos semanas?', second, [first, 'Ambas filas', 'Ninguna fila'], f'La fila {second} registra {second_before} y {second_after}.'),
        ('¿Cuál enunciado combina bien la información de las dos filas?', f'{first} aumenta y {second} conserva su registro', [f'{second} aumenta y {first} conserva su registro', 'Los dos lugares disminuyen', 'Las dos filas conservan el mismo valor'], f'{first} pasa de {first_before} a {first_after}; {second} sigue en {second_after}.'),
        ('¿Qué título corresponde a las unidades y al periodo de la tabla?', f'{measure.capitalize()} por lugar y semana', [f'{missing.capitalize()} por hora', 'Presupuesto mensual por lugar', 'Opiniones de cada participante'], f'El encabezado nombra {measure} y compara dos semanas por lugar.'),
        ('¿Cuál dato adicional falta para responder una pregunta sobre otra variable del servicio?', missing, ['El dato de la segunda semana', 'El dato de la primera semana', 'El nombre de los dos lugares'], f'La tabla informa {measure}. Para estudiar {missing} hace falta otro registro.'),
        ('¿Cuál es una lectura prudente del cambio observado?', 'Hay un cambio en la primera fila durante el periodo descrito', ['El cambio seguirá para siempre', 'El lugar de la segunda fila causó el cambio', 'Cambiaron todos los lugares de la ciudad'], f'El registro solo prueba lo observado en las dos semanas y los dos lugares descritos.'),
    ]
    stem, key, distractors, why = options[i]
    return f'{passage}\n\n{stem}', key, distractors, why


def critique(case, i):
    author, proposal, evidence, confounder, design = case
    passage = f'Un texto de {author} propone {proposal}. A modo de prueba anota que {evidence}. Otro informe señala que {confounder}.'
    options = [
        ('¿Qué propósito tiene el texto inicial?', f'Persuadir para {proposal}', ['Comparar dos métodos de medición con igual detalle', 'Narrar el origen de una institución', 'Cerrar el debate sin proponer acciones'], f'La recomendación aparece explícitamente en la propuesta de {proposal}.'),
        ('¿Qué dato sugiere una explicación alternativa del resultado?', confounder, [evidence, proposal, 'La extensión del texto inicial'], f'El segundo informe introduce otro factor: {confounder}.'),
        ('¿Qué diseño permitiría evaluar mejor la afirmación?', design, ['Repetir exactamente el eslogan', 'Leer solo el texto de quien vende', 'Medir otra variable sin relación con el resultado'], f'Conviene {design}, porque aborda el factor alternativo.'),
        ('¿Qué aspecto de la fuente conviene tener en cuenta?', 'Su relación con la propuesta que recomienda', ['El número de palabras por oración', 'El color del documento impreso', 'El orden alfabético de los párrafos'], f'La posición de {author} frente a la propuesta es pertinente para interpretar su intención.'),
        ('¿Cuál crítica distingue con más precisión el dato y la conclusión?', 'Se observó un cambio y falta aislar su causa', ['El texto prueba que los cambios simultáneos nunca influyen', 'El dato obliga a aceptar todas las recomendaciones', 'La conclusión se verifica contando palabras'], f'Que {evidence} describe un resultado. El factor alternativo impide asignarle una causa única.'),
    ]
    stem, key, distractors, why = options[i]
    return f'Debate sobre {proposal}: «{passage}»\n\n{stem}', key, distractors, why


def compare(case, i):
    topic, fact, author_a, goal_a, author_b, goal_b, measure = case
    passage = f'En el debate sobre {topic}, ambas fuentes aceptan que {fact}. {author_a} quiere priorizar {goal_a}. {author_b} quiere priorizar {goal_b}.'
    options = [
        ('¿En qué hecho coinciden las fuentes?', fact, [goal_a, goal_b, 'Que todas las personas apoyan la medida'], f'El acuerdo expresado es que {fact}.'),
        (f'¿Qué interés destaca {author_a}?', goal_a, [goal_b, fact, 'Evitar todo seguimiento'], f'El texto asigna de forma explícita a {author_a} el propósito de priorizar {goal_a}.'),
        (f'¿Qué interés destaca {author_b}?', goal_b, [goal_a, fact, 'Cerrar la discusión al público'], f'El texto asigna de forma explícita a {author_b} el propósito de priorizar {goal_b}.'),
        ('¿En qué se diferencian las fuentes a pesar de aceptar el mismo hecho?', 'En los criterios con los que evalúan el cambio', ['En el hecho compartido', 'En el idioma que utilizan', 'En si el debate ocurrió'], f'Una fuente prioriza {goal_a} y la otra, {goal_b}.'),
        ('¿Qué información ayudaría a evaluar el cambio con ambas perspectivas?', measure, ['Solo un anuncio de lanzamiento', 'Recoger opiniones únicamente de un grupo', 'El formato del acta de la reunión'], f'Los datos sobre {measure} permiten examinar los dos intereses expresados.'),
    ]
    stem, key, distractors, why = options[i]
    return f'Lectura de dos fuentes: «{passage}»\n\n{stem}', key, distractors, why


BLOCKS = [
    ('cimentacion', 'comprension', 'Comprensión de avisos', 'Localiza datos, condiciones y destinatarios.', [
        ('lugar', 'Ubica el lugar', 'Distingue la sede del sector o nombre de la actividad.'),
        ('publico', 'Reconoce el público', 'Ubica a quién se dirige el mensaje mediante sus marcas de destinatario.'),
        ('condicion', 'Encuentra el requisito', 'Distingue una condición de entrada de un beneficio posterior.'),
        ('actividad-secundaria', 'Separa las actividades', 'Relaciona cada grupo y jornada con la acción que le corresponde.'),
        ('fecha', 'Lee el calendario del aviso', 'Identifica la fecha de la actividad principal y las fechas complementarias.'),
    ], NOTICES, notice),
    ('cimentacion', 'argumentacion', 'Elementos de un argumento', 'Reconoce una postura, sus pruebas y sus límites.', [
        ('tesis', 'Ubica la propuesta', 'Localiza la acción o posición que el autor quiere defender.'),
        ('dato', 'Identifica el dato de apoyo', 'Distingue una medición o registro de la opinión que intenta respaldar.'),
        ('limite', 'Encuentra la salvedad', 'Busca información sobre cómo se eligieron y qué abarcan los datos.'),
        ('razon', 'Reconoce la razón', 'Usa conectores causales para encontrar la razón declarada por el autor.'),
        ('estructura', 'Ordena un argumento breve', 'Comprueba qué papel cumplen la tesis, la razón, la prueba y la salvedad.'),
    ], OPINIONS, opinion),
    ('relacion', 'estructura-global', 'Estructura global', 'Relaciona conectores, dificultades y decisiones.', [
        ('contraste', 'Interpreta un contraste', 'Identifica qué aspecto de una idea se complementa o cuestiona con la siguiente.'),
        ('evidencia', 'Explica la función de una oración', 'Dentro de un párrafo, ubica qué oración aporta prueba sobre otra.'),
        ('consecuencia', 'Reconoce una consecuencia', 'Localiza la acción que se desprende del problema y su evidencia.'),
        ('problema', 'Relaciona solución y dificultad', 'Comprueba que la propuesta responde al problema descrito.'),
        ('titulo', 'Escoge un título representativo', 'Busca un título que abarque el texto completo y respete sus conclusiones.'),
    ], STRUCTURES, structure),
    ('relacion', 'textos-discontinuos', 'Textos discontinuos', 'Lee filas, encabezados y límites de una tabla.', [
        ('fila', 'Sigue una fila', 'Compara celdas de una misma fila en dos periodos.'),
        ('tendencias', 'Cruza dos filas', 'Resume el cambio de cada fila por separado y después integra los resultados.'),
        ('encabezados', 'Identifica la unidad y el periodo', 'Lee los encabezados antes de describir el tema del registro.'),
        ('ausencias', 'Distingue lo que falta', 'Comprueba si la variable buscada aparece realmente en los datos.'),
        ('alcance', 'Limita una conclusión', 'Restringe la comparación al grupo y tiempo que muestra la tabla.'),
    ], TABLES, table),
    ('maestria', 'nivel-critico', 'Evaluación de argumentos', 'Distingue intención y fuerza de la evidencia.', [
        ('proposito', 'Identifica la intención', 'Interpreta qué conducta busca promover el autor y a quién beneficia.'),
        ('explicacion-alternativa', 'Cuestiona la causa', 'Busca si otro factor explica el resultado junto con la acción propuesta.'),
        ('contraste-valido', 'Escoge mejor evidencia', 'Propón una comparación que mantenga iguales los demás factores relevantes.'),
        ('fuente', 'Interpreta la posición de una fuente', 'Identifica qué relación tiene la fuente con la acción que recomienda.'),
        ('validez', 'Distingue hallazgo y conclusión', 'Separa una observación cuantificable de la causa que alguien le asigna.'),
    ], CRITIQUES, critique),
    ('maestria', 'multifuente', 'Lectura de varias fuentes', 'Integra acuerdos, perspectivas y preguntas pendientes.', [
        ('acuerdo', 'Ubica un acuerdo factual', 'Localiza el hecho que ambas fuentes reconocen antes de comparar sus opiniones.'),
        ('perspectiva-a', 'Explica la primera perspectiva', 'Vincula la primera fuente con el criterio que usa para evaluar el cambio.'),
        ('perspectiva-b', 'Explica la segunda perspectiva', 'Vincula la segunda fuente con su criterio y con quién lo sostiene.'),
        ('desacuerdo', 'Localiza el desacuerdo', 'Distingue diferencias de hechos y diferencias de objetivos.'),
        ('evidencia-nueva', 'Propone evidencia compartida', 'Busca datos que permitan evaluar a la vez las dos preocupaciones.'),
    ], SOURCES, compare),
]


def build():
    return [lesson for block in BLOCKS for lesson in lessons_for_block(*block)]
