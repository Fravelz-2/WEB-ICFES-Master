"""Original science lessons and questions for the local Saber 11 catalogue."""

from authoring import lessons_for_block


FOOD_WEBS = [
    ('una huerta escolar', 'la lechuga', 'un caracol', 'un mirlo', 'hongos del suelo',
     'las hojas disminuyen tras varios días sin riego', 'proteger el suelo y recuperar la cobertura vegetal'),
    ('un pastizal de montaña', 'los pastos', 'un ratón de campo', 'una lechuza', 'bacterias del suelo',
     'se reduce el pasto disponible durante una sequía', 'conservar franjas de pastos nativos'),
    ('una ribera de clima cálido', 'las plantas acuáticas', 'un caracol de agua', 'un pez pequeño',
     'bacterias del sedimento', 'disminuye la vegetación acuática después de una creciente',
     'restaurar las orillas con plantas locales'),
    ('un jardín comunitario', 'un arbusto de mora', 'una oruga', 'un pájaro insectívoro', 'hongos de la hojarasca',
     'la poda deja menos hojas en el arbusto', 'sembrar arbustos de varias edades'),
    ('un bosque altoandino', 'los arbustos', 'un escarabajo que come hojas', 'una rana insectívora',
     'hongos de la hojarasca', 'un deslizamiento reduce el número de arbustos', 'restaurar la vegetación del claro'),
    ('un parque seco', 'las hierbas', 'un saltamontes', 'una lagartija insectívora', 'bacterias del suelo',
     'el corte frecuente reduce la cantidad de hierbas', 'intercalar áreas con vegetación sin cortar'),
    ('una finca de clima medio', 'un guayabo', 'una larva que come hojas', 'una avispa insectívora',
     'hongos del suelo', 'cae parte del follaje durante una granizada', 'intercalar árboles jóvenes y adultos'),
    ('una playa rocosa', 'las algas', 'un caracol marino herbívoro', 'un cangrejo que come caracoles',
     'bacterias de la zona intermareal', 'quedan menos algas después de una marejada', 'proteger el sustrato donde crecen las algas'),
    ('un borde de cultivo', 'las plantas de maíz', 'un insecto que come hojas', 'un ave insectívora',
     'hongos del mantillo', 'hay menos follaje de maíz tras la cosecha', 'mantener refugios de vegetación local'),
]


def food_web(case, index):
    place, producer, herbivore, predator, decomposers, disturbance, action = case
    context = (f'En {place}, {herbivore} se alimenta de {producer}. '
               f'A su vez, {predator} se alimenta de ese consumidor. '
               f'Entre los organismos que degradan restos se registran {decomposers}.')
    items = [
        ('¿Qué elemento incorpora energía solar a esta cadena?', producer,
         [herbivore, predator, decomposers],
         f'{producer.capitalize()} realiza la función de productor. Transforma energía luminosa en energía química.'),
        ('¿Quién ocupa el primer nivel de consumo?', herbivore,
         [producer, predator, decomposers],
         f'{herbivore.capitalize()} obtiene su alimento directamente del productor.'),
        (f'Si {disturbance}, ¿qué consecuencia directa conviene estudiar primero?',
         f'Una reducción del alimento de {herbivore}',
         [f'Un aumento inmediato del alimento de {herbivore}',
          f'Que {predator} comience a producir su alimento con luz',
          f'Que {herbivore} reemplace a {decomposers} en el suelo'],
         f'El cambio afecta primero la fuente de alimento de {herbivore}: {producer}. '
         'Los efectos sobre otros grupos dependen de lo que ocurra después.'),
        ('¿Qué función cumplen los descomponedores identificados?',
         'Transforman restos y permiten que parte de sus nutrientes vuelva al ambiente',
         ['Incorporan energía solar a la cadena', 'Convierten a los consumidores en productores',
          'Aumentan en todas las condiciones el número de depredadores'],
         f'{decomposers.capitalize()} participa en la descomposición de restos. '
         'Este proceso ayuda a reciclar materia en el ecosistema.'),
        (f'Un grupo propone {action}. ¿Qué registro permitiría evaluar si se recupera la base de esta cadena?',
         f'La disponibilidad de {producer} y la presencia de {herbivore} en momentos comparables',
         [f'Solo la presencia de {predator} al final de un día',
          'El color de los carteles del lugar', 'Solo el número de personas que visitan el sitio'],
         'Un registro de productores y consumidores directos permite examinar si regresó el alimento '
         'y si el consumidor vuelve a usar el sitio.'),
    ]
    stem, key, distractors, why = items[index]
    return f'{context}\n\n{stem}', key, distractors, why


MOTION = [
    ('un carrito de una feria', 4, 12, 6, 2, 'una alfombra gruesa', 'un piso liso'),
    ('una caja de juegos', 6, 24, 8, 1, 'un tapete de caucho', 'una baldosa encerada'),
    ('un recipiente en un taller', 5, 30, 6, 3, 'una tabla rugosa', 'una lámina pulida'),
    ('un bulto en una rampa', 8, 36, 9, 2, 'una franja de madera áspera', 'un corredor liso'),
    ('un carrito para libros', 7, 40, 8, 1, 'un tramo de adoquines', 'un corredor de mármol'),
    ('una maleta con patines', 3, 42, 7, 2, 'una superficie de goma', 'un suelo pulido'),
    ('un bloque didáctico', 9, 32, 8, 3, 'una superficie rugosa de cartón', 'una superficie de plástico liso'),
    ('una caja de herramientas', 12, 56, 8, 2, 'una cinta de goma', 'una mesa lisa'),
    ('un paquete de materiales', 11, 45, 9, 1, 'un piso de textura áspera', 'un piso liso'),
]


def motion(case, index):
    object_, mass, distance, seconds, height, rough, smooth = case
    velocity = distance // seconds
    weight = mass * 10
    potential = weight * height
    context = (f'Un equipo observa {object_}, de masa {mass} kg. '
               f'El objeto recorre {distance} m en {seconds} s por un tramo recto.')
    items = [
        ('¿Cuál es su rapidez media en el tramo?', f'{velocity} m/s',
         [f'{distance} m/s', f'{distance * seconds} m/s', f'{velocity + 1} m/s'],
         f'Divide la distancia, {distance} m, por el tiempo, {seconds} s. Obtienes {velocity} m/s.'),
        ('Si la gravedad es aproximadamente 10 N/kg, ¿cuál es el peso del objeto?', f'{weight} N',
         [f'{mass} N', f'{weight + 10} N', f'{weight + mass} N'],
         f'Multiplica {mass} kg por 10 N/kg. Su peso es aproximadamente {weight} N.'),
        ('Cuando cesa el empuje, el objeto sigue un momento en movimiento. ¿Qué idea explica que no se detenga en ese instante?',
         'La inercia', ['La fusión del material', 'El aumento de su masa', 'El cambio del volumen del piso'],
         'La inercia explica que el movimiento tiende a mantenerse. Las fuerzas de resistencia pueden frenarlo después.'),
        (f'Ahora se eleva {height} m. Con gravedad de 10 N/kg, ¿cuánto aumenta su energía potencial gravitatoria?',
         f'{potential} J', [f'{potential + weight} J', f'{potential - weight // 2} J', f'{mass * height} J'],
         f'El aumento es masa × gravedad × altura: {mass} × 10 × {height} = {potential} julios.'),
        (f'El objeto se desliza sobre {rough} y sobre {smooth}, con igual rapidez inicial. '
         'Si el primer tramo ejerce más fricción, ¿dónde se espera una mayor distancia antes de detenerse?',
         'En el segundo tramo, con menor fuerza de fricción',
         ['En el primero, porque la fricción lo impulsa hacia delante',
          'En ambos por igual, aunque cambie la fuerza que se opone al movimiento',
          'En el primero, porque aumenta la masa del objeto'],
         'La fricción opuesta al deslizamiento reduce la rapidez. Si disminuye esa fuerza '
         'y las demás condiciones se mantienen, el objeto recorre más distancia antes de parar.'),
    ]
    stem, key, distractors, why = items[index]
    return f'{context}\n\n{stem}', key, distractors, why


MIXTURES = [
    ('un comedor escolar', 'azúcar fina', 'azúcar en terrones', 12, 200, 'una tapa fría sobre una jarra con agua tibia'),
    ('una estación de bebidas', 'sal fina', 'sal gruesa', 9, 150, 'una botella recién retirada de un refrigerador'),
    ('una cocina comunitaria', 'azúcar', 'azúcar en cristales grandes', 18, 300, 'la tapa fría de un recipiente con agua templada'),
    ('una cafetería', 'sal fina', 'sal en grano', 8, 100, 'la superficie externa de un vaso con hielo'),
    ('una clase de mezclas', 'azúcar pulverizada', 'azúcar en cubos', 24, 300, 'el exterior de una jarra muy fría'),
    ('una práctica de cocina', 'sal de mesa', 'sal en cristales grandes', 6, 200, 'un espejo que está cerca del vapor de agua'),
    ('un taller de alimentos', 'azúcar fina', 'azúcar de grano grueso', 16, 250, 'el metal frío de una bandeja en un ambiente húmedo'),
    ('una jornada de ciencias', 'sal fina', 'sal en cristales grandes', 10, 250, 'un vidrio frío sobre un recipiente de agua templada'),
    ('una panadería escolar', 'azúcar fina', 'azúcar de grano grueso', 14, 200, 'una cuchara fría cerca de una fuente de vapor de agua'),
]


def mixtures(case, index):
    place, solute, coarse, grams, milliliters, condensation = case
    concentration = grams * 1000 // milliliters
    context = (f'En {place}, un grupo prepara una disolución acuosa con {grams} g de {solute} '
               f'y ajusta el volumen final a {milliliters} mL. El sólido se disuelve por completo.')
    items = [
        ('¿Cómo se clasifica la disolución resultante a simple vista?',
         'Mezcla homogénea', ['Mezcla heterogénea', 'Sustancia pura elemental', 'Suspensión con partículas visibles'],
         'El sólido queda distribuido uniformemente a la escala observada, aunque en el líquido haya más de una sustancia.'),
        ('¿Cuál es la concentración expresada en gramos de soluto por litro de disolución?',
         f'{concentration} g/L', [f'{concentration + 10} g/L', f'{concentration - 5} g/L', f'{grams} g/L'],
         f'{milliliters} mL equivalen a {milliliters / 1000:g} L. '
         f'Al dividir {grams} g por ese volumen obtienes {concentration} g/L.'),
        (f'Se forman gotas de agua en {condensation}. ¿Qué cambio de estado explica su formación?',
         'Condensación de vapor de agua', ['Evaporación del líquido', 'Solidificación del agua', 'Fusión del metal o del vidrio'],
         'El vapor que llega a una superficie fría puede perder energía y convertirse en líquido.'),
        (f'Se compara {solute} con {coarse} de la misma composición. '
         'Con masa, temperatura y agitación iguales, ¿por qué se disuelven más rápido los granos finos?',
         'Presentan más superficie total en contacto con el agua',
         ['Tienen mayor densidad solo porque cambió el tamaño del grano',
          'Se convierten en una sustancia diferente antes de tocar el agua',
          'Disminuyen por sí solos el volumen del solvente'],
         'Para una misma masa de sólido, dividirlo en granos pequeños aumenta la superficie de contacto con el agua.'),
        ('Se pesa el sistema antes y después de disolver el sólido, con el mismo recipiente cerrado. '
         '¿Qué se espera para la masa total?',
         'La masa total permanece igual dentro de la precisión de la balanza',
         ['Se reduce exactamente en la masa de soluto que deja de verse',
          'Aumenta porque el agua ocupa más espacio',
          'Se reduce a la mitad al formarse una disolución'],
         'En el sistema cerrado no sale ni entra materia. El soluto sigue presente aunque no se distinga a simple vista.'),
    ]
    stem, key, distractors, why = items[index]
    return f'{context}\n\n{stem}', key, distractors, why


RESOURCE_CASES = [
    ('la escuela de una vereda', 'riego por goteo', 'riego por aspersión', 'agua usada', 'L', 30, 51,
     'humedad inicial del suelo', 'el costo y mantenimiento de cada sistema'),
    ('un conjunto de salones', 'lámparas LED', 'lámparas fluorescentes', 'energía consumida', 'Wh', 180, 270,
     'horas diarias encendidas', 'la iluminación que reciben las mesas'),
    ('una biblioteca', 'botellas rellenables', 'botellas desechables', 'residuos plásticos', 'g', 240, 490,
     'cantidad de visitantes', 'el agua y la energía usadas para lavar las botellas'),
    ('un comedor', 'una olla tapada', 'una olla destapada', 'energía consumida', 'Wh', 430, 580,
     'masa inicial de agua', 'el tiempo necesario para alcanzar la temperatura de cocción'),
    ('una cancha de barrio', 'lavado por aspersión dirigida', 'lavado con manguera abierta', 'agua usada', 'L', 48, 82,
     'área lavada', 'la calidad final de la limpieza'),
    ('una cooperativa escolar', 'envases retornables', 'envases de un solo uso', 'residuos descartados', 'g', 320, 640,
     'cantidad de entregas', 'el número de veces que se puede usar cada envase'),
    ('un laboratorio didáctico', 'termómetros recargables', 'termómetros con pilas desechables',
     'residuos de baterías', 'g', 18, 62, 'horas de uso', 'la precisión y la vida útil de los equipos'),
    ('un salón de exposiciones', 'ventilación con sensores', 'ventilación con horario fijo', 'energía consumida',
     'Wh', 750, 940, 'horario y ocupación del salón', 'la calidad del aire durante todo el día'),
    ('una feria escolar', 'señales impresas por ambos lados', 'señales impresas por un solo lado', 'papel usado',
     'g', 480, 810, 'cantidad y tamaño de los avisos', 'la legibilidad de los avisos para el público'),
]


def resources(case, index):
    place, first, second, measure, unit, low, high, control, missing = case
    difference = high - low
    context = (f'En {place}, se compara {first} con {second}. La primera opción registra {low} {unit} '
               f'y la segunda {high} {unit} en la variable «{measure}». Ambos datos cubren el mismo periodo.')
    items = [
        ('¿Qué opción obtuvo el menor valor en esa medición?', first,
         [second, 'Las dos registraron el mismo valor', 'Ninguna se registró por separado'],
         f'Al comparar {low} con {high} {unit}, el menor valor corresponde a la primera opción.'),
        ('¿Qué diferencia numérica registraron las dos opciones?', f'{difference} {unit}',
         [f'{high} {unit}', f'{high + low} {unit}', f'{difference + 1} {unit}'],
         f'La diferencia se obtiene restando {low} de {high}: {difference} {unit}.'),
        ('¿Qué condición conviene igualar al repetir la comparación?',
         f'La condición registrada como «{control}»',
         [f'Los valores observados de «{measure}»',
          'La tecnología utilizada en cada alternativa', 'El nombre o marca de cada alternativa'],
         f'Controlar «{control}» hace comparables las situaciones. «{measure}» es lo que se busca medir.'),
        ('¿Qué dato adicional ayudaría a tomar una decisión más completa?',
         f'{missing.capitalize()}',
         [f'La suma de los dos registros de {measure}', 'La posición de cada fila en el registro',
          'La longitud del nombre de las dos opciones'],
         f'Además de «{measure}», conviene comparar {missing}. La decisión puede depender de más de un criterio.'),
        ('¿Cuál conclusión respeta el alcance del estudio?',
         f'La primera opción registró un valor menor de «{measure}» en este periodo',
         ['La segunda opción es peor para cualquier objetivo',
          'Ambas opciones tendrán siempre exactamente las mismas mediciones',
          'La diferencia observada demuestra que ya se midieron todos los efectos'],
         f'El dato describe «{measure}» en la comparación informada: {low} frente a {high} {unit}. '
         'Hace falta medir otros periodos o criterios para extender la conclusión.'),
    ]
    stem, key, distractors, why = items[index]
    return f'{context}\n\n{stem}', key, distractors, why


DESIGNS = [
    ('germinación de semillas de rábano', 'cantidad de luz diaria', 'proporción de semillas germinadas',
     'cantidad de agua por bandeja', 'distinta temperatura entre las bandejas'),
    ('enfriamiento de agua en vasos', 'espesor de la funda aislante', 'temperatura final del agua',
     'temperatura inicial del agua', 'corrientes de aire solo junto a algunos vasos'),
    ('recorrido de carros de juguete', 'pendiente de la rampa', 'tiempo para recorrer un tramo fijo',
     'tipo de carro y superficie', 'impulsos manuales distintos al soltar el carro'),
    ('evaporación en bandejas de agua', 'tamaño de la superficie expuesta', 'volumen de agua perdido',
     'volumen inicial de agua', 'una corriente de aire que solo llega a una bandeja'),
    ('crecimiento de plántulas de fríjol', 'cantidad de agua por día', 'altura media de las plantas',
     'tipo de sustrato', 'una fuente de luz más cercana a un grupo'),
    ('disolución de sal de mesa', 'temperatura inicial del agua', 'tiempo hasta disolver la sal',
     'masa de sal y volumen de agua', 'diferentes tamaños de grano entre los grupos'),
    ('retención de agua en macetas', 'tipo de sustrato', 'volumen drenado después del riego',
     'tamaño de las macetas', 'niveles de compactación distintos para cada sustrato'),
    ('protección térmica de un modelo de vivienda', 'material de la cubierta', 'temperatura interior al final',
     'distancia a la lámpara', 'distinta posición del termómetro en cada modelo'),
    ('gasto de agua en un modelo de riego', 'forma de la boquilla', 'volumen de agua consumido',
     'duración de cada prueba', 'presiones iniciales distintas entre los ensayos'),
]


def designs(case, index):
    name, independent, dependent, control, confounder = case
    context = (f'En un estudio sobre {name}, se manipula «{independent}» y se registra «{dependent}». '
               f'El protocolo mantiene constante «{control}». El grupo descubre además {confounder}.')
    items = [
        ('¿Cuál es la variable independiente?', independent,
         [dependent, control, 'El número de repeticiones elegidas al final'],
         f'La variable independiente es «{independent}»: su valor se cambia de manera deliberada.'),
        ('¿Cuál es la variable dependiente?', dependent,
         [independent, control, 'La fecha de discusión del protocolo'],
         f'«{dependent}» es la respuesta que se registra para observar el efecto del tratamiento.'),
        ('¿Qué variable está controlada de forma explícita?', control,
         [independent, dependent, 'La variación entre las respuestas medidas'],
         f'Al mantener «{control}» constante, disminuye la posibilidad de que esa condición explique el resultado.'),
        ('¿Qué ajuste reduce la amenaza que detectó el grupo?',
         'Igualar esa condición extra entre grupos y repetir en condiciones comparables',
         ['Retirar el grupo de control y conservar una sola medición',
          'Cambiar a la vez la respuesta medida y todos los tratamientos',
          'Conservar el protocolo e ignorar la condición adicional'],
         f'La presencia de {confounder} ofrece otra posible causa. '
         'Igualar esa condición ayuda a atribuir diferencias al tratamiento.'),
        ('¿Qué plan permite revisar la consistencia de las mediciones?',
         'Repetir varias veces cada tratamiento con el mismo protocolo y comparar la variación',
         ['Registrar solo el resultado que más se acerca a la hipótesis',
          'Modificar dos instrucciones al cambiar cada tratamiento',
          'Medir cada grupo con criterios distintos para obtener más datos'],
         'Las repeticiones comparables permiten describir variación y detectar resultados atípicos.'),
    ]
    stem, key, distractors, why = items[index]
    return f'{context}\n\n{stem}', key, distractors, why


TIME_SERIES = [
    ('enfriamiento de agua', '°C', (80, 70, 63, 58), (80, 72, 67, 63)),
    ('carga restante de una batería de demostración', '%', (96, 84, 77, 72), (96, 90, 85, 81)),
    ('nivel de agua de un depósito', 'cm', (60, 52, 46, 43), (60, 54, 50, 47)),
    ('masa de agua restante en un recipiente', 'g', (140, 129, 121, 117), (140, 133, 128, 125)),
    ('temperatura de una placa al apagarse el calentador', '°C', (95, 82, 72, 65), (95, 87, 81, 76)),
    ('altura de agua del tanque de una maqueta', 'cm', (45, 38, 33, 31), (45, 41, 38, 36)),
    ('agua restante para dos boquillas en una demostración', 'mL', (250, 229, 214, 205), (250, 236, 227, 221)),
    ('distancia recorrida por minuto en una simulación de frenado', 'm', (42, 33, 27, 23), (42, 37, 34, 32)),
    ('temperatura de una baldosa a la sombra', '°C', (57, 50, 45, 42), (57, 54, 51, 49)),
]


def time_series(case, index):
    name, unit, first, second = case
    start, min1, min2, end = first
    second_end = second[-1]
    decline = start - end
    early = start - min1
    middle = min1 - min2
    last = min2 - end
    context = (f'Registro de {name}. Se midieron dos configuraciones al comienzo '
               f'y después de 1, 2 y 3 minutos.\nA: {", ".join(map(str, first))} {unit}.'
               f'\nB: {", ".join(map(str, second))} {unit}.')
    items = [
        ('¿En cuánto disminuyó la medición de A entre el inicio y el minuto 3?',
         f'{decline} {unit}', [f'{early} {unit}', f'{last} {unit}', f'{decline + 1} {unit}'],
         f'Compara los extremos de A: {start} − {end} = {decline} {unit}.'),
        ('¿En qué intervalo fue mayor la disminución de A?',
         'Del inicio al minuto 1', ['Del minuto 1 al minuto 2', 'Del minuto 2 al minuto 3',
                                   'Fue igual en los tres intervalos'],
         f'Las caídas sucesivas fueron {early}, {middle} y {last} {unit}. La primera fue la mayor.'),
        ('¿Qué comparación describe los datos del minuto 3?',
         f'A tiene un valor {second_end - end} {unit} menor que B',
         [f'A tiene un valor {second_end - end} {unit} mayor que B',
          'A y B tienen el mismo valor', 'En ese minuto falta la medición de B'],
         f'En el minuto 3, A registra {end} y B registra {second_end} {unit}.'),
        ('Se afirma que A disminuye a una tasa constante durante todo el registro. ¿Cómo se evalúa la afirmación?',
         'Los cambios por minuto son distintos y contradicen la tasa constante',
         ['Es suficiente comprobar que A desciende para confirmar una tasa constante',
          'Se confirma mirando solo el primer dato',
          'Los dos valores iniciales iguales prueban que las tasas son iguales'],
         f'Una tasa constante exigiría cambios iguales para intervalos iguales. Aquí se registran '
         f'{early}, {middle} y {last} {unit} en intervalos de un minuto.'),
        ('¿Qué conviene hacer antes de afirmar que el patrón seguirá luego del minuto 3?',
         'Medir minutos adicionales y repetir la comparación',
         ['Asignar al minuto 4 el promedio de las dos primeras mediciones',
          'Suponer que el último valor se mantiene para siempre',
          'Borrar el último registro para comparar solo valores iniciales'],
         'El registro termina en el minuto 3. Ampliar y repetir el seguimiento permite examinar la predicción.'),
    ]
    stem, key, distractors, why = items[index]
    return f'{context}\n\n{stem}', key, distractors, why


BLOCKS = [
    ('cimentacion', 'biologia', 'Relaciones en los ecosistemas', 'Reconoce quién obtiene y transfiere energía y cómo circula la materia.', [
        ('productores', 'Reconoce los productores', 'Identifica el organismo que incorpora energía luminosa a una cadena.'),
        ('consumidores', 'Ubica consumidores', 'Clasifica al consumidor según el alimento que obtiene.'),
        ('dependencias', 'Predice un efecto directo', 'Sigue el vínculo alimentario inmediato cuando disminuye un recurso.'),
        ('descomposicion', 'Explica la descomposición', 'Relaciona la degradación de restos con el reciclaje de materia.'),
        ('seguimiento-ecologico', 'Propón un seguimiento', 'Escoge un indicador que mida la recuperación de un vínculo alimentario.'),
    ], FOOD_WEBS, food_web),
    ('cimentacion', 'fisica', 'Movimiento, fuerzas y energía', 'Usa mediciones y modelos sencillos para explicar el movimiento de objetos.', [
        ('rapidez-media', 'Calcula rapidez media', 'Relaciona distancia y tiempo y comprueba que la unidad sea coherente.'),
        ('peso-y-masa', 'Distingue masa y peso', 'Usa la intensidad de gravedad para estimar la fuerza peso.'),
        ('inercia', 'Interpreta la inercia', 'Explica qué ocurre con un objeto en movimiento al cesar un empuje.'),
        ('energia-gravitatoria', 'Estima energía gravitatoria', 'Relaciona masa, cambio de altura y gravedad.'),
        ('friccion', 'Compara la fricción', 'Predice cómo cambia la distancia de frenado al cambiar la resistencia al deslizamiento.'),
    ], MOTION, motion),
    ('relacion', 'explicacion-fenomenos', 'Mezclas y cambios físicos', 'Usa modelos de partículas y mediciones para interpretar cambios cotidianos.', [
        ('homogeneidad', 'Clasifica una disolución', 'Describe cómo se distribuyen los componentes en una mezcla.'),
        ('concentracion', 'Calcula concentración', 'Relaciona gramos de soluto con litros de disolución.'),
        ('condensacion', 'Explica la formación de gotas', 'Conecta el enfriamiento del vapor con la aparición de agua líquida.'),
        ('superficie-contacto', 'Interpreta la velocidad de disolución', 'Compara superficies de contacto cuando se controla la masa.'),
        ('conservacion-masa', 'Comprueba la conservación de masa', 'Identifica los límites del sistema antes de comparar pesajes.'),
    ], MIXTURES, mixtures),
    ('relacion', 'ciencia-tecnologia-sociedad', 'Tecnología y uso de recursos', 'Compara alternativas en decisiones cotidianas con criterios medibles.', [
        ('comparacion-tecnologica', 'Compara dos alternativas', 'Elige la alternativa de menor valor para el criterio observado.'),
        ('diferencia-entre-mediciones', 'Cuantifica una diferencia', 'Calcula la magnitud de un cambio en sus unidades originales.'),
        ('condiciones-equivalentes', 'Haz comparable una medición', 'Identifica condiciones que deben mantenerse equivalentes entre alternativas.'),
        ('criterios-adicionales', 'Amplía los criterios de decisión', 'Propón una segunda medición relevante al comparar tecnologías.'),
        ('alcance-de-decision', 'Limita una conclusión', 'Restringe la inferencia a las condiciones realmente medidas.'),
    ], RESOURCE_CASES, resources),
    ('maestria', 'indagacion', 'Diseño de experimentos', 'Diseña comparaciones que permitan evaluar explicaciones y predicciones.', [
        ('variable-independiente', 'Identifica qué se manipula', 'Distingue la variable que el diseño modifica de las que observa o conserva.'),
        ('variable-dependiente', 'Identifica qué se mide', 'Vincula la respuesta medida con la pregunta del estudio.'),
        ('variable-controlada', 'Identifica un control', 'Distingue las condiciones constantes de la variable manipulada.'),
        ('factores-de-confusion', 'Corrige un factor de confusión', 'Controla una causa alternativa antes de interpretar diferencias.'),
        ('repeticiones', 'Planea repeticiones comparables', 'Evalúa la consistencia al repetir cada tratamiento con el mismo protocolo.'),
    ], DESIGNS, designs),
    ('maestria', 'analisis-datos', 'Datos experimentales y predicciones', 'Relaciona tendencias, cambios y alcance de los registros.', [
        ('cambio-total', 'Calcula el cambio total', 'Usa mediciones iniciales y finales para cuantificar un cambio.'),
        ('intervalos', 'Compara cambios por intervalo', 'Examina diferencias entre puntos, respetando la duración de los intervalos.'),
        ('dos-series', 'Cruza dos series', 'Compara valores correspondientes a un mismo momento.'),
        ('tasa-constante', 'Contrasta una tasa constante', 'Busca cambios iguales en intervalos iguales para evaluar un modelo.'),
        ('prediccion-validable', 'Comprueba una predicción', 'Planea mediciones adicionales para contrastar una extrapolación.'),
    ], TIME_SERIES, time_series),
]


LESSON_TEXT = {
    'productores': (
        'Una cadena alimentaria registra por dónde pasa la energía. En una cadena que comienza con fotosíntesis, el productor convierte energía de la luz en energía química almacenada en materia orgánica.',
        'En la cadena pasto → conejo → zorro, el pasto incorpora energía de la luz. El conejo recibe parte de esa energía al alimentarse.',
    ),
    'consumidores': (
        'Un consumidor obtiene energía al alimentarse de otros organismos. Su nivel depende del vínculo que se describe: es primario si consume productores y secundario si consume consumidores primarios.',
        'Si una oruga come las hojas de un árbol y un ave come la oruga, la oruga es el consumidor primario.',
    ),
    'dependencias': (
        'Un cambio en un productor altera primero la disponibilidad de alimento de quienes dependen de él directamente. Para extender la predicción a otro nivel, hace falta saber si existen alimentos alternativos.',
        'Si cae la cantidad de semillas y las aves usan una sola fuente, su disponibilidad de alimento baja primero. Hace falta medir para saber cómo responde su población.',
    ),
    'descomposicion': (
        'Algunos hongos y bacterias degradan la materia de organismos muertos y desechos. Parte de la materia vuelve al suelo, al agua o al aire y puede incorporarse a otros procesos del ecosistema.',
        'En una compostera, el material de hojas y cáscaras se transforma en sustancias más sencillas. Parte de los nutrientes permanece en el material que se puede aportar al suelo.',
    ),
    'seguimiento-ecologico': (
        'Un indicador es una medición que responde a una pregunta concreta. Para evaluar recuperación ecológica, conviene registrar más de un punto y comparar fechas y ambientes semejantes.',
        'Si se siembran plantas junto a un sendero, se puede comparar su cobertura y la presencia de insectos que las visitan, antes y después de la siembra en tramos equivalentes.',
    ),
    'rapidez-media': (
        'La rapidez media es la distancia total recorrida dividida por la duración completa del recorrido. Una pausa cuenta dentro de la duración si hace parte del intervalo.',
        'Un carrito recorre 18 m en los primeros 4 s y permanece quieto 2 s. En todo el intervalo recorre 18 m en 6 s, así que su rapidez media es 3 m/s.',
    ),
    'peso-y-masa': (
        'La masa se mide en kilogramos. El peso es la fuerza gravitatoria y se expresa en newtons. Para estimarla, multiplica la masa por la intensidad de gravedad del lugar.',
        'Cerca de la superficie terrestre, con 10 N/kg como aproximación, un objeto de 5 kg pesa unos 50 N.',
    ),
    'inercia': (
        'Un objeto conserva su velocidad si la fuerza total sobre él es cero. Cuando se retira el empuje, las fuerzas de resistencia siguen actuando y pueden reducir su velocidad.',
        'Una pelota en movimiento continúa después de salir del pie. Se detiene más adelante porque interactúa con el suelo y el aire.',
    ),
    'energia-gravitatoria': (
        'En un mismo lugar, el cambio de energía potencial gravitatoria depende de la masa y de cuánto sube o baja el objeto. La referencia de altura se elige antes de comparar.',
        'Elevar 2 kg en 3 m con 10 N/kg de gravedad aumenta la energía potencial en 60 J. Doblar la altura con la misma masa duplica ese cambio.',
    ),
    'friccion': (
        'La fricción entre superficies que se deslizan se opone a su movimiento relativo. Una comparación debe mantener iguales las condiciones iniciales y distinguir el deslizamiento del rodamiento.',
        'Dos bloques iguales parten con la misma rapidez. Si uno se frena antes en una superficie horizontal más rugosa, esa observación es compatible con mayor fricción.',
    ),
    'homogeneidad': (
        'Una mezcla homogénea muestra composición uniforme a la escala observada. Sus componentes siguen presentes aunque a simple vista formen una sola fase.',
        'Agua con sal disuelta se ve uniforme. Si una parte de la sal queda como cristales en el fondo, el sistema observado tiene dos fases.',
    ),
    'concentracion': (
        'La concentración en g/L se calcula dividiendo los gramos de soluto por los litros de disolución final. Usar el volumen del agua antes de mezclar puede dar otro resultado.',
        'Cinco gramos de soluto en 250 mL de disolución corresponden a 5 g ÷ 0,25 L, es decir, 20 g/L.',
    ),
    'condensacion': (
        'Un gas puede condensarse cuando el ambiente favorece su paso a líquido. El agua de una gota que aparece por fuera de un vaso frío suele provenir del vapor presente en el aire.',
        'Al acercar una tapa fría al vapor de agua, aparecen gotas en su cara inferior porque parte del vapor pierde energía en la superficie.',
    ),
    'superficie-contacto': (
        'Los granos pequeños suelen ofrecer más superficie total de contacto que los granos grandes de la misma masa. Esto afecta la rapidez de disolución y debe distinguirse de cuánto se puede disolver al final.',
        'Dos muestras de azúcar de 10 g se agitan en igual cantidad de agua. La pulverizada puede disolverse antes aunque ambas tengan la misma masa.',
    ),
    'conservacion-masa': (
        'Para comparar la masa antes y después de un cambio, se define qué entra y sale del sistema. Cuando el recipiente permanece cerrado, la desaparición visual de un sólido no implica pérdida de materia.',
        'Si un recipiente cerrado con agua y sal pesa 550 g antes de agitarse, la balanza debería seguir mostrando aproximadamente 550 g cuando la sal se disuelva.',
    ),
    'comparacion-tecnologica': (
        'Para elegir entre alternativas identifica la variable que cuantifica el criterio. Usa mediciones con las mismas unidades y en condiciones comparables.',
        'Si dos lámparas iluminan igual una mesa durante cinco horas y una consume 100 Wh frente a 140 Wh, la primera registra menor consumo en esa prueba.',
    ),
    'diferencia-entre-mediciones': (
        'La diferencia absoluta conserva la unidad original. Un cambio porcentual también necesita un valor inicial de referencia, por lo que responde una pregunta distinta.',
        'Si un sistema usa 55 L y otro 40 L durante la misma tarea, la diferencia es 15 L. El porcentaje depende de cuál sistema se tome como referencia.',
    ),
    'condiciones-equivalentes': (
        'Una comparación útil mantiene equivalentes variables que podrían cambiar el resultado por sí solas. Seguir el mismo periodo es una condición y puede requerirse controlar otras.',
        'Para comparar el gasto de dos métodos de riego, usa parcelas de extensión y humedad inicial parecidas y registra el agua que emplea cada método.',
    ),
    'criterios-adicionales': (
        'Una tecnología puede mejorar una medición y empeorar otra. Antes de elegir, conviene formular qué condiciones se deben satisfacer además del objetivo principal.',
        'Para seleccionar un envase reutilizable conviene calcular cuántos usos resiste y cuánta agua requiere lavarlo, además de comparar residuos descartados.',
    ),
    'alcance-de-decision': (
        'Los resultados sustentan conclusiones sobre el periodo, los lugares y el criterio medido. Para extender una conclusión es necesario observar otras condiciones relevantes.',
        'Si un patio gasta menos agua en la primera semana con un método nuevo, el registro respalda el ahorro observado durante esa semana.',
    ),
    'variable-independiente': (
        'La variable independiente es el factor que cambia de manera deliberada para comparar condiciones. El diseño debe expresar cuáles valores tomará y cómo se aplicarán.',
        'Al medir el enfriamiento con fundas de 1 cm y 3 cm, el espesor de la funda es la variable independiente.',
    ),
    'variable-dependiente': (
        'La variable dependiente es el resultado que se registra para evaluar el efecto de un tratamiento. Una definición operativa indica la unidad y el momento de medición.',
        'Si se comparan rampas al medir el tiempo de un carrito en recorrer dos metros, el tiempo es la variable dependiente.',
    ),
    'variable-controlada': (
        'Una variable de control se mantiene equivalente entre condiciones. Se elige porque podría afectar el resultado si cambiara junto con la variable independiente.',
        'Para comparar la evaporación de dos recipientes, comenzar con el mismo volumen distingue mejor el efecto del área superficial.',
    ),
    'factores-de-confusion': (
        'Un factor de confusión cambia junto con el tratamiento y también puede cambiar la respuesta. Al igualarlo o distribuirlo de forma comparable, disminuye la ambigüedad de la conclusión.',
        'Si cada tipo de cubierta está a una distancia distinta de la lámpara, la temperatura final puede depender de la distancia. Repite la prueba con las cubiertas a igual distancia.',
    ),
    'repeticiones': (
        'La repetición conserva las instrucciones y aplicaciones del tratamiento. Comparar resultados de varias mediciones permite describir variación y detectar si una medición se aleja del patrón.',
        'Mide tres veces cada espesor de funda con el mismo volumen y la misma temperatura inicial. Registra las tres temperaturas finales para comparar dispersión.',
    ),
    'cambio-total': (
        'El cambio con signo se calcula como valor final menos valor inicial. Si se pide cuánto disminuyó una magnitud, se usa la diferencia positiva entre el inicio y el final.',
        'Pasar de 72 °C a 61 °C equivale a un cambio de −11 °C y a una disminución de 11 °C.',
    ),
    'intervalos': (
        'Para comparar la rapidez de cambio usa diferencias en intervalos de igual duración, o divide cada diferencia por la duración que le corresponde.',
        'Si un depósito baja 10 cm en 2 min y luego 6 cm en 1 min, las disminuciones medias son 5 y 6 cm/min respectivamente.',
    ),
    'dos-series': (
        'Para comparar dos series, alinea las observaciones de un mismo momento, usa la misma unidad y comprueba si partieron de condiciones comparables.',
        'Si en el minuto 4 un recipiente marca 31 °C y el otro 36 °C, el primero está 5 °C más frío en ese minuto.',
    ),
    'tasa-constante': (
        'Con una tasa constante se espera el mismo cambio en intervalos de igual duración. Que una variable siempre suba o siempre baje solo indica la dirección de su cambio.',
        'Las lecturas de 60, 54 y 51 cm tomadas cada minuto bajan 6 cm y 3 cm. En ese intervalo no describen una tasa constante.',
    ),
    'prediccion-validable': (
        'Una predicción debe indicar qué dato podría apoyarla o cuestionarla. Repetir la medición y ampliar el intervalo permite comprobar si un patrón inicial se sostiene.',
        'Si el nivel baja durante tres minutos, una predicción concreta podría ser que baje otros 2 cm en el cuarto. Registra un dato en ese minuto y vuelve a medir en otro ensayo.',
    ),
}


def build():
    result = []
    for block in BLOCKS:
        for lesson in lessons_for_block(*block):
            lesson['explanation'], lesson['example'] = LESSON_TEXT[lesson['id']]
            result.append(lesson)
    return result
