# Producción editorial de ICFES Master a partir de recursos locales

**Propuesta para ejecutar por lotes.** La aplicación recibe lecciones y preguntas publicadas y versionadas. El trabajo pesado de clasificación, extracción, generación y revisión ocurre antes de publicar. Consultar una lección nunca ejecuta OCR ni llama a un modelo de IA.

## Punto de partida

El inventario de `materiales-icfes` registró **776 archivos y 3,50 GB** en el equipo. Incluye **527 PDF** con 3,37 GB, **207 imágenes** con 122,6 MB y **42 archivos** de otros tipos. La medición usó rutas, extensiones y tamaño, excluyó enlaces simbólicos y no leyó el contenido ni calculó duplicados.

Hay **278 archivos y 1,64 GB** bajo una ruta rotulada como material filtrado. Ese grupo queda en cuarentena. Los otros **498 archivos y 1,85 GB** aún requieren identificar su origen y los usos permitidos. El volumen de la biblioteca mide el trabajo de inventario, no la cantidad de contenido que puede publicarse.

- Registrar para cada fuente su identificador, ruta privada, hash SHA-256, versión, autor, procedencia, enlace, fecha y autorización documentada. Permitir usos distintos para referencia editorial interna, generación de material original, reproducción y distribución comercial. Un permiso ausente deja la fuente pendiente.
- Usar marcos y orientaciones oficiales como referencia para organizar las competencias y remitir al estudiante a los cuadernillos oficiales cuando corresponda. Producir explicaciones, datos, situaciones, ilustraciones y opciones propias o con licencia compatible. La Caja de Herramientas es de acceso público y algunos cuadernillos prohíben expresamente su reutilización con fines de lucro. Leer los términos del documento concreto antes de incluirlo en una edición de pago. [Caja de Herramientas del ICFES](https://www.icfes.gov.co/caja-de-herramientas-saber-11/practica/) · [Ejemplo de cuadernillo oficial con términos de uso](https://www.icfes.gov.co/wp-content/uploads/2026/04/09-Marzo_Cuadernillo-de-Preguntas-Matematicas-Saber-11-2026.pdf)
- Mantener la biblioteca original, sus rutas y su registro fuera de repositorios públicos, solicitudes a proveedores de IA y paquetes de la app. Vincular a una política comercial solo material propio o con permiso compatible.

### Correr el inventario local

Desde la raíz de WEB-ICFES-Master, con Python 3.11 o posterior, el resumen agrega los archivos por extensión y estado. La salida estándar es JSON.

```bash
python3 scripts/inventario-materiales.py ../materiales-icfes --solo-resumen
```

Para crear un registro detallado en una carpeta privada existente fuera de la biblioteca, usar `--salida`. Esto crea un archivo nuevo. El JSON detallado contiene rutas relativas y debe permanecer privado.

```bash
python3 scripts/inventario-materiales.py ../materiales-icfes --salida /ruta/privada/inventario.json
```

La opción `--sha256` lee bytes de archivos regulares que estén fuera de cuarentena para agrupar duplicados exactos. Las rutas marcadas como filtradas por nombre quedan en el resumen sin abrir el archivo ni calcular su huella. Quedar pendiente de procedencia sigue exigiendo registrar el uso permitido antes de extraer.

## Currículo que guía la generación

Usar dos referencias con funciones distintas. Los **Derechos Básicos de Aprendizaje y estándares del MEN** ubican los aprendizajes previos por grado o grupo de grados. Los **marcos del ICFES** establecen qué capacidad debe demostrar la persona en Saber 11 y cómo se observa. Para Inglés, usar la progresión del **currículo sugerido del MEN** y los tipos de tarea de la edición del ICFES elegida. [DBA de Colombia Aprende](https://colombiaaprende.edu.co/contenidos/coleccion/derechos-basicos-de-aprendizaje) · [Estándares básicos del MEN](https://www.mineducacion.gov.co/1621/article-116042.html) · [Currículo sugerido de Inglés de 6.º a 11.º](https://eco.colombiaaprende.edu.co/wp-content/uploads/2021/09/Esquema-Curricular-Espa_RevMEN.pdf) · [Marcos de Saber 11](https://www.icfes.gov.co/marcos-de-referencia-examen-saber-11/)

Organizar el catálogo en **área → módulo → habilidad → lección**, con prerrequisitos entre habilidades. Registrar tanto el grado de referencia como la dificultad del ejercicio. Un desafío complejo de fracciones puede servir de refuerzo a una persona de 11.º. El diagnóstico abre la ruta donde faltan prerrequisitos y la siguiente recomendación se calcula sobre habilidades dominadas.

Cada ficha de habilidad tiene un ID estable, su referencia curricular, los prerrequisitos y un criterio observable. A un objetivo de Saber 11 asignar la competencia, afirmación y evidencia vigente cuando el marco las define. Para Inglés conservar el nivel, tipo de tarea y dimensión conforme al marco. Una regla de compilación comprueba IDs únicos, referencias válidas y ausencia de ciclos. Un caso de mapeo ilustrativo enlaza fracciones → razones → proporción → escala geométrica → semejanza → decisión en contexto.

Este es un **ejemplo de progresión** para construir la matriz inicial, sujeto a cotejo con la referencia curricular de cada ficha. Cada renglón cubre Matemáticas, Lectura Crítica, Ciencias Naturales, Sociales y Ciudadanas e Inglés, en ese orden.

- **6.º.** Fracciones y medidas; información literal y propósito de avisos; observación y clasificación; acuerdos de convivencia; avisos breves y vocabulario cotidiano.
- **7.º.** Razones y porcentajes; inferencias con evidencia textual; tablas de experimento; perspectivas de distintos actores; instrucciones, horarios y diálogo breve.
- **8.º.** Proporcionalidad y funciones lineales; relaciones entre párrafos e inferencias; variables y comparación de experimentos; lectura de mapas y fuentes; textos cortos con intención y contexto.
- **9.º.** Semejanza y probabilidad; evaluación de argumentos; interpretación de gráficas experimentales; comparar perspectivas y explicaciones históricas; cohesión y comprensión de textos breves.
- **10.º.** Modelación y representación de datos; contraste de fuentes y supuestos; explicar un fenómeno con un modelo; evaluar decisiones y efectos; inferencias y vocabulario en contexto.
- **11.º y avanzado.** Integrar representaciones y justificar decisiones; sintetizar argumentos bajo tiempo; escoger evidencia y evaluar explicaciones; analizar conflictos y efectos interdependientes; resolver tareas de lectura de la edición elegida.

Dentro de cada habilidad, la lección explica una idea, muestra un ejemplo resuelto, ofrece práctica guiada y cierra con una comprobación. Reusar esa plantilla evita escribir desde cero decenas de variantes de la misma idea. La dificultad editorial se inicia con **guiada, transferencia y reto**. Después se ajusta con evidencia de uso, independiente del grado de referencia y del nivel de desempeño oficial.

## Flujo local de producción

1. **Inventariar y clasificar por lotes.** Volcar el registro en SQLite y una vista CSV para revisar sin instalar un panel. Calcular SHA-256 una vez por archivo leído localmente y registrar los duplicados exactos como alias. Separar revisión de permisos y clasificación pedagógica. En la etapa de extracción, agrupar las versiones casi idénticas por similitud de texto, conservando el vínculo para auditoría.
2. **Extraer solo fuentes habilitadas.** Empezar por metadatos de PDF y texto con `pdfinfo` y `pdftotext -layout`, disponibles en este equipo. Aplicar OCR únicamente a las páginas sin texto utilizable. Tesseract u OCRmyPDF se evaluarían en un entorno local, con español e inglés y un lote pequeño, porque sus ejecutables no estaban disponibles en la inspección. Marcar símbolos ambiguos, fórmulas, tablas, columnas y leyendas para contrastarlos con la página original. Para los formatos tabulares, importar los campos válidos como datos, manteniendo hojas, unidades y referencias. Una conversión deficiente se conserva para revisión o descarte.
3. **Normalizar por fragmento.** Guardar texto, página o fila, unidad, revisión de extracción y etiquetas de área y habilidad. Cortar por sección, pasaje, tabla o pregunta. Mantener juntas una figura y su leyenda y las páginas necesarias de un mismo estímulo. Indexar primero con búsqueda de texto y etiquetas en SQLite FTS5. Añadir búsqueda semántica solo si el piloto pierde evidencia pertinente y el indicador de recuperación justifica el costo.
4. **Componer lotes pequeños por habilidad.** Seleccionar fragmentos con uso autorizado, presupuesto de longitud y diversidad de fuentes. Pasar al generador la ficha curricular y los fragmentos necesarios, con IDs y localizadores. Crear ejemplos originales cuando no haya material reutilizable. Mantener la extracción y el modelo local como opción inicial. Para usar un proveedor externo, sacar del equipo solo fragmentos con autorización para ese uso.
5. **Generar con salida estructurada.** Solicitar un borrador de lección, bloque de explicación, ejemplo resuelto y preguntas según la evidencia objetivo. Exigir que el borrador declare los hechos o resultados utilizados y su referencia interna. El compilador valida tipos, IDs, límites, precedencias y bloques conocidos. Guardar intentos con huella acumulada de fuente, versión de la plantilla, versión del generador y ficha curricular para que un lote sea reanudable y se regenere únicamente lo que cambió.
6. **Examinar antes de aprobar.** Pasar controles automáticos de contenido y una revisión humana concentrada en decisiones de calidad. Poner los errores en una cola con motivo y responsable. La salida editorial privada conserva referencias; el artefacto público incluye bloques aprobados y créditos cuando corresponda.
7. **Compilar y probar la edición.** Emitir JSON versionado, banco público de práctica local, manifiesto y recursos de distribución. Probar la misma revisión en web y móvil, a 320 px, con texto grande, lector de pantalla y modo sin conexión. Validar el paquete en local antes de integrarlo con Supabase. [Contrato y entrega de contenido de cursos](cursos-saber-11-v1.md)

Los archivos fuente y las páginas derivadas se guardan una sola vez por hash. Cada paso guarda su resultado y el error si falla. Un cambio de licencia, enunciado, respuesta o parser vuelve obsoletos solo los elementos que dependen de esa revisión. Las fuentes rechazadas nunca forman parte de la búsqueda para generación.

### Datos de una tarea de generación

Una solicitud interna identifica qué se quiere enseñar, con qué evidencia y qué salida se espera. Los códigos del ejemplo son locales. En una ficha real se relacionan con las referencias oficiales verificadas.

```json
{
  "taskId": "mat-semejanza-reto-01",
  "skillId": "mat-geometria-semejanza",
  "gradeBand": "8-9",
  "targetEvidence": "resolver-medida-con-razon-de-lados-correspondientes",
  "prerequisites": ["mat-razones", "mat-proporciones"],
  "difficulty": "transferencia",
  "references": [
    {
      "sourceId": "ref-equipo-geometria-01",
      "sourceRevision": "1",
      "locator": "seccion-2",
      "use": "original-or-authorized"
    }
  ],
  "requiredBlocks": ["diagram", "formula", "text"],
  "questionPolicy": {
    "count": 4,
    "type": "single-choice",
    "requireSolution": true,
    "requireDistractorReason": true
  }
}
```

La plantilla del generador le pide resolver el problema antes de crear distractores, declarar toda suposición relevante, citar solo IDs de referencia presentes en la solicitud y devolver un estado de revisión cuando la evidencia no alcance. El generador entrega datos para dibujar. El lector usa primitivas permitidas, dimensiones acotadas y texto alternativo; nunca ejecuta código generado ni interpreta HTML arbitrario.

Conviene conservar dos piezas distintas: la **plantilla pedagógica reutilizable** y cada **revisión publicada**. Por ejemplo, una plantilla de semejanza parametriza el factor de escala y las medidas. La validación exacta con fracciones verifica razón, unidad, cotas del dibujo y respuesta única. Aprobar una plantilla permite regenerar variantes dentro del rango verificado. Un contexto nuevo, una figura distinta o una habilidad nueva vuelve a revisión.

## Banco de preguntas por alcance

Todas las preguntas comparten un banco de revisiones. Cada revisión conserva ID, habilidad, evidencia, nivel, estímulo, opciones, respuesta, explicación, clase de error motivando cada distractor, procedencia y clave de familia. Mantener el estímulo compartido como un grupo ordenado con un solo recurso. Fijar las revisiones y la semilla por intento para que una persona pueda revisar lo que efectivamente contestó.

- **Evaluación por lección.** Grupo pequeño alrededor del objetivo, con un ejercicio inmediato y otro de transferencia. Retroalimentación explicativa en la práctica. Una pregunta fallada vincula a la idea o bloque que la aclara. Si hay variantes, separar familias para evitar mostrar el mismo ejercicio con números cambiados.
- **Evaluación por área.** Ensamble por cupos de competencia, evidencia, dificultad y tipo de estímulo. Registrar qué cupos faltan y evitar rellenarlos con duplicados. Elegir la forma con una semilla reproducible y mantener juntos los ítems que dependen de un mismo pasaje, mapa o gráfica.
- **Simulacro global.** Definir un plano versionado para calendario y cuadernillo. Incluir sesiones, tiempos, número de preguntas por área, distribución de estímulos y las variantes accesibles ofrecidas. Tomar esos datos de la guía oficial seleccionada y revisar el plano en cada actualización. Las primeras formas se pueden marcar como simulacro corto y mostrar desempeño de práctica por área. Una estimación de puntaje equivalente requiere una calibración distinta. [Guía de orientación Saber 11](https://www.icfes.gov.co/evaluaciones-icfes/saber-11/guia-de-orientacion-examen-saber-11/) · [Infografía oficial de generalidades](https://www.icfes.gov.co/wp-content/uploads/2025/09/15-septiembre-infografia-generalidades-examen-saber-11.pdf)

Para calificar, comprobar que la solución calcula exactamente una opción, que distractores y correctas difieren en significado y que la posición se distribuye al ensamblar. Validar que imágenes y alternativas accesibles dan las mismas pistas, sin revelar el resultado. Las explicaciones de un simulacro aparecen al entregarlo. Mantener separadas las revisiones con claves de práctica personal offline y las destinadas a cualquier evaluación competitiva.

## Revisión viable para una persona

1. **Antes de producir volumen**, revisar al menos una ficha de evidencia y el primer ejemplo de cada habilidad, además de todas las plantillas nuevas. En la cola de revisión, mostrar objetivo, fragmento citado, enunciado, solución, distractores y una vista previa web y móvil juntos.
2. **Después de aprobar una plantilla verificable**, revisar una muestra inicial de una de cada diez variantes de bajo riesgo. Mantener revisión completa en preguntas interpretativas, pasajes y experimentos nuevos, afirmaciones normativas, figuras ambiguas, desacuerdos entre revisiones o incertidumbre de permisos. El chequeo de un segundo modelo detecta discrepancias, pero los resultados de una ecuación o las relaciones de una figura se verifican de forma determinista cuando sea posible.
3. **Si aparece un error crítico**, detener la publicación de la familia, corregir la plantilla, revisar el lote completo y generar una revisión nueva. Son errores críticos una respuesta incorrecta o múltiple, un concepto falso, un uso sin permiso, un dato que falta para resolver la pregunta o una alternativa accesible que cambia el reto.
4. **Tras el piloto**, medir aciertos, abandonos, tiempo activo, distractores elegidos y reportes, sin registrar datos personales innecesarios. Registrar resultados con intentos válidos por revisión, no por persona identificable en el informe editorial. Mantener la dificultad como provisional con muestras pequeñas. Si hay suficiente tráfico, revisar proporción de acierto, discriminación y distractores antes de usar esas estadísticas para equilibrar formularios. Excluir intentos repetidos del cálculo según la regla de calibración.

Como objetivo inicial, hacer **un piloto de seis lecciones y 24 preguntas**. Probar dos rutas con medios distintos. Matemáticas puede cubrir razones, escala y semejanza con fórmulas y diagramas generados. Lectura Crítica puede cubrir información literal, inferencia y argumento con pasajes originales. Reservar dos lecciones de revisión y un simulacro corto para comprobar navegación, ensamble y resultados sin agotar el banco. La siguiente entrega añade un módulo equivalente para Ciencias, Sociales e Inglés antes de aumentar la densidad por grado.

Aceptar el piloto si la estructura y el render pasan en ambos clientes, toda pregunta tiene una solución defendible y todo contenido tiene un permiso registrado. Medir minutos por fuente aprobada, por plantilla y por pregunta aceptada. Si una familia requiere reescritura frecuente, cambiar su ficha o plantilla antes de agregar cientos de variantes. Así se puede priorizar el siguiente lote mediante datos reales en vez de prometer un calendario antes de medirlo.

## Costos y operación después del piloto

Presupuestar **producción editorial** y **entrega al estudiante** por separado. En producción medir páginas OCR, fragmentos buscados, tokens enviados al generador, lotes repetidos y minutos de revisión. Por edición, calcular costo por lección y pregunta aceptadas. El volumen de los PDF solo influye mientras se procesa la biblioteca. Con tarifas verificadas al elegir proveedor, sumar `horas de revisión × tarifa/hora`, `páginas OCR × costo/página`, `tokens de entrada y salida × sus tarifas` y el retrabajo en pesos. Dividir el total por los ítems aceptados para comparar lotes con distinta tasa de rechazo. Empezar por texto extraíble y bloques dibujados por código. Deduplicar y cachear cada paso antes de contratar capacidad adicional.

En entrega, comparar una sesión de 100 lecciones con caché fría, calentada y paquete descargado. Medir solicitudes de lecciones, medios y progreso por separado. En vez de copiar los GB originales, publicar solo la edición aprobada en paquetes por módulo y revisión. En la práctica de un paquete ya descargado, el contenido y los diagramas se leen del dispositivo. El progreso puede sincronizarse en lote cuando haya conexión. [Plan de caché, sincronización y gasto](cursos-saber-11-v1.md#cach%C3%A9-sincronizaci%C3%B3n-y-gasto)

La primera automatización a desarrollar es **inventario local → permisos → extracción de un lote aprobado → borrador → vista de revisión**. La generación masiva y la integración en producción quedan condicionadas a validar ese recorrido y sus costos con el piloto.
