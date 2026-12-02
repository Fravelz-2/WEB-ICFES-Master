"""Original local scenarios for Pensamiento social and Competencias ciudadanas."""

from authoring import lessons_for_block


CIVIC = [
    ('La biblioteca anuncia un taller de restauración de libros', 'abrir la inscripción a toda persona del barrio', 'solo se admiten solicitudes por correo electrónico', 'recibir inscripciones en la sede y por correo', 'el aviso y los registros de inscripción por canal', 'comparar cuántas personas antes excluidas logran inscribirse'),
    ('Un colegio asigna cupos para su club de danza', 'aplicar a todo el grupo el mismo orden de prioridad publicado', 'algunos cupos se asignaron antes de abrir el formulario', 'revisar reservas y aplicar el orden anunciado a todas las solicitudes', 'la hora de apertura, las solicitudes y el registro de cupos', 'verificar que las nuevas asignaciones respetan la secuencia publicada'),
    ('Una casa cultural invita a elegir el horario de ensayo', 'recoger opinión de usuarios de todos los turnos', 'la única reunión coincide con el turno nocturno de varios usuarios', 'habilitar una segunda reunión y recibir aportes por escrito', 'los turnos de los usuarios y el horario de consulta', 'contar cuántos turnos quedan representados en la consulta'),
    ('En una cancha cubierta se entrega un reglamento de uso', 'permitir que visitantes nuevos conozcan las reglas antes de jugar', 'las reglas se publicaron en letra pequeña lejos de la entrada', 'ubicar un aviso legible en la entrada y ofrecer copia accesible', 'la ubicación, tamaño del aviso y observación de ingreso', 'preguntar a visitantes nuevos si identifican las reglas principales'),
    ('Una asamblea barrial prioriza cruces escolares', 'permitir intervención de todos los sectores convocados', 'una sede sin rampa impide ingresar a varios representantes', 'trasladar la reunión a una sede accesible y conservar el tiempo de participación', 'la convocatoria, el acceso a la sede y constancias de asistencia', 'verificar que representantes de todos los sectores puedan intervenir'),
    ('Un centro juvenil entrega materiales reutilizables', 'priorizar a las personas que carecen de materiales para el curso', 'se confundió falta de materiales con rapidez de inscripción', 'aplicar un formulario breve sobre necesidad y publicar los criterios', 'el criterio anunciado y la lista anonimizada de asignaciones', 'revisar si los materiales se asignan a quienes cumplen el criterio de necesidad'),
    ('Un comité escolar discute cambios en el comedor', 'recoger por separado la experiencia de cada turno', 'se publicó un promedio sin identificar que solo respondió el primer turno', 'repetir la consulta en todos los turnos y presentar resultados por separado', 'el cuestionario, el turno de cada muestra y el resumen publicado', 'verificar que cada turno tenga datos propios en el informe final'),
    ('Una junta asigna puestos en una feria de pequeños productores', 'publicar criterios y resolver los empates de manera transparente', 'la selección se informó sin indicar cómo se resolvieron tres empates', 'documentar los empates y aplicar públicamente el criterio anunciado', 'las bases de la feria, las puntuaciones y el acta de desempate', 'comprobar que cada empate tiene una decisión trazable al mismo criterio'),
    ('Un centro vecinal habilita una sala de estudio compartida', 'permitir solicitar ajustes para usar el espacio', 'el formulario no tiene un canal para pedir un ajuste ni contacto de apoyo', 'añadir un canal de solicitud con plazo de respuesta y probar el trámite', 'la versión del formulario y registros anonimizados de solicitudes', 'contar solicitudes atendidas y registrar cuántas personas pudieron usar la sala'),
]

TERRITORY = [
    ('transporte al colegio', 'Mirador', 'La Rivera', 'una carretera con cruce señalizado', 'un paso peatonal inundable', 14, 32, 'el nivel del agua y los días de cierre del paso'),
    ('acceso al mercado', 'San Jorge', 'Los Sauces', 'una calle con ruta de buses', 'un sendero sin conexión al paradero', 9, 24, 'la frecuencia de buses y la distancia desde cada sendero'),
    ('visita al centro de salud', 'Altos', 'La Pradera', 'un andén continuo', 'una pendiente sin andén en dos tramos', 12, 27, 'el estado de la pendiente y la movilidad de quienes realizan el trayecto'),
    ('ingreso al centro cultural', 'La Plaza', 'El Molino', 'un puente señalizado', 'un puente con acceso temporal por escalera', 8, 22, 'la duración de la restricción y los recorridos de personas con movilidad reducida'),
    ('llegada a un aula digital', 'Las Palmeras', 'El Hatillo', 'un enlace directo con la avenida', 'un tramo que obliga a hacer un transbordo', 16, 34, 'las franjas de espera y tiempo de transbordo por día'),
    ('acceso al escenario deportivo', 'Llanos', 'Cumbre', 'un paso abierto todo el día', 'un portón que abre solo al mediodía', 11, 29, 'horas reales de apertura y tiempos de llegada en cada franja'),
    ('llegada a la oficina municipal', 'Los Álamos', 'La Estación', 'una ruta con dos cruces cortos', 'un desvío que depende de un viaducto en obra', 13, 37, 'avances de la obra y tiempos por ruta alterna en varias semanas'),
    ('acceso a un refugio durante lluvias', 'Piedra Alta', 'El Rodeo', 'un camino con drenaje visible', 'una ladera donde las señales se borran en invierno', 17, 39, 'registros de lluvia y tiempos de trayecto en condiciones comparables'),
    ('acceso a la estación de tren', 'Centro', 'Las Garzas', 'un paso inferior iluminado', 'un cruce con semáforo y dos tramos de espera', 10, 21, 'tiempos de espera por horario y flujo de peatones durante varios días'),
]

PERSPECTIVES = [
    ('cambiar la zona de carga del mercado', 'comerciantes', 'descargar sin dañar mercancía', 'residentes', 'reducir el ruido temprano', 'la calle es estrecha', 'permitir descargas en una franja posterior y señalizar los puntos de espera', 'entregas demoradas y reportes de ruido por horario'),
    ('ampliar un sendero en un parque', 'grupo excursionista', 'mantener acceso al mirador', 'equipo ambiental', 'proteger vegetación frágil', 'la visita al mirador se concentra los fines de semana', 'delimitar un sendero resistente y cerrar temporalmente los tramos frágiles', 'aforo, estado de la vegetación y uso del sendero por tramo'),
    ('reorganizar el acceso de buses escolares', 'familias', 'acortar la caminata de niños pequeños', 'conductores', 'evitar maniobras en la vía congestionada', 'el acceso actual concentra muchos vehículos al salir', 'probar un punto cercano en una vía más amplia y medir accesibilidad', 'tiempos a pie, congestión y maniobras por sitio'),
    ('extender el horario de una cancha', 'equipo juvenil', 'entrenar después de clases', 'vecinos', 'conservar silencio durante la noche', 'la cancha se usa por turnos', 'extender de forma limitada el turno temprano y supervisar el ruido', 'asistencia de los equipos y mediciones de ruido por turno'),
    ('definir el uso del salón comunal', 'red de cuidados', 'contar con una franja tranquila para asesorías', 'colectivo artístico', 'ensayar en horas disponibles para sus integrantes', 'el salón es el único espacio cubierto del sector', 'asignar franjas diferenciadas y publicar el calendario compartido', 'ocupación de franjas y conflictos de horario de ambos grupos'),
    ('adaptar un terreno para huertas barriales', 'agricultores urbanos', 'producir alimentos y enseñar a cultivar', 'equipo de mantenimiento', 'conservar acceso a tuberías enterradas', 'el predio tiene conexiones de servicio', 'cultivar en camas móviles dejando libres los corredores de mantenimiento', 'cosecha aprovechada y tiempos de acceso a las tuberías'),
    ('usar una fuente de agua en temporada seca', 'operadores del acueducto', 'mantener el suministro a hogares', 'cultivadores', 'proteger los cultivos de los días de calor', 'el caudal medido baja durante la temporada seca', 'programar riego en franjas de menor demanda y usar reserva cuando caiga el caudal', 'consumo doméstico, disponibilidad de agua y pérdidas de cultivo'),
    ('rediseñar una plaza usada para ferias', 'colectivo de vendedores', 'conservar acceso de compradores', 'brigada de emergencias', 'mantener corredores de evacuación utilizables', 'los corredores se estrechan en días de feria', 'marcar corredores libres y probar el nuevo plano en un día de alta afluencia', 'movimiento peatonal, tiempos de evacuación y visitas por sector'),
    ('modificar el recorrido de una ruta nocturna', 'usuarias que salen tarde', 'conservar paradas con iluminación segura', 'operador del servicio', 'reducir kilómetros de baja demanda', 'el número de pasajeros varía mucho entre paradas', 'ajustar los tramos de baja demanda y conservar las paradas seguras con uso verificado', 'ocupación por parada, iluminación e incidentes por trayecto'),
]


def item_for(passage, selections, index):
    stem, key, distractors, explanation = selections[index]
    return f'{passage}\n\n{stem}', key, distractors, explanation


def civic(case, index):
    setting, criterion, obstacle, response, evidence, check = case
    passage = f'{setting}. El plan declara que se debe {criterion}. Al comienzo se detecta que {obstacle}.'
    selections = [
        ('¿Qué compromiso se debe contrastar con lo que ocurrió?', criterion,
         [obstacle, 'dejar el proceso sin criterio explícito', 'medir solo cuántas personas se enteraron'],
         f'El compromiso establecido en el plan es {criterion}. El hecho observado es la situación que debe contrastarse con él.'),
        ('¿Cuál situación crea la barrera de acceso o participación descrita?', obstacle,
         [criterion, 'que el grupo haya encargado una revisión posterior', 'que la actividad tenga un tema específico'],
         f'El caso dice que {obstacle}. Esa condición concreta explica la dificultad de cumplir el propósito anunciado.'),
        ('¿Qué acción aproxima más el procedimiento al criterio declarado?', response,
         ['repetir el anuncio con otro diseño sin ajustar el procedimiento', 'evaluar solo la satisfacción de quienes participaron', 'aumentar la publicidad sin revisar el obstáculo'],
         f'Conviene {response}. La acción modifica la condición concreta que impidió aplicar el criterio.'),
        ('¿Qué evidencia permitiría documentar mejor la brecha antes de hacer cambios?', evidence,
         ['solo el nombre de la persona coordinadora', 'una cifra total sin el procedimiento ni las condiciones aplicadas', 'comentarios de una actividad realizada en otro lugar'],
         f'Revisar {evidence} permite conectar el compromiso anunciado con la condición real que enfrentaron las personas.'),
        ('¿Cómo se comprueba si la corrección produjo el cambio buscado?', check,
         ['contar cuántos anuncios nuevos se publicaron', 'medir solo el costo de imprimir el reglamento', 'registrar decisiones sin comprobar su aplicación después'],
         f'Para evaluar el resultado se debe {check}. Emitir una instrucción, por sí mismo, no prueba que cambió el acceso o la participación.'),
    ]
    return item_for(passage, selections, index)


def territory(case, index):
    access, a, b, feature_a, feature_b, time_a, time_b, measure = case
    passage = (f'Un diagnóstico de {access} incluye un croquis y un registro del mismo día. '
               f'Desde {a} se observó {feature_a}; desde {b}, {feature_b}. '
               f'El registro de trayectos reporta {time_a} minutos desde {a} y {time_b} desde {b}.')
    selections = [
        ('¿Qué registro de tiempo corresponde al sector con el trayecto más corto?', f'{a}, {time_a} minutos',
         [f'{b}, {time_a} minutos', f'{a}, {time_b} minutos', f'{b}, {time_b} minutos'],
         f'La cifra menor es {time_a}. El registro la asocia con {a}.'),
        (f'¿Qué condición del croquis pertenece al recorrido desde {b}?', feature_b,
         [feature_a, 'que los dos sectores tienen acceso por la misma calle', 'que el croquis omite el recorrido más largo'],
         f'La descripción asigna {feature_b} al sector {b}. El otro elemento corresponde al sector {a}.'),
        ('¿Qué síntesis integra los dos registros con prudencia?',
         f'{b} tuvo el recorrido más largo ese día y presenta {feature_b}',
         [f'{a} tuvo el recorrido más largo ese día y presenta {feature_a}', 'los dos trayectos siempre duran lo mismo', 'el registro establece que las diferencias nunca cambian'],
         f'El cronometraje marca {time_b} frente a {time_a} minutos. El croquis ubica el segundo elemento en {b}. Ninguna de las fuentes cubre todos los días.'),
        ('¿Qué dato adicional contribuiría mejor a planear una mejora del acceso?', measure,
         ['el orden alfabético de los barrios', 'el año en que alguien bautizó el lugar, sin datos de movilidad', 'la distancia hasta un sitio distinto al que estudia el diagnóstico'],
         f'Consultar {measure} ayuda a comprobar la relación entre condiciones del trayecto y tiempos reales.'),
        ('¿Por qué aún no puede declararse que la característica territorial explica por sí sola el tiempo de viaje?',
         'Se observó un solo día y pueden intervenir otros factores del recorrido',
         ['al juntar dos fuentes, toda observación pierde validez', 'el tiempo de trayecto no se relaciona con condiciones territoriales', 'dos registros distintos garantizan que existe una sola explicación'],
         'Una asociación en una observación aislada orienta una hipótesis. Se requieren comparaciones antes de asignarle una causa única.'),
    ]
    return item_for(passage, selections, index)


def perspectives(case, index):
    change, first, first_goal, second, second_goal, agreement, response, measurement = case
    passage = (f'Se discute {change}. El grupo de {first} pide {first_goal}. '
               f'El grupo de {second} pide {second_goal}. Ambos reconocen que {agreement}.')
    selections = [
        (f'¿Qué interés orienta principalmente la posición de {first}?', first_goal,
         [second_goal, 'eliminar la discusión pública', 'obtener cualquier cambio, aunque no afecte el problema'],
         f'El grupo de {first} pide {first_goal}. El hecho compartido funciona de contexto, no como objetivo particular.'),
        (f'¿Por qué el grupo de {second} podría evaluar la propuesta con un criterio diferente?', second_goal,
         [first_goal, 'porque niega cada observación del otro grupo', 'porque el caso establece que tiene todas las mismas prioridades'],
         f'La segunda perspectiva prioriza {second_goal}. Las posiciones pueden diferir aunque partan de un hecho común.'),
        ('¿Qué información reconocen los dos grupos pese a tener prioridades distintas?', agreement,
         [first_goal, second_goal, 'un acuerdo sobre una solución ya aprobada'],
         f'El pasaje señala como hecho compartido que {agreement}. Las otras dos formulaciones son objetivos.'),
        ('¿Qué medida responde de manera más directa a los dos intereses?', response,
         ['aplicar el pedido del primer grupo sin medir el efecto en el segundo', 'aplazar el asunto sin alternativa ni plazo', 'evaluar un programa ajeno y trasladar su resultado sin prueba local'],
         f'La opción de {response} incluye condiciones para atender ambas prioridades.'),
        ('¿Qué información permitiría evaluar mejor si la medida beneficia a ambos grupos?', measurement,
         ['solo el número de reuniones realizadas', 'solo una encuesta al grupo que impulsó el cambio', 'el presupuesto total sin mediciones del resultado'],
         f'Registrar {measurement} ofrece datos directamente relacionados con las dos perspectivas.'),
    ]
    return item_for(passage, selections, index)


SOCIAL_SOURCES = [
    ('traslado del mercado de barrio', 'el acta de abril', 'el traslado se propuso para despejar la calle estrecha', 'un diario de julio de una vendedora', 'tras el traslado, llegar al puesto exigía hacer un transbordo', 'el mercado cambió de lugar entre abril y julio', 'el diario describe la experiencia de una sola persona', 'actas de ruta y recorridos de vendedores de varios sectores'),
    ('inicio de una huerta comunitaria', 'el mapa de enero', 'antes de sembrar había una franja vacía junto al centro juvenil', 'el informe de agosto de un grupo escolar', 'para esa fecha, el grupo cosechaba semanalmente en la franja', 'la franja cambió de uso entre enero y agosto', 'el informe cubre la cosecha de un solo grupo', 'mapas, listas de otros grupos y fechas de las primeras siembras'),
    ('cambio de horario del puesto de salud', 'el aviso de mayo', 'el puesto anunció que ampliaría dos tardes de atención', 'una encuesta de septiembre al turno de las cinco', 'parte de quienes respondieron acudía después de trabajar', 'se registra atención en la nueva franja de la tarde', 'la encuesta excluyó personas de otros horarios', 'agenda del puesto y una encuesta repartida entre distintos turnos'),
    ('apertura de un puente peatonal', 'la resolución de febrero', 'la obra buscaba evitar cruces de peatones por la avenida', 'un conteo de octubre en la salida escolar', 'a esa hora parte del alumnado utilizaba el puente', 'el puente estaba en uso al menos durante la salida observada', 'el conteo solo correspondió a la salida de un colegio', 'observaciones en varios horarios y registros de cruces antes y después'),
    ('formación de una red de cuidado', 'el boletín de marzo', 'se invitó a constituir una red con tres sectores', 'el registro de noviembre de una reunión', 'en la fecha registrada hubo representantes de dos sectores', 'la convocatoria antecede al encuentro documentado', 'una lista de asistencia no prueba participación continua', 'listas de varias reuniones y testimonios de representantes de los tres sectores'),
    ('cambio del sitio de recolección', 'el anuncio de junio', 'la medida movería un punto de separación de residuos', 'el reporte de agosto de una cuadra', 'varios residentes de esa cuadra caminaban más para entregar residuos', 'el reporte se produjo después de la reubicación anunciada', 'no se midió la experiencia de las otras cuadras', 'localización anterior y nueva, recorridos por cuadra y pesos entregados'),
    ('suspensión temporal de una feria', 'el acta de un viernes', 'se propuso suspender la feria por el estado de la cubierta', 'el registro de fotografías dos semanas después', 'hubo actividad en una plazoleta vecina', 'la decisión se estudió antes de la actividad fotografiada', 'las imágenes no explican por qué se escogió la plazoleta', 'acta de decisión, informes técnicos y testimonios del comité'),
    ('carga de una tarifa de uso de sala', 'el reglamento de julio', 'el cobro se usaría para financiar reparaciones menores', 'el informe de diciembre de una asociación usuaria', 'el grupo redujo sus reservas y señala dificultades de presupuesto', 'el informe corresponde a un momento posterior al cobro', 'las conclusiones se refieren a una asociación', 'reservas y presupuestos de varios grupos en los meses antes y después'),
    ('restauración de un archivo vecinal', 'la ficha de ingreso de 2018', 'parte de las fotos llegó sin nombres ni fecha', 'el catálogo revisado de 2022', 'algunas fotos se describieron con testimonios de un solo sector', 'existen dos registros de la colección en momentos diferentes', 'los testimonios pueden reconocer bien un sector y omitir otros', 'fichas, álbumes de familias de varios sectores y fechas verificadas por más de una fuente'),
]

SYSTEMS = [
    ('cerrar una calle al tránsito de paso', 'menos automóviles atraviesan la plaza', 'varios conductores toman vías laterales', 'el flujo añadido complica cruces junto a una escuela', 'mejorar cruces y monitorear las vías laterales', 'volumen de vehículos y demoras de cruce en la plaza y la escuela', 'una semana típica antes y después en franjas comparables'),
    ('cambiar a riego por goteo en una huerta escolar', 'se reduce el agua empleada por cantero', 'el comité considera ampliar la superficie sembrada', 'más canteros pueden compensar parte del ahorro obtenido por cantero', 'fijar una meta de consumo total y medir antes de ampliar', 'consumo total de agua, consumo por cantero y superficie regada', 'semanas con lluvias y temperaturas similares'),
    ('promover visitas a una reserva durante vacaciones', 'aumentan los ingresos de guías locales', 'se concentran más visitantes en los senderos cercanos a la entrada', 'sube el desgaste del suelo en los tramos más recorridos', 'escalonar entradas y distribuir recorridos por senderos habilitados', 'ingresos por guía, aforo por sendero y estado del suelo', 'periodos de vacaciones con condiciones de lluvia y acceso comparables'),
    ('concentrar en una avenida todas las paradas de buses', 'se simplifican trasbordos en la avenida', 'algunos usuarios caminan más para llegar al corredor', 'el tiempo ahorrado al trasbordar puede perderse al inicio del viaje', 'conectar los sectores más lejanos mediante recorridos de acercamiento', 'tiempo total de viaje y tramo a pie desde varios sectores', 'usuarios con destinos y horarios equivalentes antes y después'),
    ('ofrecer descuentos a hogares que separen residuos', 'aumenta la entrega de material aprovechable', 'se requiere más clasificación en el sitio de acopio', 'si falta capacidad, se acumula material y aparecen demoras', 'aumentar la capacidad de clasificación conforme suba el volumen', 'entrega semanal aprovechable y acumulación en días de recogida', 'semanas con calendario de recolección equivalente'),
    ('instalar luminarias orientadas al suelo junto al humedal', 'mejora la iluminación de la vía peatonal', 'más personas transitan de noche y cambia el uso del sendero', 'el mayor tránsito genera ruido en una zona de descanso de fauna', 'limitar actividades ruidosas en las horas sensibles y medir el paso', 'tránsito, ruido y presencia de fauna por franja y distancia', 'mediciones en condiciones de clima y horario equivalentes'),
    ('financiar empaques retornables en un mercado', 'disminuye el número de bolsas desechables por compra', 'parte de la clientela necesita devolver recipientes en otra visita', 'si devolverlos toma demasiado tiempo, algunos compradores abandonan la opción', 'habilitar puntos de devolución en rutas habituales y comparar uso sostenido', 'bolsas evitadas, devoluciones efectivas y tiempo de devolución', 'días con cantidades de compradores y tipos de compra comparables'),
    ('construir un canal para reducir inundaciones aguas arriba', 'el nivel de agua baja en el primer sector', 'el agua alcanza antes el tramo siguiente', 'aumenta el riesgo de crecida para un asentamiento más abajo', 'incluir áreas de retención temporal y medir la respuesta de ambos tramos', 'nivel, momento del pico y duración de inundación aguas arriba y abajo', 'episodios de lluvia con intensidades y duraciones semejantes'),
    ('digitalizar el trámite de un auxilio para transporte', 'las personas conectadas responden en menos tiempo', 'cae el volumen de trámites presenciales que se atiende en oficinas', 'hogares con baja conectividad tienen más dificultad para iniciar la solicitud', 'mantener un canal asistido y medir la proporción que completa el trámite', 'tiempo de respuesta y tasa de finalización por canal y acceso a internet', 'semanas con volúmenes de solicitudes y vencimientos parecidos'),
]

CIVIC_DILEMMAS = [
    ('restringir vehículos cerca del colegio al iniciar clases', 'reducir situaciones de riesgo con peatones', 'estudiantes que necesitan un traslado asistido', 'el punto alterno carece de un trayecto accesible', 'permitir un descenso accesible con velocidad reducida y vigilancia', 'incidentes peatonales y descensos accesibles realizados', 'extender la excepción a todo vehículo llenaría de nuevo el cruce'),
    ('eliminar el ingreso nocturno a una zona de fauna', 'proteger el descanso de animales', 'personal autorizado que mantiene los sensores', 'el equipo solo se puede revisar en ciertos horarios', 'autorizar visitas documentadas con recorrido y duración limitados', 'periodos de acceso y observaciones de perturbación de fauna', 'el acceso sin horario ni registro reduciría el efecto de protección'),
    ('reservar puestos a productores locales en una feria', 'dar acceso a quienes producen en el municipio', 'productores de veredas sin certificación digital', 'su vínculo local se puede acreditar con registros alternativos', 'admitir acreditaciones equivalentes con revisión uniforme', 'participantes que acreditan su vínculo por cada canal y reclamaciones', 'aceptar cualquier declaración sin comprobación debilitaría el criterio local'),
    ('cambiar el sistema de reservas de un salón comunitario', 'evitar que un solo grupo ocupe todas las franjas', 'colectivos que requieren ensayos continuos para un evento cercano', 'se puede demostrar una necesidad temporal con el calendario del evento', 'crear una excepción breve y publicada con revisión del reparto semanal', 'franjas por grupo, solicitudes aceptadas y disponibilidad para los demás', 'una excepción abierta devolvería la concentración de horarios inicial'),
    ('limitar el uso recreativo de un embarcadero en crecida', 'disminuir incidentes por corrientes fuertes', 'habitantes de una isla con un trayecto esencial en bote', 'la comunidad depende de ese paso para atención y alimentos', 'habilitar un protocolo de cruces esenciales según condiciones verificadas', 'cruces esenciales atendidos y eventos de seguridad por condición del río', 'permitir todas las actividades sin controles expondría otra vez a usuarios recreativos'),
    ('limitar a un equipo por turno en un aula de cómputo', 'evitar que las reservas se desplacen entre grupos', 'participantes que necesitan trabajar con un asistente', 'el acompañamiento no requiere ocupar un equipo adicional', 'admitir al asistente, conservar el equipo asignado y verificar el aforo', 'cupos efectivos y acceso de participantes que requieren acompañamiento', 'sumar equipos sin reservar afectaría los cupos de otros grupos'),
    ('priorizar el uso de agua potable durante una sequía', 'asegurar el abastecimiento de hogares', 'una huerta que ensaya riego con agua no potable', 'la huerta puede regar sin usar la red destinada al consumo', 'permitir el riego con fuente separada y verificar su procedencia', 'consumo de red y volúmenes usados según fuente', 'permitir conexiones libres a la red pondría en riesgo el abastecimiento'),
    ('reordenar el paso en un mercado con corredores estrechos', 'mantener una salida despejada para emergencias', 'personas que requieren una zona de pausa al caminar', 'es posible crear una pausa en un espacio contiguo al corredor', 'delimitar una zona de pausa fuera de la ruta de evacuación y señalizarla', 'tiempo de evacuación y usos accesibles de la zona de pausa', 'poner sillas en cualquier punto volvería a estrechar el corredor'),
    ('abrir la convocatoria de un fondo de emprendimiento', 'comprobar que las propuestas corresponden al objetivo publicado', 'grupos nuevos sin experiencias escritas en formato técnico', 'pueden describir resultados previstos usando otros formatos equivalentes', 'aceptar una presentación guiada con las mismas rúbricas de evaluación', 'distribución de aprobaciones y puntajes comparables por formato', 'evaluar cada formato con criterios distintos impediría comparar propuestas'),
]


def social_sources(case, index):
    topic, label_a, statement_a, label_b, statement_b, link, limit, verification = case
    passage = f'Sobre {topic}, {label_a} indica que {statement_a}. A su vez, {label_b} registra que {statement_b}.'
    selections = [
        (f'¿Qué aporta {label_a} en este caso?', statement_a,
         [statement_b, 'una comprobación de todos los efectos posteriores', 'la medición de los datos que faltan'],
         f'La primera fuente permite sostener que {statement_a}. Su alcance se limita al registro indicado.'),
        (f'¿Cuál afirmación está respaldada por {label_b}?', statement_b,
         [statement_a, 'una medición de todo el municipio durante varios años', 'la aprobación de todos los participantes'],
         f'La segunda fuente registra que {statement_b}. Una observación posterior no reemplaza la información que aporta la primera fuente.'),
        ('¿Cuál reconstrucción respeta lo que permiten establecer las dos fuentes?', link,
         ['ambas fuentes fueron producidas por la misma persona', 'la fuente posterior demuestra por sí sola qué causó el cambio', 'las dos fuentes contienen las mismas mediciones y fechas'],
         f'Las referencias temporales y el alcance del contenido permiten sostener que {link}.'),
        ('¿Qué límite debería explicitar quien usa la segunda fuente para describir toda la situación?', limit,
         ['que toda fuente posterior es necesariamente menos confiable', 'que una fuente pierde valor cuando usa un nombre propio', 'que siempre basta una sola observación adicional'],
         f'Es relevante indicar que {limit}. Justificar una generalización requiere más evidencia de otros casos o periodos.'),
        ('¿Qué conjunto de registros serviría para contrastar mejor ambas fuentes?', verification,
         ['solo una frase eliminada de su fecha y contexto', 'un documento que trate otro lugar y periodo sin conexión con el caso', 'únicamente un resumen sin conservar ninguna referencia'],
         f'Consultar {verification} amplía el contexto, permite cruzar observaciones y mantiene su procedencia.'),
    ]
    return item_for(passage, selections, index)


def systems(case, index):
    action, direct, indirect, risk, response, monitor, comparison = case
    passage = (f'Un municipio piloto decide {action}. El primer informe muestra que {direct}. '
               f'En el periodo siguiente, el seguimiento detecta que {indirect}. '
               f'El equipo estudia el siguiente riesgo: {risk}.')
    selections = [
        ('¿Cuál es el efecto observado en el primer informe?', direct,
         [indirect, risk, 'la decisión ya tuvo un efecto idéntico en todos los municipios'],
         f'El primer informe registra que {direct}. Los otros fenómenos corresponden al seguimiento o al riesgo.'),
        ('¿Cuál cambio posterior conecta la medida con una consecuencia en otra parte del sistema?', indirect,
         [direct, 'la intención declarada antes del piloto', 'el nombre de la institución que hizo el anuncio'],
         f'Que {indirect} muestra una respuesta posterior al cambio, capaz de transferir efectos a otra parte del sistema.'),
        ('¿Qué riesgo debería incluir el análisis junto con la mejora inicial?', risk,
         [direct, 'las mediciones ya cubren cualquier situación futura', 'ninguna otra variable puede cambiar tras la intervención'],
         f'El posible costo es que {risk}. La ganancia inicial no elimina efectos indirectos.'),
        ('¿Qué ajuste aborda el riesgo conservando el objetivo de la medida?', response,
         ['mantener el plan y evaluar solo el indicador que mejoró', 'ampliar la medida sin seguimiento aunque falte capacidad', 'usar datos de otro problema para declarar resuelto este caso'],
         f'Conviene {response}. El ajuste conserva el beneficio y permite actuar sobre una consecuencia indirecta.'),
        ('¿Cómo se evaluaría mejor si mejora el sistema en conjunto?',
         f'Medir {monitor} en {comparison}',
         [f'Medir solamente si {direct}', 'contar comunicados sin comparar consecuencias antes y después', 'comparar un día extraordinario con un día habitual y atribuir toda diferencia al programa'],
         f'Comparar {monitor} en {comparison} ayuda a distinguir mejoras locales, beneficios totales y costos trasladados.'),
    ]
    return item_for(passage, selections, index)


def dilemmas(case, index):
    rule, aim, group, context, adjustment, outcomes, risk = case
    passage = (f'Se propone {rule} para {aim}. La evaluación identifica un efecto sobre {group}: '
               f'{context}. La decisión se va a revisar tras un periodo de prueba.')
    selections = [
        ('¿Qué objetivo explica la medida general?', aim,
         [adjustment, 'beneficiar a todas las personas sin algún criterio de decisión', 'evitar que el programa se pueda evaluar'],
         f'El propósito anunciado es {aim}. Es el criterio con el que también se deben comparar las excepciones.'),
        ('¿Qué grupo debe aparecer explícitamente en el análisis de efectos?', group,
         ['solo el equipo que redactó la propuesta', 'solo quienes nunca usan ese servicio', 'únicamente organizaciones que no existen en el caso'],
         f'El caso identifica a {group} y describe una condición que puede requerir ajustar la implementación.'),
        ('¿Qué alternativa es la más proporcional con la información del caso?', adjustment,
         ['mantener la regla sin revisar ninguna dificultad documentada', 'eximir a todas las personas de cualquier condición', 'aplazar la decisión sin corregir la barrera ni hacer seguimiento'],
         f'Conviene {adjustment}. Es un ajuste dirigido a la condición especial que protege el propósito de la regla.'),
        ('¿Qué información recogerías para decidir si se mantiene el ajuste?', outcomes,
         ['el número de veces que se repitió la misma frase en la reunión', 'solo la opinión de quienes redactaron la regla', 'el costo del anuncio sin medir acceso, cumplimiento o riesgo'],
         f'Los indicadores sobre {outcomes} permiten examinar el objetivo común y el efecto sobre el grupo.'),
        ('¿Qué consecuencia de ampliar el ajuste sin límites merece atención?', risk,
         ['se eliminaría automáticamente cualquier tensión entre objetivos', 'ya no haría falta verificar el cumplimiento de ningún criterio', 'el resultado de todos los lugares del país quedaría establecido'],
         f'Una revisión debe considerar que {risk}. Acotar la excepción conserva su relación con el problema comprobado.'),
    ]
    return item_for(passage, selections, index)


BLOCKS = [
    ('cimentacion', 'ciudadania', 'Participación y acceso', 'Contrasta compromisos de participación, barreras y correcciones en situaciones cotidianas.', [
        ('criterios', 'Reconoce el compromiso público', 'Distingue el criterio anunciado de lo que ocurrió.', 'Primero señala qué se prometió y a quién aplica. Describe por separado lo que se hizo. La diferencia entre ambos registros indica qué parte del proceso revisar, incluso si el objetivo general se mantiene.'),
        ('barreras', 'Detecta barreras de acceso', 'Identifica la condición que impide participar en la práctica.', 'Una actividad puede estar abierta en el papel y ser inaccesible para parte del público. Revisa canales, horarios, requisitos y el lugar. Una barrera verificable conecta una condición concreta con un grupo afectado.'),
        ('respuestas', 'Elige una respuesta al problema', 'Relaciona una medida de corrección con la barrera descrita.', 'Compara las acciones con la causa de la brecha. Más anuncios pueden mejorar la difusión, mientras que una sede accesible cambia el acceso físico. Una buena propuesta describe exactamente qué condición va a cambiar.'),
        ('registros', 'Documenta la brecha', 'Elige evidencia sobre el procedimiento y su aplicación.', 'El aviso permite conocer el criterio y los registros permiten ver cómo se aplicó. Usa ambas fuentes y conserva sus fechas. Evita recopilar nombres si los datos agregados permiten responder la pregunta.'),
        ('seguimiento', 'Evalúa el cambio después de aplicarlo', 'Selecciona un resultado que permita medir la mejora.', 'Distingue actividad y resultado. Abrir un segundo canal es una actividad, y que más personas antes excluidas terminen el proceso es un resultado. Define qué observar y cuándo compararlo.'),
    ], CIVIC, civic),
    ('cimentacion', 'geografia', 'Territorio y acceso a servicios', 'Relaciona croquis, infraestructura y registros de trayecto.', [
        ('lectura-croquis', 'Ubica el registro de cada sector', 'Relaciona el dato de tiempo con el lugar que lo produjo.', 'Lee el título y la unidad del registro antes de comparar. Une cada cifra con su punto de salida. Para hablar de acceso describe tanto el lugar de origen como el servicio de destino.'),
        ('condicion-territorial', 'Relaciona lugar y condición', 'Ubica un obstáculo o mejora en el trayecto que corresponde.', 'Un croquis representa elementos del espacio, como cruces, pendientes y puntos de enlace. Separa las características de cada trayecto para identificar una intervención que afecte el recorrido previsto.'),
        ('sintesis-espacial', 'Integra descripción y medición', 'Combina lo que muestra el croquis con el tiempo registrado.', 'Empieza por verificar que las fuentes nombran los mismos sectores. Resume una relación respaldada por ambos registros y conserva el límite temporal. Un reporte de un día describe ese día.'),
        ('datos-planeacion', 'Escoge datos para planear una mejora', 'Reconoce qué mediciones faltan para decidir dónde intervenir.', 'Explica qué dato falta y qué decisión informaría. Si hay un paso inundable, conviene observar en qué condiciones se cierra y qué trayectos quedan disponibles. Elige datos que cambien la decisión.'),
        ('limite-causal', 'Distingue observación y causa', 'Delimita una explicación a la evidencia disponible.', 'Una diferencia de tiempo puede coincidir con una condición sin depender únicamente de ella. Compara rutas en días y horarios similares y revisa si factores como lluvia, tráfico o cierres cambiaron a la vez.'),
    ], TERRITORY, territory),
    ('relacion', 'perspectivas', 'Perspectivas ante decisiones comunes', 'Reconoce intereses, acuerdos y formas de evaluar una salida compartida.', [
        ('interes-primario', 'Identifica el primer interés', 'Vincula a un actor con la prioridad que expresa.', 'El actor es quien participa y el interés es lo que busca proteger o mejorar. Localiza una frase explícita y compárala con lo que las otras voces consideran prioritario.'),
        ('segunda-voz', 'Explica una perspectiva distinta', 'Describe por qué otro grupo valora la propuesta con un criterio diferente.', 'Dos personas pueden aceptar lo que ocurrió y discrepar sobre qué proteger. Resume la segunda perspectiva con sus propios criterios para evitar atribuirle intenciones que no expresó.'),
        ('coincidencia', 'Encuentra la base de acuerdo', 'Separa el hecho compartido de las preferencias particulares.', 'El acuerdo inicial suele estar en un hecho que ambos grupos observan. Ubicarlo ayuda a formular alternativas que reconozcan el mismo problema aunque mantengan intereses diferentes.'),
        ('salida-compartida', 'Compara salidas posibles', 'Evalúa qué medida responde a más de un interés relevante.', 'Escribe junto a cada alternativa qué interés atiende y cuál queda pendiente. Una salida concreta puede combinar horarios, condiciones de acceso o una prueba corta que permita observar cómo funciona.'),
        ('impacto-por-grupo', 'Mide efectos de una salida en distintos grupos', 'Elige datos que representen ambos intereses, con una unidad y periodo.', 'Cada interés necesita un indicador observable. Si un grupo prioriza entregas y otro descanso, compara demoras y ruido por franja. Así puedes revisar si se redujo una dificultad sin trasladarla al otro grupo.'),
    ], PERSPECTIVES, perspectives),
    ('relacion', 'pensamiento-social', 'Fuentes y cambio en una comunidad', 'Reconstruye hechos sociales con actas, observaciones y registros de distintos momentos.', [
        ('primer-registro', 'Interpreta un registro inicial', 'Distingue qué afirma una fuente de primera etapa y qué deja abierto.', 'Ubica la fecha, el tipo de documento y si describe un plan o un hecho observado. Un aviso puede anunciar un cambio y dejar pendiente su ejecución. Conserva esa diferencia al contar la historia.'),
        ('segundo-registro', 'Interpreta el registro posterior', 'Relaciona el dato posterior con las circunstancias en que se produjo.', 'Una segunda fuente puede registrar efectos desde una sola perspectiva. Identifica a quién describe, cuándo y en qué condición. Esa información permite comparar sin suponer que ambos documentos cubren la misma población.'),
        ('reconstruccion', 'Reconstruye una secuencia social', 'Usa referencias temporales y afirmaciones verificables de ambas fuentes.', 'Ordena lo anterior y posterior. Luego identifica qué momento aparece directamente documentado. Evita completar con una causa inventada el intervalo que las fuentes dejan abierto.'),
        ('sesgo-muestra', 'Explica el alcance de una fuente', 'Evalúa a quién representa la evidencia y qué perspectivas faltan.', 'Una observación puede ser sólida para un turno, grupo o cuadra. Antes de generalizar, identifica qué otras personas, periodos o lugares haría falta incluir.'),
        ('contraste-documental', 'Escoge cómo contrastar fuentes', 'Propone registros complementarios que permitan verificar un hecho.', 'Busca fuentes independientes que revelen información diferente. Un acta identifica la decisión, un mapa su localización y varios recorridos los efectos. La fecha y procedencia ayudan a relacionarlos.'),
    ], SOCIAL_SOURCES, social_sources),
    ('maestria', 'pensamiento-sistemico', 'Decisiones y efectos sistémicos', 'Sigue interacciones y consecuencias en infraestructura, servicios, economía y ambiente.', [
        ('efecto-inicial', 'Ubica el efecto inicial', 'Distingue un efecto observado de una respuesta posterior o un riesgo proyectado.', 'Subraya qué variable cambió primero. El punto de partida te permite recuperar la secuencia y evitar que un riesgo previsto aparezca contado como un resultado ya comprobado.'),
        ('reaccion', 'Relaciona las respuestas del sistema', 'Identifica cómo las personas o los recursos responden al cambio.', 'Pregunta dónde se desplaza la actividad cuando cambia una regla, una ruta o un precio. Esa reacción puede explicar por qué una intervención se siente diferente fuera del sitio donde empezó.'),
        ('costo-indirecto', 'Detecta un costo indirecto', 'Compara el efecto principal con posibles efectos en otros grupos o lugares.', 'Una ganancia en una parte no muestra el balance completo. Sigue la cadena de cambios, identifica quién recibe el beneficio y busca en qué lugar o periodo puede aparecer la dificultad.'),
        ('ajuste-sistema', 'Ajusta una medida manteniendo el objetivo', 'Escoge una intervención que conserve la mejora y atienda su consecuencia.', 'Compara ajustes según la parte del sistema que modifican. Si cambió el tránsito de una vía a otra, además de medir el centro del problema puedes reforzar la seguridad donde llegó el flujo.'),
        ('evaluacion-sistema', 'Diseña indicadores para el efecto completo', 'Compara consecuencias en periodos y grupos suficientemente semejantes.', 'Elige indicadores para el beneficio y los efectos indirectos. Fija un periodo o condición de comparación. Un buen seguimiento puede detectar que una mejora observada localmente trasladó un costo al entorno.'),
    ], SYSTEMS, systems),
    ('maestria', 'normas-conflictos', 'Normas y dilemas de convivencia', 'Compara propósitos comunes con barreras específicas y ajustes verificables.', [
        ('objetivo-regla', 'Define qué protege la regla', 'Reconoce el propósito por el que se aplica una condición general.', 'Formula qué daño se quiere evitar o qué acceso se quiere asegurar. Ese propósito permite evaluar si una alternativa cumple la función de la regla incluso cuando cambia su aplicación.'),
        ('grupo-afectado', 'Identifica a quién afecta la aplicación', 'Relaciona una condición específica con el grupo que requiere revisión.', 'Describe quién encuentra la barrera y qué parte del procedimiento la causa. Esta precisión ayuda a ajustar la decisión sin generalizar la excepción a situaciones diferentes.'),
        ('ajuste-proporcional', 'Compara ajustes proporcionales', 'Elige un cambio dirigido a la barrera que conserva el objetivo común.', 'Primero comprueba si el ajuste permite participar a quienes tenían dificultad. Luego verifica si introduce un riesgo para el propósito inicial y si puede acotarse mediante condiciones observables.'),
        ('evaluar-regla', 'Comprueba el resultado del ajuste', 'Define qué medir para evaluar el objetivo y la participación del grupo.', 'Un seguimiento útil observa el criterio general y el resultado para quienes enfrentaban la barrera. Reúne registros comparables e identifica la fecha en que se revisará la decisión.'),
        ('limite-ajuste', 'Determina qué pasaría si la excepción se amplía', 'Examina un efecto previsible de quitar sus límites.', 'Vuelve al propósito original y explica la cadena que se activaría si la excepción dejara de estar acotada. Analiza cuántas situaciones nuevas quedarían incluidas y qué parte de la protección podría perderse.'),
    ], CIVIC_DILEMMAS, dilemmas),
]


def build():
    result = []
    for phase, block_id, title, summary, descriptions, cases, items in BLOCKS:
        descriptors = [(id_, name, objective) for id_, name, objective, _ in descriptions]
        lessons = lessons_for_block(phase, block_id, title, summary, descriptors, cases, items)
        for lesson, (_, _, _, explanation) in zip(lessons, descriptions, strict=True):
            lesson['explanation'] = explanation
        result.extend(lessons)
    return result
