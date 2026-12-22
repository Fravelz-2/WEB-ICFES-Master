# Preparar y publicar una edición de ICFES Master

Este paquete contiene cursos y preguntas originales asistidas por IA en estado **borrador editorial**. Se puede importar en una base de prueba, inspeccionar y volver a importar. Usa `manifiesto.json` para ver los conteos reales y los hashes. Antes de activar la edición, revisa sus preguntas con los criterios de esta guía.

## Archivos

- `01-esquema-supabase.sql` crea un esquema editorial independiente. Equivale a la migración `*_icfes_versioned_course_content.sql` del repositorio web. En cada base se aplica una sola vez.
- `catalogo/` contiene un JSON por materia y el plano del simulacro corto. Los cinco archivos contienen lecciones, bloques visuales, enunciados y las relaciones de examen. Las claves están en el directorio privado.
- `privado/claves.json` y `privado/02-importar-edicion.sql` incluyen respuestas. Conserva ambos en almacenamiento privado de administración. El segundo carga la edición en una transacción. El mismo ID con el mismo contenido se puede reimportar. El mismo ID con contenido distinto se rechaza.
- `fuentes.json` identifica las infografías del ICFES consultadas para la cobertura curricular, sus páginas y su huella. Las notas `nota.md`, `nota2.md` y `nota3.md` aportan la secuencia y las habilidades. El banco usa situaciones y preguntas originales.
- `manifiesto.json` lista la edición, recuentos y archivos. `verify_package.py` verifica propiedades de datos y las huellas antes de importar.

## Jerarquía y cierres

Cada materia se recorre por Cimentación, Relación y Maestría. Las bandas 6–7, 8–9 y 10–11 orientan la dificultad de entrada. Dentro de una fase, los bloques agrupan temas y contienen lecciones ordenadas. Cada lección termina en su propio examen. Un bloque tiene dos exámenes consecutivos. El primero cubre sus lecciones. El acumulativo incluye el alcance de todos los bloques ya recorridos de la misma materia, incluso en fases previas. Los formularios seleccionan preguntas representativas de ese alcance.

Después del último bloque llega el examen de fase. Después de Maestría llega el examen final de la materia. El simulacro global corto tiene preguntas de las cinco materias y se identifica como práctica. El ensamblador reserva preguntas distintas para el examen del bloque, el acumulativo, el cierre de fase, el final de materia y el global. Los acumulativos pueden retomar preguntas de acumulativos anteriores para repasar. Cada examen persiste la lista ordenada de IDs de lecciones y preguntas, independiente de reordenamientos futuros de la ruta. Se usa un 70 % como umbral inicial de producto.

## Guía de 6.º a 11.º

Desde `icfes-local-002`, cada lección lleva un grado entero de referencia en `body.grade`. Cada fase conserva `body.gradeBand` y enumera el par de grados en `body.grades`. El grado orienta la práctica y no impide consultar otras lecciones. La distribución es una propuesta editorial de ICFES Master pendiente de revisión docente. Las cinco materias tienen contenido en los seis grados. El manifiesto permite comprobarlo en `grades` y `areas[area].grades`.

En la edición 002 cada combinación de materia y grado reúne seis lecciones con nueve preguntas por lección. Los finales de materia y el simulacro corto incluyen preguntas de los seis grados. Los 261 exámenes se construyen con las 1.620 preguntas del banco. La guía de lectura usa únicamente la parte pública de las 180 lecciones. La ruta interactiva sigue empleando su conjunto de muestra.

Para regenerar la misma guía en ambos clientes, desde la raíz web ejecuta lo siguiente con la carpeta de edición ya generada.

```bash
python3 scripts/course_authoring/export_study_guide.py /ruta/a/la/edicion \
  src/features/course-prototype/grade-guide.json \
  ../app-icfes-master/assets/course_prototype/grade-guide.json
```

En la web abre `/prototipo-cursos/grados/?grado=9&materia=matematicas`. En Android elige **Explorar cursos de muestra → Grados 6.º a 11.º**. El APK contiene los textos y visualizaciones locales. Las preguntas y las claves de esta edición se mantienen en el paquete editorial, separado de los archivos públicos de descarga.

## Probar la edición en local

Desde el repositorio web, verifica el paquete con Python 3.11 o posterior.

```bash
python3 scripts/course_authoring/verify_package.py /ruta/a/la/edicion
```

En Supabase local, usa su conexión Postgres local. Para probar únicamente esta edición, también sirve PostgreSQL 15 o posterior con los roles de aplicación creados. Usa las dos instrucciones siguientes contra una base desechable.

```bash
psql "$ICFES_TEST_DATABASE_URL" -X -v ON_ERROR_STOP=1 -f 01-esquema-supabase.sql
psql "$ICFES_TEST_DATABASE_URL" -X -v ON_ERROR_STOP=1 -f privado/02-importar-edicion.sql
```

Repite el segundo comando. Compara el conteo de `icfes_content.questions` con el manifiesto y comprueba que el borrador no aparezca aún en `select public.icfes_course_catalog();`. Los roles `anon` y `authenticated` consumen vistas de la edición activa mediante las funciones del apartado siguiente. Las claves no son legibles desde los clientes.

## Publicar en Supabase cuando vuelva el proyecto

1. **Reconciliar esquema e historial.** El repositorio tiene migraciones incrementales del sistema legado y no contiene su esquema base completo. Antes de tocar producción, coteja el historial del proyecto recuperado y el esquema con un respaldo. La nueva migración es aditiva. Haz primero el ensayo en un proyecto de prueba. Usa `supabase migration list --remote` y `supabase db push --remote --dry-run` con la CLI 3.x desde el repo y el destino confirmado. Aplica por CLI cuando el plan muestre las migraciones esperadas. [Flujo oficial de migraciones](https://supabase.com/docs/guides/local-development/cli-workflows)
2. **Importar el borrador.** Desde una conexión administrativa, ejecuta `psql -X -v ON_ERROR_STOP=1 -f privado/02-importar-edicion.sql` contra la base seleccionada. Mantén `icfes_content` fuera de los esquemas expuestos en la Data API. Si una edición incluye medios binarios, publícalos por la API de Storage y comprueba sus huellas antes de activarla. La edición inicial usa texto y figuras dibujadas desde datos. [Storage](https://supabase.com/docs/guides/storage/schema/design)
3. **Aprobar y activar.** Revisa los primeros ejemplos de cada familia y todas las preguntas cuya interpretación o respuesta permita dudas razonables. Registra las correcciones con un nuevo ID de edición. Dentro de una transacción de administración, fija `approved_at` para el ID y la huella exactos del manifiesto, y llama a `icfes_content.activate('ID_NUEVO', 'ID_ACTUAL')`. Usa `null` como segundo argumento en la primera activación. El cambio falla si otra persona modificó el puntero.
4. **Revertir.** Ejecuta `select icfes_content.activate('ID_ANTERIOR', 'ID_ACTIVO');` en la conexión administrativa. Si el proyecto aún usa solo el catálogo legado, el primer argumento puede ser `null`. El puntero cambia sin borrar contenido, intentos ni cuentas.

## Contrato con web, móvil y admin

- `icfes_course_catalog()` devuelve el ID de la edición activa, el árbol ordenado y el índice de exámenes. Los clientes pueden cachearlo por edición.
- `icfes_course_lesson(lesson_key)` devuelve bloques declarativos de la lección activa. Reutiliza los componentes de texto, TeX, tabla, gráfica y diagrama.
- `icfes_course_exam(exam_key)` devuelve la edición y las preguntas sin claves para un usuario autenticado. Guarda la edición en el intento. El servidor puede llamar a `icfes_course_grade(edition_key, exam_key, answers)` con sus permisos de servicio después de validar el intento. `answers` es un objeto de ID de pregunta a índice de opción, a partir de cero.
- Las rutas de aprendizaje actuales conservan la integración anterior. La nueva ruta de muestra usa datos acotados y progreso de sesión. Para activar el banco completo en los clientes conecta el catálogo versionado, el registro de intentos y la calificación al adaptador correspondiente, y ensáyalo en web y móvil con Supabase de prueba. Conserva la resolución de IDs del catálogo anterior para las cuentas con progreso.

## Repetir la producción local

Desde la raíz web, indexa solo fuentes inscritas en la lista explícita de entrada. El SQLite con texto se mantiene local. La exportación lleva únicamente el registro de fuentes.

```bash
python3 scripts/course_authoring/index_sources.py \
  --library ../materiales-icfes \
  --allowlist scripts/course_authoring/fuentes-publicas.json \
  --index /ruta/privada/fuentes.sqlite \
  --registry /ruta/privada/fuentes.json

python3 scripts/course_authoring/release.py \
  --edition icfes-local-002 \
  --output /ruta/a/una/carpeta/nueva \
  --source-registry /ruta/privada/fuentes.json
```

Para crecer, prepara una tarea de IA con un objetivo y una búsqueda pequeña. El comando recupera como máximo 2.600 caracteres y guarda su hash para poder reanudar o comparar la revisión. El paquete de tarea es privado. Puedes pasarlo a un modelo local o a un proveedor autorizado para esas fuentes.

```bash
python3 scripts/course_authoring/compose_batch.py \
  --index /ruta/privada/fuentes.sqlite \
  --area lectura-critica --phase relacion --block estructura-global \
  --objective 'Relacionar partes de un texto para inferir su sentido global' \
  --search 'texto estructura inferir comprensión' \
  --output /ruta/privada/tarea-lectura.json
```

Los módulos `*_items.py` contienen el primer banco reproducible. Para reemplazar contenidos, reúne las lecciones revisadas de cada materia en un arreglo JSON con el nombre de su ID, como `lectura-critica.json`. Pasa su carpeta a `release.py --manuscripts` y usa un ID de edición nuevo. Revisa cobertura por fase, dificultad y familia, exactitud de claves y render a 320 px. Mantén los archivos del corpus fuera de los paquetes de publicación.
