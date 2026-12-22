"""Original review lessons for each pair of school grade and ICFES area."""

from authoring import GRADES, LEVELS, question


def contextual_items(cases, prompts, alternatives, strategy):
    """Create three different reading tasks for each of three original scenarios."""
    output = []
    for index, (context, answers) in enumerate(cases):
        for skill, (ask, answer, misconception) in enumerate(zip(prompts, answers, alternatives, strict=True)):
            neighboring = [other[skill] for offset, (_, other) in enumerate(cases) if offset != index]
            output.append((f'{context} {ask}', answer, [*neighboring, misconception],
                           f'La evidencia del caso respalda «{answer}». {strategy}'))
    return output


def number_options(prompt, answer, wrong, explanation, unit=''):
    suffix = f' {unit}' if unit else ''
    return prompt, f'{answer}{suffix}', [f'{value}{suffix}' for value in wrong], explanation


def math_fraction():
    situations = (
        ('Una huerta', 28, 4, 3, 'm²'), ('Una colección', 45, 5, 2, 'libros'),
        ('Una ruta', 72, 8, 5, 'km'), ('Una bolsa', 56, 7, 4, 'fichas'),
        ('Un grupo', 63, 9, 5, 'personas'), ('Una biblioteca', 54, 6, 5, 'cuadernos'),
        ('Una mesa de taller', 48, 6, 4, 'piezas'), ('Una caja de semillas', 81, 9, 7, 'semillas'),
        ('Una jornada', 96, 8, 3, 'minutos'),
    )
    for context, total, parts, chosen, unit in situations:
        piece = total // parts
        correct = piece * chosen
        yield number_options(
            f'{context} registra {total} {unit} en {parts} grupos iguales. ¿Cuánto representan {chosen}/{parts} del total?',
            correct, (piece, correct + piece if chosen + 1 < parts else correct - piece, total),
            f'Cada grupo contiene {total} ÷ {parts} = {piece}. Se toman {chosen}: {piece} × {chosen} = {correct}.', unit,
        )


def math_percentages():
    purchases = ('una camiseta', 'una mochila', 'un cuaderno', 'un kit', 'un libro', 'un termo', 'una gorra', 'un mapa', 'una entrada')
    for index, item in enumerate(purchases):
        price = 25000 + 4000 * index
        rate = (5, 10, 15, 20, 25, 30, 35, 40, 45)[index]
        discount = price * rate // 100
        correct = price - discount
        yield number_options(
            f'El precio de {item} es {price} pesos. ¿Cuánto se paga con un descuento del {rate} %?',
            correct, (discount, price + discount, price - rate),
            f'El descuento es {price} × {rate}/100 = {discount}. Se resta al precio inicial y quedan {correct} pesos.', 'pesos',
        )


def math_linear():
    for rate, fixed, sessions in ((2, 8, 5), (4, 7, 6), (3, 10, 7), (5, 12, 8), (7, 15, 4), (6, 14, 9), (8, 19, 3), (9, 23, 5), (10, 17, 6)):
        correct = fixed + rate * sessions
        yield number_options(
            f'Un taller cobra {fixed} mil pesos de inscripción y {rate} mil por encuentro. ¿Cuánto cuesta asistir a {sessions} encuentros?',
            correct, (rate * sessions, fixed * sessions + rate, fixed),
            f'La inscripción se paga una vez. La expresión es {fixed} + {rate} × {sessions} = {correct}.', 'mil pesos',
        )


def math_diagonal():
    triples = ((3, 4, 5), (5, 12, 13), (8, 15, 17), (7, 24, 25), (9, 12, 15), (12, 16, 20), (15, 20, 25), (20, 21, 29), (18, 24, 30))
    for length, width, diagonal in triples:
        yield number_options(
            f'Una cancha rectangular mide {length} m por {width} m. ¿Cuánto mide su diagonal?',
            diagonal, (length + width, width - length, length * width),
            f'Los lados perpendiculares son los catetos. La diagonal es √({length}² + {width}²) = {diagonal} m.', 'm',
        )


def math_vertex():
    for center, peak in ((3, 12), (5, 18), (4, 14), (6, 20), (2, 11), (7, 24), (8, 35), (9, 40), (10, 50)):
        yield number_options(
            f'En un modelo de rendimiento, R(t) = {peak} − (t − {center})². ¿Para qué valor de t se obtiene el máximo?',
            center, (peak, center + 1, 0),
            f'El cuadrado es mayor o igual que cero. La expresión es máxima cuando t = {center} y el cuadrado vale cero.',
        )


def math_condition():
    for total, group, matches in ((36, 12, 5), (48, 16, 9), (54, 18, 7), (60, 24, 11), (42, 15, 4), (72, 28, 13), (57, 20, 17), (45, 19, 6), (81, 32, 19)):
        yield number_options(
            f'En una encuesta de {total} estudiantes, {group} van en bicicleta y {matches} de quienes van en bicicleta usan la cicloruta. Si se escoge solo entre quienes van en bicicleta, ¿qué fracción usa la cicloruta?',
            f'{matches}/{group}', (f'{matches}/{total}', f'{group}/{total}', f'{group - matches}/{group}'),
            f'La condición restringe el total a {group} ciclistas. De ese grupo, {matches} usan la cicloruta. La fracción es {matches}/{group}.',
        )


MATH = (
    ('fraccion-en-contexto', 'Fracciones de un total', 'Calcula una parte de una cantidad sin confundir fracción y total.',
     'Divide el total por el denominador para hallar una parte. Multiplica esa parte por el numerador para hallar las partes pedidas.',
     'Tres cuartas partes de 20 fichas son 20 ÷ 4 × 3 = 15 fichas.', math_fraction),
    ('descuento-en-pesos', 'Precios después de un descuento', 'Calcula el descuento y distingue cuánto se ahorra y cuánto se paga.',
     'Un porcentaje expresa partes por cien. El descuento se calcula sobre el precio inicial. Para obtener el precio final, réstalo una vez.',
     'Si una entrada cuesta 20.000 pesos y baja 15 %, se descuentan 3.000 pesos y se pagan 17.000 pesos.', math_percentages),
    ('costo-base-y-tasa', 'Costo fijo y tarifa por uso', 'Representa una situación con una expresión lineal e interpreta sus términos.',
     'En una tarifa lineal, el término fijo se paga una sola vez. El término variable multiplica la tarifa por el número de usos.',
     'Para un costo de apertura de 9 mil y 2 mil por clase, 4 clases cuestan 9 + 2 × 4 = 17 mil pesos.', math_linear),
    ('distancia-en-rectangulo', 'Distancias diagonales', 'Resuelve una distancia en una figura rectangular con el teorema de Pitágoras.',
     'La diagonal divide un rectángulo en dos triángulos rectángulos. El cuadrado de la diagonal es la suma de los cuadrados de los lados.',
     'En un rectángulo de 6 m por 8 m, la diagonal mide √(36 + 64) = 10 m.', math_diagonal),
    ('maximo-cuadratico', 'Máximo de una expresión cuadrática', 'Interpreta el vértice de un modelo cuadrático escrito como un cuadrado.',
     'Si el modelo tiene forma a − (t − b)², se obtiene el máximo cuando la parte que se resta es cero. Esto sucede en t = b.',
     'En H(t) = 32 − (t − 4)², la altura máxima es 32 y se alcanza en t = 4.', math_vertex),
    ('probabilidad-condicional', 'Probabilidad dentro de un grupo', 'Calcula una probabilidad condicionada eligiendo el denominador correcto.',
     'Cuando se establece una condición, reduce el universo de casos. Cuenta como favorables solo los casos que también cumplen el evento buscado.',
     'En un curso, 8 estudiantes usan bus y 3 de ellos se bajan en el centro. Dentro del grupo que usa bus, la proporción es 3/8.', math_condition),
)


READING = (
    ('pistas-de-aviso', 'Pistas explícitas en un aviso', 'Identifica el horario, la audiencia y el requisito de un aviso.',
     'Vuelve al fragmento donde aparece cada dato. En un aviso, las palabras de tiempo, el grupo destinatario y las condiciones de entrada cumplen funciones distintas.',
     'En «Taller de mapas para estudiantes. Inicia el lunes a las dos. Presenta el carné», el carné es un requisito y el lunes corresponde al horario.',
     ('¿Cuándo se realiza la actividad?', '¿A quién se dirige el anuncio?', '¿Qué requisito indica?'),
     ('el sábado a las nueve', 'quienes ya terminaron el taller', 'una cuota adicional'),
     (
         ('Aviso del vivero: el miércoles a las tres se hará una visita para familias del barrio. Trae una botella con agua.', ('el miércoles a las tres', 'familias del barrio', 'una botella con agua')),
         ('Aviso del cineclub: el viernes a las cuatro habrá una función para integrantes del coro. Lleva tu carné escolar.', ('el viernes a las cuatro', 'integrantes del coro', 'el carné escolar')),
         ('Aviso del polideportivo: el martes a las diez, los participantes del torneo deben asistir a la charla. Presenta el formulario del equipo.', ('el martes a las diez', 'participantes del torneo', 'el formulario del equipo')),
     )),
    ('inferencia-desde-acciones', 'Inferencias con pistas observables', 'Deriva una inferencia a partir de acciones y detalles del texto.',
     'Una inferencia añade una idea compatible con la información disponible. Separa lo que leíste de lo que se puede deducir razonablemente.',
     'Si una persona trae de vuelta una carpeta que había olvidado, puedes inferir que le interesaba llevarla. El relato necesita otras pistas para explicar por qué.',
     ('¿Qué detalle presenta el texto como hecho?', '¿Qué intención se puede inferir?', '¿Qué pistas ayudan a inferir el propósito del personaje?'),
     ('La persona describió su infancia.', 'organizar una compra', 'una opinión de un personaje ausente'),
     (
         ('Lina dejó la bolsa bajo el escritorio. Cuando oyó que iba a llover, regresó por el paraguas y lo puso encima de sus libros.', ('Lina regresó por un paraguas.', 'proteger sus materiales al salir', 'la noticia sobre la lluvia y el paraguas')),
         ('Mientras su compañero presentaba, Abel tomó nota. Al terminar, revisó en el mapa los dos lugares que su compañero había mencionado.', ('Abel revisó dos lugares en el mapa.', 'comprobar lo que escuchó en la presentación', 'comparar sus apuntes con el mapa nada más terminar')),
         ('Antes de iniciar el cuadro, Sara separó papeles gruesos y delgados. Después pintó una línea de prueba sobre uno de cada tipo.', ('Sara probó ambos tipos de papel.', 'escoger qué material respondía mejor a la pintura', 'aplicar una línea de prueba en los dos tipos de papel')),
     )),
    ('relacion-entre-parrafos', 'Relaciones entre párrafos', 'Explica cómo el segundo párrafo desarrolla una idea del primero.',
     'Identifica el planteamiento inicial y pregunta si lo siguiente lo ejemplifica, lo matiza o lo cuestiona. El conector y el sentido completo ayudan a comprobar la relación.',
     '«La biblioteca amplió su horario. Sin embargo, las rutas de bus conservaron su horario anterior» presenta una dificultad para aprovechar la ampliación.',
     ('¿Qué función tiene la segunda parte?', '¿Qué idea sirve de punto de partida?', '¿Qué conector hace explícita esa relación?'),
     ('repite la primera idea sin desarrollarla', 'se eliminan los servicios del barrio', 'finalmente'),
     (
         ('El comité pidió mejorar el uso de los residuos de la plaza. Por ejemplo, instaló un recipiente para cáscaras y restos de comida.', ('ofrece un ejemplo de la propuesta', 'mejorar el uso de residuos en la plaza', 'por ejemplo')),
         ('El salón tendrá una ventana más ancha. Sin embargo, ese cambio no resolverá el ruido del pasillo.', ('menciona un límite de la mejora', 'ampliar la ventana del salón', 'sin embargo')),
         ('Las ventas del comedor crecieron durante la feria. Por lo tanto, al siguiente evento se destinará más tiempo de atención.', ('expone una consecuencia para un caso futuro', 'crecieron las ventas del comedor durante la feria', 'por lo tanto')),
     )),
    ('cruce-texto-tabla', 'Interpretación de textos y tablas', 'Relaciona el argumento de un texto con el dato comparable de una tabla.',
     'Lee los encabezados y la unidad de la tabla. Evalúa si las cifras citadas responden realmente a la pregunta del texto.',
     'Si una regla pide agua consumida por persona, una tabla de consumo total requiere además el número de personas.',
     ('¿Qué magnitud debe compararse?', '¿Qué grupo se ajusta al criterio según las cifras?', '¿Qué dato adicional aparece, pero no decide la elección?'),
     ('el costo total expresado en pesos', 'ambos grupos sin diferencia', 'la antigüedad del edificio'),
     (
         ('Se prefiere la sala con menor ruido. Tabla: Sala Norte, 65 dB de ruido y 15 sillas. Sala Sur, 54 dB y 20 sillas.', ('el nivel de ruido en decibelios', 'Sala Sur', 'la cantidad de sillas')),
         ('El festival prioriza el taller con mayor participación. Tabla: Danza, 24 asistentes y 1 hora. Pintura, 18 asistentes y 2 horas.', ('la cantidad de asistentes', 'Danza', 'la duración de los talleres')),
         ('El centro elige el recorrido más corto. Tabla: Camino 1, 3 km y 16 árboles. Camino 2, 5 km y 24 árboles.', ('la distancia en kilómetros', 'Camino 1', 'el número de árboles')),
     )),
    ('supuestos-del-argumento', 'Supuestos y alternativas', 'Explica qué supone una conclusión e identifica una explicación alternativa.',
     'Un argumento puede partir de una observación y atribuirle una causa. Busca el supuesto que conecta las dos y contrasta otros factores que cambiaron a la vez.',
     'Que aumenten las visitas después de poner un cartel no prueba su efecto si el día del anuncio también cambió el precio de entrada.',
     ('¿Cuál es la conclusión que se discute?', '¿Qué hecho permite una explicación alternativa?', '¿Qué comparación serviría para examinar mejor la conclusión?'),
     ('que se debe cambiar a otra ciudad', 'la observación ya contiene todos los datos', 'decidir según una sola opinión'),
     (
         ('Un parque instaló luces y recibió más visitantes. La semana del cambio también comenzó una feria de comida. El informe atribuye todo el aumento de visitas a las luces.', ('la iluminación explica todo el aumento de visitas', 'empezó una feria de comida esa semana', 'medir visitas con iluminación similar en días con feria y sin feria')),
         ('Una revista cambió su portada y vendió más. Esa edición incluyó el calendario de matrículas. La autora dice que solo la portada causó el aumento.', ('solo la nueva portada mejoró las ventas', 'la edición incluyó un calendario de matrículas', 'comparar ventas de ediciones con el mismo contenido y distintas portadas')),
         ('Tras abrir una zona de estudio subieron las entradas. En esa fecha se extendió el horario de la biblioteca. El texto atribuye el aumento únicamente a la zona nueva.', ('la única causa del aumento fue la zona de estudio', 'se extendió el horario de la biblioteca', 'examinar el uso de la zona en horarios iguales a los anteriores')),
     )),
    ('verificacion-entre-fuentes', 'Verificación de conclusiones entre fuentes', 'Contrasta el alcance de varias fuentes antes de aceptar una conclusión general.',
     'Verifica que las fuentes midan lo mismo y cubran períodos comparables. Los datos pueden ser ciertos y aun así insuficientes para respaldar una conclusión general.',
     'Un registro de viajes en fin de semana y otro de viajes entre semana describen grupos distintos. Compararlos sin reconocer esa diferencia puede llevar a un juicio impreciso.',
     ('¿Cuál es la diferencia central entre las fuentes?', '¿Qué conclusión exige más información?', '¿Qué información resolvería mejor la comparación?'),
     ('se desconoce por completo el tema de ambas', 'que los documentos abordan asuntos diferentes', 'el color de las páginas publicadas'),
     (
         ('El registro A cuenta préstamos presenciales entre semana. El informe B incluye préstamos digitales y presenciales los sábados. Un artículo afirma que los sábados llega más gente.', ('el periodo y los canales incluidos en el conteo', 'los sábados llega más gente en persona', 'préstamos presenciales y visitas medidas con los mismos criterios en ambos periodos')),
         ('Una encuesta invitó a quienes ya iban en bicicleta. Otra consultó a todo un curso sin preguntar su modo de transporte. Un titular sostiene que todos esperan usar una cicloruta.', ('cómo se seleccionaron y describieron los grupos consultados', 'todo el estudiantado espera usar la cicloruta', 'una muestra representativa y una pregunta que mida intención de uso')),
         ('Un reporte registra viviendas atendidas por mes. Otro cuenta llamadas respondidas por semana. Un boletín usa esas cifras para afirmar que se amplió la cobertura mensual.', ('la unidad medida y el periodo de seguimiento', 'la cobertura mensual por vivienda aumentó', 'el número mensual de viviendas atendidas antes y después con la misma definición')),
     )),
)


ENGLISH = (
    ('classroom-routines', 'Classroom routines', 'Ubica días, actividades y lugares en mensajes cortos.',
     'Para leer un horario, busca primero el día o la hora. Luego une ese dato con la actividad y el lugar de la misma oración.',
     '“Art starts at nine in Room 3” indica la materia, su hora de inicio y dónde se realiza.',
     ('When does the activity start?', 'What activity is planned?', 'Where does it take place?'),
     ('at seven in the evening', 'a tennis match', 'at the train station'),
     (
         ('The school reading group starts at ten on Monday in the library.', ('at ten on Monday', 'a reading group', 'in the library')),
         ('A cooking class starts at three on Wednesday in the school kitchen.', ('at three on Wednesday', 'a cooking class', 'in the school kitchen')),
         ('The photography workshop starts at one on Friday in Room 12.', ('at one on Friday', 'a photography workshop', 'in Room 12')),
     )),
    ('community-notices', 'Public notices', 'Interpreta permisos, condiciones y lugares en avisos de servicios comunitarios.',
     'Las expresiones with, only y before indican condiciones y límites. Identifica la acción que el aviso le permite realizar a una persona.',
     '“Return the cards before five at the main desk” indica una hora límite y un punto de entrega.',
     ('Who may use the service?', 'What must the visitor bring or show?', 'Where should the visitor go?'),
     ('everyone who walks past', 'a printed bus map', 'to the stadium'),
     (
         ('Community pool: registered members can collect a lane pass. Show your club card at the front desk.', ('registered members', 'a club card', 'to the front desk')),
         ('Science club: students in the workshop can borrow a microscope. Bring your signed form to the lab office.', ('students in the workshop', 'a signed form', 'to the lab office')),
         ('Garden fair: school volunteers can pick up seedlings. Show an event ticket at Gate 2.', ('school volunteers', 'an event ticket', 'to Gate 2')),
     )),
    ('changes-and-reasons', 'Changes and reasons', 'Relaciona una modificación de planes con su causa y la acción posterior.',
     'Because suele introducir la causa. Expresiones como moved to o rescheduled for señalan la nueva fecha, hora o lugar.',
     '“Because the hall is closed, the meeting moved to Tuesday” explica qué pasó y por qué.',
     ('Why did the plan change?', 'What is the new arrangement?', 'What does the notice ask people to do?'),
     ('nobody has read the notice', 'leave the activity entirely', 'call the nearest hospital'),
     (
         ('The afternoon class will meet in Room 2 because the projector in Room 7 is broken. Please tell your partner about the change.', ('the projector in Room 7 is broken', 'meet in Room 2', 'tell their partner')),
         ('Saturday’s race will start at eleven because the road is reserved for deliveries earlier in the morning. Bring your race number.', ('the road is reserved for deliveries early', 'start at eleven', 'bring their race number')),
         ('The group will visit the museum on Thursday because the guide is absent on Tuesday. Check your email to confirm.', ('the guide is absent on Tuesday', 'visit the museum on Thursday', 'check their email')),
     )),
    ('paired-invitations', 'Comparing two invitations', 'Compara requisitos y horarios de dos opciones con un criterio concreto.',
     'Subraya lo que busca la persona. Compara por separado costo, hora y disponibilidad para comprobar cuál opción cumple el criterio.',
     'Si una persona solo puede asistir después de las cuatro y hay funciones a las tres y a las cinco, las cinco cumplen el criterio.',
     ('Which activity fits the person’s stated goal?', 'Which detail supports that choice?', 'What limitation does the other activity have for this person?'),
     ('a visit to another town', 'both open at midnight', 'it has no name'),
     (
         ('Sam needs a free activity. The library tour is free. The music show costs twelve pesos.', ('the library tour', 'the library tour is free', 'the music show costs money')),
         ('Jo can start only after 5 p.m. The drawing workshop starts at 4 p.m. The film starts at 6 p.m.', ('the film', 'the film starts at 6 p.m.', 'the drawing workshop starts too early')),
         ('Kim needs an indoor activity. The seed exchange takes place in the park. The recipe club meets in the school kitchen.', ('the recipe club', 'the recipe club takes place inside the school kitchen', 'the seed exchange is outdoors')),
     )),
    ('claim-and-evidence', 'Claims and evidence', 'Distingue la postura de una persona de la evidencia que usa para defenderla.',
     'En un correo de opinión, separa la acción que propone la persona del dato que presenta para respaldarla.',
     '“The club should meet later. Twelve members have class until four.” La primera oración propone y la segunda aporta evidencia.',
     ('What action does the writer recommend?', 'Which fact does the writer use as support?', 'What purpose does the message serve?'),
     ('cancel all school activities', 'the writer is famous', 'ask readers to learn a new language'),
     (
         ('The cafeteria should open a second line. On Monday, forty students waited more than ten minutes. I am writing to request faster lunch service.', ('open a second cafeteria line', 'forty students waited more than ten minutes', 'request faster lunch service')),
         ('The bus stop needs a shelter. Riders stood in the rain twice this week. This message asks the transport team to improve the waiting area.', ('build a shelter at the bus stop', 'riders stood in the rain twice', 'ask for a better waiting area')),
         ('The club should add a quiet room. Three pairs could not hear their partners during the meeting. I am asking for a place to work in pairs.', ('add a quiet room', 'three pairs could not hear their partners', 'ask for a place to work in pairs')),
     )),
    ('careful-inference', 'Reading a qualified conclusion', 'Evalúa conclusiones con límites y cautelas expresadas en inglés.',
     'Expresiones como only, during y reported delimitan la información. Busca una conclusión que conserve esos límites.',
     '“Only evening visitors were surveyed” indica a quién cubre la encuesta. Una conclusión general sobre todas las visitas requiere más datos.',
     ('What did the report actually measure?', 'Which group or period is missing?', 'Which conclusion stays within the evidence?'),
     ('every person in the city', 'the study already covers all cases', 'the findings apply everywhere without exceptions'),
     (
         ('A library asked only evening visitors who used the new book return. Nine said it was easy. The library did not interview morning visitors.', ('answers from users of the new book return in the evening', 'morning visitors', 'some evening users found the new return easy')),
         ('A market recorded sales during the first hour on Sundays. Fruit sales rose that hour. It did not collect records later in the day.', ('sales during the first hour on Sundays', 'the rest of the day', 'fruit sales rose in the measured Sunday hour')),
         ('A school tested one quiet reading area with one class. The class reported fewer interruptions. The school did not test other classes.', ('interruptions reported by the one participating class', 'the other classes', 'the participating class reported fewer interruptions')),
     )),
)


SCIENCE = (
    ('organismo-entorno', 'Seres vivos y condiciones del entorno', 'Relaciona una necesidad del organismo con una característica de su ambiente.',
     'El ambiente aporta recursos y plantea condiciones. Distingue lo que el organismo necesita de los rasgos que le ayudan a obtenerlo.',
     'Una raíz absorbe agua de la tierra. Un suelo húmedo facilita que la planta encuentre ese recurso.',
     ('¿Qué condición del ambiente aporta el recurso?', '¿Qué acción o rasgo ayuda al organismo?', '¿Qué prueba permitiría comprobar esa relación?'),
     ('la distancia a la Luna', 'cambiar su especie de un día para otro', 'mirar un dibujo sin observar condiciones'),
     (
         ('Una planta de huerta crece con suficiente luz. Sus hojas orientadas hacia la ventana reciben más luz durante el día.', ('una ventana iluminada', 'orientar las hojas hacia la ventana', 'comparar plantas con igual riego y distinta luz')),
         ('Un ave de jardín toma agua en un recipiente poco hondo. Se posa en el borde para alcanzarla sin sumergirse.', ('un recipiente con agua accesible', 'posarse en el borde para beber', 'comparar visitas a recipientes de distinta profundidad')),
         ('Una lombriz permanece bajo hojas húmedas, donde encuentra humedad y material orgánico.', ('una capa de hojas húmedas', 'permanecer bajo la cubierta de hojas', 'comparar refugios con distinta humedad en condiciones similares')),
     )),
    ('movimiento-desde-registros', 'Descripción del movimiento', 'Compara distancias recorridas en intervalos iguales para describir el movimiento.',
     'Con tiempos iguales, una distancia recorrida mayor implica mayor rapidez media. Para hallar distancias de cada periodo, resta los valores acumulados.',
     'Si a los dos minutos hay 7 m registrados y a los cuatro hay 17 m, durante el intervalo de 2 a 4 min se recorrieron 10 m.',
     ('¿En qué intervalo se recorrió la mayor distancia?', '¿Qué distancia se recorrió en el intervalo de mayor avance?', '¿Qué descripción coincide con todas las distancias de cada intervalo?'),
     ('en un intervalo anterior al inicio del registro', 'trece metros recorridos en un segundo', 'el objeto no cambió de posición'),
     (
         ('Un carrito marca 0 m en el segundo 0, 3 m en el segundo 1, 11 m en el segundo 2 y 13 m en el segundo 3.', ('del segundo al tercer registro', 'ocho metros recorridos en ese segundo', 'avance por intervalo de 3 m, 8 m y 2 m')),
         ('Una bicicleta suma 0 m, 12 m, 17 m y 26 m en cuatro registros separados por un segundo.', ('del primer al segundo registro', 'doce metros recorridos en ese segundo', 'avance por intervalo de 12 m, 5 m y 9 m')),
         ('Un tren de juguete suma 0 m, 2 m, 5 m y 15 m en cuatro registros separados por un segundo.', ('del tercer al cuarto registro', 'diez metros recorridos durante el último segundo', 'avance por intervalo de 2 m, 3 m y 10 m')),
     )),
    ('materia-por-tamano', 'Separación de mezclas', 'Elige una técnica de separación según las propiedades de la mezcla.',
     'Para separar una mezcla, compara propiedades como tamaño, densidad o solubilidad. Cada método funciona por una diferencia concreta.',
     'Un tamiz deja pasar partículas pequeñas y retiene las que superan el tamaño de su malla.',
     ('¿Qué técnica aprovecha la diferencia descrita?', '¿Cuál propiedad distingue a los componentes en la prueba?', '¿Qué fracción debería observarse después del proceso?'),
     ('cortar el recipiente a la mitad', 'el color del fondo de la mesa', 'un cambio de color en el recipiente'),
     (
         ('Una mezcla seca contiene piedras de más de diez milímetros y arena fina. La malla tiene orificios de cinco milímetros.', ('pasar la mezcla por la malla', 'el tamaño de las partículas', 'las piedras quedan sobre la malla')),
         ('En un frasco se forman dos capas inmiscibles: aceite arriba y agua abajo. El frasco no se agita.', ('retirar con cuidado la capa superior', 'la densidad de los dos líquidos', 'el agua permanece en el fondo')),
         ('Se disolvió sal en agua y se busca conservar la sal. El agua puede cambiar a vapor y salir del recipiente.', ('dejar que el agua se evapore', 'la facilidad de evaporación de cada componente', 'la sal queda en el recipiente')),
     )),
    ('transferencia-de-calor', 'Transferencia de energía térmica', 'Relaciona un cambio de temperatura con el mecanismo de transferencia descrito.',
     'La conducción implica contacto, la convección ocurre por movimiento de un fluido y la radiación transporta energía sin necesitar contacto directo.',
     'Al poner un cucharón de metal en agua caliente, su mango se calienta por conducción a través del metal.',
     ('¿Qué mecanismo explica mejor el cambio descrito?', '¿Qué detalle permite identificarlo?', '¿Qué ajuste pondría a prueba esa explicación?'),
     ('una reacción descrita como cambio de especie', 'la fecha del calendario', 'cambiar simultáneamente todos los materiales'),
     (
         ('Una barra de metal se calienta por un extremo y, un tiempo después, sube la temperatura del otro extremo.', ('conducción', 'el calor avanza a través de la barra sólida', 'comparar dos barras de distinto material con igual longitud')),
         ('En agua calentada suavemente desde abajo, el agua cálida sube y el agua fría baja.', ('convección', 'el agua transporta energía al moverse', 'observar el movimiento con un trazador adecuado')),
         ('Un termómetro se calienta al recibir luz de una lámpara separada, aunque no la toca.', ('radiación', 'la luz alcanza el termómetro a distancia', 'interponer una pantalla que bloquee la luz')),
     )),
    ('mezclas-y-concentracion', 'Concentración y volumen', 'Interpreta cómo cambia una concentración al variar soluto y volumen.',
     'Una concentración puede expresarse como cantidad de soluto por volumen. Si conservas el soluto y aumentas el volumen, baja esa razón.',
     'Diez gramos de azúcar en medio litro equivalen a 20 g/L. Si el volumen sube a un litro con la misma cantidad total, quedan 10 g/L.',
     ('¿Qué le sucede a la concentración?', '¿Qué cantidad se mantiene fija?', '¿Qué comparación numérica justifica la respuesta?'),
     ('permanece indeterminada aunque se conocen ambas cantidades', 'la temperatura del salón', 'sumar todo sin atender las unidades'),
     (
         ('Una muestra conserva 12 g de azúcar. Pasa de 1 L a 2 L porque se agrega agua.', ('se reduce a la mitad', 'la masa total de azúcar', '12 g/L al comienzo y 6 g/L al final')),
         ('En 1 L de solución se aumenta la sal de 4 g a 12 g, manteniendo el volumen final.', ('se triplica', 'el volumen final de la mezcla', '4 g/L al comienzo y 12 g/L al final')),
         ('Dos vasos contienen 3 g en 1 L y 9 g en 3 L de la misma sustancia.', ('es igual en los dos vasos', 'la razón entre masa y volumen', '3 g/L en el primer vaso y 3 g/L en el segundo')),
     )),
    ('energia-util-y-disipada', 'Energía útil y eficiencia', 'Compara la fracción de energía útil disponible en dos sistemas.',
     'Una eficiencia mayor implica una fracción útil mayor para los límites del sistema analizado. La energía que no sale en la forma deseada puede transferirse de otras maneras.',
     'Si se entregan 100 J y se aprovechan 60 J, la eficiencia es 60/100, o 60 %.',
     ('¿Cuál alternativa tiene mayor eficiencia?', '¿Qué par de fracciones compara los resultados útiles en el orden dado?', '¿Cuántos J útiles produciría la primera alternativa si tuviera la eficiencia de la segunda y mantuviera su entrada?'),
     ('las dos alternativas tienen la misma eficiencia', 'sumar las entradas de ambas alternativas', '100 J'),
     (
         ('La máquina A toma 100 J y produce 40 J útiles. La B toma 200 J y produce 120 J útiles.', ('la máquina B', '40/100 frente a 120/200', '60 J')),
         ('El sistema M aprovecha 36 J de 60 J. El sistema N aprovecha 45 J de 100 J.', ('el sistema M', '36/60 frente a 45/100', '27 J')),
         ('La prueba X recupera 72 J de 120 J. La prueba Y recupera 63 J de 90 J.', ('la prueba Y', '72/120 frente a 63/90', '84 J')),
     )),
)


SOCIAL = (
    ('barreras-y-diseno', 'Barreras de acceso a servicios', 'Relaciona una barrera observable con una propuesta concreta y su indicador.',
     'Describe a quién afecta una condición de servicio. Un indicador permite evaluar si el ajuste que propones cambia el acceso de ese grupo.',
     'Si una franja de atención coincide con el horario escolar, se puede probar una franja adicional y medir cuántos estudiantes acuden.',
     ('¿Cuál es la barrera principal descrita?', '¿Qué medida atiende directamente esa barrera?', '¿Qué indicador mostraría si el ajuste llegó al grupo afectado?'),
     ('faltan datos sobre el clima de otra ciudad', 'cambiar el nombre de la entidad', 'número total de sillas disponibles'),
     (
         ('El curso de fotografía se inscribe solo en una oficina lejana. Las familias sin transporte manifiestan dificultades para llegar.', ('la distancia hasta la oficina', 'abrir un punto de inscripción en el barrio o por teléfono', 'inscripciones de las familias que antes tenían dificultades para llegar')),
         ('Un taller de biblioteca se dicta mientras quienes quieren asistir están en clase.', ('el cruce con el horario escolar', 'ofrecer el taller fuera del horario de clase', 'asistencia de estudiantes antes y después del cambio')),
         ('La feria indica sus puestos solo con carteles impresos pequeños. Algunas personas no alcanzan a leerlos.', ('el tamaño insuficiente de los avisos', 'ofrecer avisos con letra grande y orientación oral', 'personas del grupo que pueden ubicar el puesto buscado')),
     )),
    ('mapas-y-recorridos', 'Ubicación en un plano', 'Usa referencias y direcciones para interpretar un trayecto comunitario.',
     'Empieza por el punto conocido y sigue cada instrucción en orden. Los nombres de los lugares constituyen referencias independientes de la escala.',
     'Si la escuela está al norte de la plaza y el parque al este de la escuela, la ruta pasa primero hacia el norte y luego hacia el este.',
     ('¿Cuál es el primer lugar intermedio?', '¿En qué dirección va el último tramo?', '¿Qué lugar queda como destino?'),
     ('la terminal de autobuses', 'hacia el sureste', 'la sede de un periódico'),
     (
         ('El plano indica: desde la casa comunal, camina al norte a la plaza. Desde la plaza, ve hacia el este al museo.', ('la plaza', 'hacia el este', 'el museo')),
         ('El plano indica: desde el mercado, camina al este al puente. Desde el puente, ve hacia el sur a la escuela.', ('el puente', 'hacia el sur', 'la escuela')),
         ('El plano indica: desde el teatro, camina al sur a la biblioteca. Desde la biblioteca, ve hacia el oeste a la huerta.', ('la biblioteca', 'hacia el oeste', 'la huerta')),
     )),
    ('participacion-en-acuerdos', 'Participación en acuerdos comunitarios', 'Identifica quién se beneficia, quién asume costos y qué acuerdo atiende intereses compartidos.',
     'Un acuerdo puede incorporar más de un interés si el grupo conoce a las personas afectadas y especifica cómo utilizará el recurso.',
     'Al compartir un salón, un horario que separe ensayo y estudio responde a dos usos, siempre que se haya consultado a ambos grupos.',
     ('¿Qué interés sostiene el primer grupo?', '¿Qué interés plantea el segundo grupo?', '¿Qué acuerdo atendería los dos intereses señalados?'),
     ('pagar por servicios que nadie usa', 'conservar la situación sin cambios', 'resolver sin consultar ni comprometer horarios'),
     (
         ('En la cancha, un grupo quiere entrenar fútbol. Al grupo de baile le interesa disponer de una franja cada semana.', ('tener tiempo de entrenamiento', 'tener una franja para bailar', 'reservar horarios diferentes para cada actividad')),
         ('En el salón, las familias quieren hacer reuniones. El grupo de lectura pide silencio al final de la tarde.', ('celebrar reuniones comunitarias', 'tener un periodo tranquilo para leer', 'programar reuniones fuera del periodo de lectura')),
         ('En el mercado, los productores quieren descargar cerca. El grupo de ciclistas necesita un paso despejado.', ('descargar productos cerca de los puestos', 'circular por un paso despejado', 'delimitar zonas de descarga y mantener libre el paso')),
     )),
    ('fuentes-en-el-tiempo', 'Fuentes de un cambio social', 'Sitúa fuentes de distintas fechas y explica qué se puede deducir de ellas.',
     'Ordena las fuentes antes de comparar. Averigua quién produjo cada una, qué quería registrar y qué cambio se observa entre las fechas.',
     'Si un acta de marzo aprueba un puente y una foto de octubre lo muestra en uso, las dos pruebas documentan momentos distintos de un mismo proyecto.',
     ('¿Qué sucedió primero?', '¿Qué muestra el segundo documento?', '¿Qué información completaría la reconstrucción?'),
     ('se publicaron los dos documentos el mismo día', 'que el primer hecho nunca ocurrió', 'el orden alfabético de los títulos'),
     (
         ('Un acta anterior aprueba ampliar el teatro. La fotografía del año siguiente muestra un muro nuevo y espectadores entrando.', ('la aprobación de la ampliación', 'que el teatro renovado recibía espectadores', 'los registros de inicio y cierre de la obra')),
         ('Una carta anuncia el comienzo del comedor comunal. Un libro de cuentas del año siguiente registra compras y raciones.', ('el anuncio de apertura', 'que el comedor registraba compras y raciones', 'el testimonio de quienes organizaron el primer servicio')),
         ('Un mapa antiguo señala un camino de tierra. Un aviso posterior establece el horario del bus que usará la vía pavimentada.', ('la aparición del camino de tierra en el mapa', 'que se anunciaba un servicio de bus en la vía pavimentada', 'las fechas de pavimentación y de inicio del servicio')),
     )),
    ('costos-y-beneficios', 'Costos y beneficios de un cambio público', 'Compara beneficios y costos en dimensiones diferentes de un cambio colectivo.',
     'Una decisión puede mejorar un indicador y empeorar otro. Distingue quién recibe el beneficio, quién incurre en el costo y qué evidencia compara ambos.',
     'Una vía más rápida puede reducir tiempos de viaje y aumentar ruido cerca de una escuela. Se necesitan cifras de ambas variables.',
     ('¿Qué beneficio se espera?', '¿Qué costo podría aparecer?', '¿Qué información sirve para evaluar el cambio?'),
     ('la desaparición de todas las opciones de transporte', 'el nombre del departamento cambia', 'la cantidad de letras del anuncio'),
     (
         ('Un carril rápido reduce el tiempo de transporte, pero pasa junto a una escuela y puede elevar el ruido durante clases.', ('menor tiempo de viaje', 'más ruido junto a la escuela', 'tiempos de viaje y niveles de ruido antes y después')),
         ('Un estacionamiento nuevo aumenta el espacio para bicicletas, pero ocupa parte de la zona sombreada que usan las familias.', ('más espacio para bicicletas', 'menos espacio de sombra para familias', 'uso del estacionamiento y uso familiar de las áreas de sombra')),
         ('Una feria nocturna permite vender a más personas, pero el montaje limita unas horas el paso peatonal.', ('más oportunidades de venta', 'restricciones temporales para caminar por el sector', 'ventas y tiempos de acceso peatonal durante varios días comparables')),
     )),
    ('datos-y-representatividad', 'Datos y representatividad', 'Evalúa si una fuente permite generalizar una conclusión sobre una población.',
     'Una muestra sirve para una conclusión general si define a quién representa y cubre grupos pertinentes. Pregunta qué personas quedaron fuera.',
     'Una consulta difundida únicamente a un equipo deportivo evidencia opiniones de quienes la contestaron. Una encuesta para todo el colegio necesita otros grupos.',
     ('¿Qué grupo sí está presente en la evidencia?', '¿Qué grupo relevante quedó por fuera?', '¿Qué ajuste mejoraría la base para una conclusión general?'),
     ('cualquier persona del departamento', 'no falta ningún grupo porque toda encuesta es universal', 'publicar el mismo enlace otra vez en el mismo grupo'),
     (
         ('Un informe sobre movilidad escolar consulta solo a quienes llegan a pie. Con esa información afirma que todo el colegio prefiere caminos peatonales.', ('estudiantes que llegan a pie', 'quienes usan otros medios de transporte', 'consultar una muestra que represente los diferentes medios')),
         ('Para decidir el horario del mercado, una encuesta recoge respuestas solo de los vendedores que abren de madrugada.', ('vendedores que abren de madrugada', 'vendedores que trabajan en otros horarios y clientes afectados', 'consultar a vendedores de ambos turnos y a clientes de horarios variados')),
         ('Un sondeo sobre uso de la biblioteca entrevista solo a visitantes del sábado durante una actividad especial.', ('visitantes del sábado durante la actividad', 'visitantes de otros días y quienes no asisten a eventos', 'recoger datos de diferentes días con y sin actividades especiales')),
     )),
)


TEXT_BANKS = {
    'lectura-critica': READING,
    'ciencias-naturales': SCIENCE,
    'sociales-ciudadanas': SOCIAL,
    'ingles': ENGLISH,
}


# These small, declarative examples use the native renderers in both clients.
VISUALS = {
    'fraccion-en-contexto': [
        {'id': 'cuatro-grupos', 'type': 'formula', 'tex': r'\frac{3}{4}\times 20=3\times 5=15',
         'spoken': 'Tres cuartas partes de veinte son tres grupos de cinco, es decir, quince.'},
    ],
    'descuento-en-pesos': [
        {'id': 'comparar-descuentos', 'type': 'table', 'caption': 'Precio inicial de 20.000 pesos',
         'headers': ['Descuento', 'Ahorro', 'Pago final'],
         'rows': [['5 %', '$1.000', '$19.000'], ['15 %', '$3.000', '$17.000'], ['25 %', '$5.000', '$15.000']]},
    ],
    'costo-base-y-tasa': [
        {'id': 'tarifa', 'type': 'chart', 'kind': 'line', 'title': 'Inscripción y clases',
         'xLabel': 'Clases', 'yLabel': 'Miles de pesos', 'labels': ['0', '1', '2', '3', '4'],
         'series': [{'name': 'Costo', 'values': [9, 11, 13, 15, 17]}],
         'description': 'Inscribirse cuesta 9 mil pesos. Cada clase suma 2 mil al total.'},
    ],
    'distancia-en-rectangulo': [
        {'id': 'diagonal', 'type': 'diagram', 'title': 'La diagonal de un rectángulo', 'width': 280, 'height': 196,
         'description': 'Un rectángulo de ocho por seis metros con una diagonal de diez metros.',
         'caption': 'La diagonal es la hipotenusa de los dos triángulos rectángulos.',
         'primitives': [
             {'kind': 'polygon', 'tone': 'blue', 'points': [[42, 16], [242, 16], [242, 166], [42, 166]], 'filled': True},
             {'kind': 'line', 'tone': 'orange', 'from': [42, 166], 'to': [242, 16], 'dashed': False},
             {'kind': 'label', 'tone': 'blue', 'at': [142, 183], 'text': '8 m', 'align': 'center'},
             {'kind': 'label', 'tone': 'blue', 'at': [34, 91], 'text': '6 m', 'align': 'end'},
             {'kind': 'label', 'tone': 'orange', 'at': [116, 77], 'text': '10 m', 'align': 'center'},
         ]},
    ],
    'maximo-cuadratico': [
        {'id': 'valores-altura', 'type': 'chart', 'kind': 'line', 'title': 'Altura alrededor del máximo',
         'xLabel': 'Tiempo (t)', 'yLabel': 'Altura H(t)', 'labels': ['1', '2', '3', '4', '5', '6', '7'],
         'series': [{'name': 'Altura', 'values': [23, 28, 31, 32, 31, 28, 23]}],
         'description': 'Los valores a igual distancia de t = 4 coinciden. El máximo es 32.'},
    ],
    'probabilidad-condicional': [
        {'id': 'grupo-de-referencia', 'type': 'formula',
         'tex': r'P(\text{centro}\mid\text{bus})=\frac{3}{8}',
         'spoken': 'La probabilidad de bajar en el centro entre quienes van en bus es tres octavos.'},
    ],
    'movimiento-desde-registros': [
        {'id': 'registro-distancia', 'type': 'chart', 'kind': 'line', 'title': 'Distancia acumulada',
         'xLabel': 'Tiempo (min)', 'yLabel': 'Distancia (m)', 'labels': ['0', '2', '4'],
         'series': [{'name': 'Trayecto', 'values': [0, 7, 17]}],
         'description': 'En los primeros dos minutos se recorren siete metros. En los dos siguientes se recorren diez.'},
    ],
    'cruce-texto-tabla': [
        {'id': 'litros-por-persona', 'type': 'table', 'caption': 'Consumo diario de agua en dos hogares',
         'headers': ['Hogar', 'Litros', 'Personas', 'Litros por persona'],
         'rows': [['A', '300', '3', '100'], ['B', '400', '5', '80']]},
    ],
    'mapas-y-recorridos': [
        {'id': 'plano', 'type': 'diagram', 'title': 'De la plaza al parque', 'width': 280, 'height': 166,
         'description': 'Desde la plaza se avanza al norte hasta la escuela y al este hasta el parque.',
         'caption': 'El norte está arriba y el este a la derecha.',
         'primitives': [
             {'kind': 'line', 'tone': 'blue', 'from': [56, 130], 'to': [56, 42], 'dashed': True},
             {'kind': 'line', 'tone': 'orange', 'from': [56, 42], 'to': [218, 42], 'dashed': True},
             *[{'kind': 'point', 'tone': 'blue', 'at': point} for point in [[56, 130], [56, 42], [218, 42]]],
             *[{'kind': 'label', 'tone': 'blue', 'at': point, 'text': label, 'align': 'center'}
               for point, label in [([56, 150], 'Plaza'), ([56, 22], 'Escuela'), ([218, 22], 'Parque')]],
         ]},
    ],
    'classroom-routines': [
        {'id': 'timetable', 'type': 'table', 'caption': 'School timetable',
         'headers': ['Class', 'Time', 'Room'], 'rows': [['Art', '9:00', '3'], ['Geography', '10:00', '5']]},
    ],
}


def build(area):
    topics = MATH if area == 'matematicas' else TEXT_BANKS[area]
    result = {}
    for grade, (slug, title, objective, explanation, example, *material) in zip(GRADES, topics, strict=True):
        if area == 'matematicas':
            exercises = material[0]()
        else:
            prompts, alternatives, cases = material
            exercises = contextual_items(cases, prompts, alternatives, explanation)
        lessons_questions = []
        for index, (prompt, answer, wrong, reason) in enumerate(exercises):
            skill = index % len(LEVELS)
            lessons_questions.append(question(prompt, answer, wrong, reason,
                                             f'{area}-grado-{grade}-{slug}-{skill + 1}', LEVELS[skill]))
        result[grade] = {'id': f'grado-{grade}-{slug}', 'title': title, 'objective': objective,
                         'explanation': explanation, 'example': example, 'questions': lessons_questions,
                         'visuals': VISUALS.get(slug, [])}
    return result
