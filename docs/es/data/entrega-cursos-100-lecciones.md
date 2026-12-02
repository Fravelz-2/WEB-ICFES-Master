# Entrega de contenido para 100 lecciones al día

## Qué está pasando hoy

La ruta de aprendizaje ya usa un catálogo ligero para listar lecciones. Obtiene el cuerpo completo por ID cuando abre una lección que no tiene en memoria. En web, `useLessonFromRoute` conserva lecciones mientras vive la aplicación. En Flutter, Riverpod reutiliza el resultado del proveedor dentro del proceso. Estos mecanismos ayudan cuando se vuelve a abrir el mismo contenido. Cien lecciones distintas sin contenido local todavía pueden causar hasta cien lecturas de detalle, además de los recursos visuales que el cliente deba descargar. Algunos flujos de preguntas ya agrupan lecturas mediante `loadLessonQuizQuestionsBatch`.

El prototipo tiene cinco lecciones y permite comprobar el lector con datos locales. Está listo para probar formatos y navegación. Empaquetar los cursos reales y descargar revisiones sigue siendo trabajo de integración.

## Decidir qué se dibuja

- **Geometría, rectas numéricas y ejes.** Usar `diagram` con polígonos, líneas continuas o discontinuas, círculos, arcos, puntos y rótulos. El formato también permite representar figuras compuestas, rejillas, escalas y esquemas sencillos con las mismas primitivas.
- **Valores comparables o series numéricas.** Enviar datos y unidades para dibujar la gráfica en el cliente. Mantener la tabla de valores como alternativa. Añadir tipos como dispersión, histogramas y diagramas de caja cuando haya ejemplos curriculares para validarlos.
- **Fórmulas y tablas.** Usar TeX acotado o celdas estructuradas. La lectura verbal de una fórmula y los encabezados de la tabla viajan con el contenido.
- **Esquemas narrativos.** Para líneas de tiempo, árboles de probabilidad, diagramas de fuerzas, circuitos simples o mapas esquemáticos, comenzar con datos y conectores. Un tipo especializado debe aparecer cuando los rótulos necesitan ajustarse automáticamente a textos largos.
- **Fotos, documentos y mapas complejos.** Conservar el medio original cuando sus detalles son la evidencia de la pregunta. Publicar variantes por ancho, con hash, dimensiones, crédito, descripción y un límite explícito por recurso. Usar imágenes optimizadas con compresión adecuada para foto o línea fina. Comparar legibilidad antes de publicar.

El navegador dibuja las figuras vectorialmente y Flutter usa su propio lienzo. Los clientes entienden datos JSON del contrato, con un conjunto cerrado de formas, colores semánticos, hasta 100 primitivas y coordenadas relativas a un lienzo acotado. El origen es la esquina superior izquierda. Los ángulos de un arco avanzan en sentido horario desde la derecha. Verificar puntos dentro del lienzo, arcos y radios, cortes de rótulos a 320 px y contraste en ambos temas. El contenido distribuido lleva datos, no código ejecutable. [Esquema de contenido del prototipo](cursos-saber-11-muestra.schema.json)

**Medición del ejemplo.** El PNG anterior de triángulos pesaba **12.371 bytes**. El bloque que lo sustituye pesa **1.284 bytes** como JSON compacto o **468 bytes** comprimido individualmente con gzip. El tamaño real dentro de un paquete depende del resto de los bloques y su compresión. En el prototipo, la figura se genera sin una petición de imagen. El mismo bloque aparece en la lección y la primera pregunta de Matemáticas.

## Cambios comprobados en el lector

- **Web.** A 320 px, el primer párrafo quedó a 557 px desde el inicio de la página, frente a 808 px antes de compactar la navegación. El estudiante puede cambiar de materia, ampliar figuras, saltar entre preguntas y conservar su práctica al volver a cargar. En el navegador, 100 cambios entre las cinco lecciones de muestra ya cargadas generaron cero solicitudes adicionales. El ensayo usó el catálogo incluido en la app.
- **Móvil.** El botón de práctica queda a la vista mientras se lee. Al regresar desde la práctica, se recupera la posición de lectura. La práctica y el examen mantienen un contador visible de respuestas mientras la persona baja por el enunciado. El visor de figuras tiene controles de zoom y descripción para el lector de pantalla.

## Entrega por módulo, revisión y archivo

1. **Construir una edición fuera de la app.** La biblioteca privada de varios GB se usa como insumo editorial. El publicador incluye únicamente texto, datos y activos aprobados en el [plan editorial](pipeline-editorial-saber-11.md). Supabase guarda índices, revisiones, permisos y progreso. Storage o el CDN sirve artefactos inmutables por hash.
2. **Descargar en bloques útiles.** Publicar un manifiesto ligero por edición y paquetes por módulo. Probar inicialmente entre 10 y 20 lecciones por paquete, cortando antes si aumenta el tamaño comprimido. Mostrar tamaño por módulo antes de descargar. Incluir recursos imprescindibles para abrir el paquete sin red. Cuando varias lecciones o preguntas reutilicen la misma figura, pasaje o tabla, incluirlo una vez con un ID de revisión y resolver las referencias dentro del paquete. Las fotografías extra y los archivos pesados se ofrecen como recursos opcionales.
3. **Leer primero del dispositivo.** Web usa IndexedDB para índices y progreso, y Cache Storage para archivos de contenido y medios. Un service worker debe conservar la ruta del lector, el JavaScript y el CSS necesarios para abrir la app después de reiniciar sin red. Flutter usa un índice local y archivos privados de la app. Ambos clientes buscan por ID de revisión o por hash. Una copia válida se usa aunque el servicio esté temporalmente fuera de línea. Mantener el módulo en uso en memoria y liberar módulos fuera de uso.
4. **Validar y reusar.** El actualizador compara el manifiesto con `ETag` y hace revalidación condicional en lugar de solicitar cada lección. Invalida paquetes por edición. Deduplica descargas simultáneas y reutiliza archivos cuyo hash ya existe. Descarga a temporal, valida hash, firma y tamaño, e instala solo después de comprobar todos los archivos necesarios. Conservar la versión anterior hasta que la nueva esté lista. [HTTP Caching, RFC 9111](https://www.rfc-editor.org/rfc/rfc9111.html)
5. **Controlar descargas y escrituras.** Descargar el módulo que la persona está estudiando y ofrecer los demás cuando los elija. Respetar la cuota del dispositivo y la preferencia por Wi-Fi. Agrupar cambios de progreso con claves idempotentes y reintentos espaciados. En simulacros que requieran nota autoritativa, enviar un intento versionado y una entrega. Mantener privadas sus claves de corrección.
6. **Medir el gasto real.** Contar lecturas a Postgres, respuestas del CDN, bytes cacheados y sin caché, errores y reintentos por sesión. Una respuesta desde la caché del CDN sigue siendo transferencia desde el proveedor. Las URL firmadas distintas pueden dispersar el caché. Usar rutas por hash para objetos públicos y revisar derechos, TTL y revocación del material privado por separado. [Egress en Supabase](https://supabase.com/docs/guides/platform/manage-your-usage/egress) · [Smart CDN](https://supabase.com/docs/guides/storage/cdn/smart-cdn)

## Escenario de trabajo para dimensionar

Supuestos de ejemplo, no un pronóstico de costo ni una medición de producción. Cada lección tiene 20 KiB de contenido comprimido. En la primera opción cada lección usa una figura raster diferente de 250 KiB. En la segunda se reservan 3 KiB comprimidos por lección para datos visuales. Se excluye la descarga inicial de la aplicación y la telemetría.

- **Lecciones individuales, caché fría.** 100 documentos y 100 imágenes. **200 solicitudes de contenido** y unos **26,4 MiB**.
- **Cinco paquetes con las mismas imágenes, caché fría.** 20 lecciones por paquete. **6 solicitudes de contenido** y unos **26,4 MiB** más el manifiesto, con las imágenes incluidas en cada paquete. Si se sirven como archivos separados, se pueden sumar hasta 100 solicitudes de imágenes. Agrupar reduce las solicitudes y el peso de las imágenes se mantiene.
- **Cinco paquetes con figuras dibujadas, caché fría.** 20 lecciones por paquete. **6 solicitudes de contenido** y unos **2,25 MiB** más el manifiesto. Si la edición incluye fotos u otros medios reales, agregar su tamaño y su eventual descarga separada.
- **Misma edición ya guardada.** **0 descargas** de lecciones y medios. La sesión en línea puede revalidar el manifiesto una vez si venció su caducidad. Registrar el progreso localmente y sincronizar cambios en lotes.
- **Paquete instalado, completamente sin conexión.** **0 solicitudes** de contenido y progreso durante el estudio. La cola pendiente se envía cuando haya red.

Para estimar gasto mensual, multiplicar bytes por las instalaciones nuevas y actualizaciones, más reintentos. Aplicar la tarifa vigente de cada origen de transferencia y agregar los costos fijos del servicio. Las horas de estudio en una revisión instalada dejan de multiplicar el tráfico de lecciones.

Para el [paquete sin conexión de 5.000 COP](cursos-saber-11-v1.md#paquete-sin-conexi%C3%B3n-de-5000-cop), estimar el ingreso neto por compra después de tienda, impuestos y devoluciones. Compararlo con la distribución inicial, las actualizaciones y restauraciones esperadas, el soporte y la parte proporcional del costo fijo. Fijar qué actualizaciones incluye la compra única antes de validar el margen con datos del piloto.

## Pruebas antes de activar en producción

- Preparar una edición con 100 lecciones de prueba. Medir el caso frío, repetir tras reiniciar y abrir con red bloqueada. Verificar lectura de figuras, fórmulas, gráficos y fotos, y que el lector nunca consulta por bloque.
- Comprobar que una edición nueva descarga solo los paquetes modificados, mantiene el módulo anterior ante un fallo y se recupera al volver a conectar.
- Medir tráfico total y máximo de memoria en un Android de gama media. Probar poco espacio, interrupción a mitad de descarga, archivo corrupto y cambio de equipo.
- Verificar la persistencia de intentos y el envío de progreso en lotes. Mantener el acceso a la muestra local durante la integración con Supabase.
