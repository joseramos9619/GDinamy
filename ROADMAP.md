# Roadmap: de backup tool a IDE de MongoDB

Este documento traza el camino para que GDinamy evolucione de una herramienta de
respaldo/restauración a algo más cercano a un IDE de MongoDB de uso diario
(en el espíritu de herramientas como Studio 3T o Compass), manteniendo la
identidad visual y las convenciones propias del proyecto — **no se clona
nombre, marca ni UI de ningún producto existente**; cada épica describe una
*capacidad* genérica de ese tipo de herramientas, construida con el diseño y
el idioma de dominio ya establecidos en GDinamy.

## Estado actual (línea base, v0.2.0)

- **Conexiones**: guardar/editar/eliminar/probar perfiles (`conexionesStore`).
- **Respaldos**: completos y parciales vía `mongodump` sidecar.
- **Restauración**: completa, filtrada por namespace, con renombrado de base
  (`--nsFrom`/`--nsTo`) vía `mongorestore` sidecar.
- **Historial** local de operaciones.
- `mongoimport`/`mongoexport` ya están **embebidos como sidecar** (`externalBin`
  en `tauri.conf.json`, binarios descargados por el script) pero **sin ningún
  comando Rust ni UI que los use todavía** — es la pieza de menor esfuerzo para
  arrancar.
- El único acceso al driver de Mongo hoy es de solo lectura y metadatos:
  `test_connection`, `list_databases`, `list_collections` (`commands/conexion.rs`).
  No existe ningún comando que lea o escriba documentos.

## Épicas candidatas

Cada épica indica qué agrega, qué toca de la arquitectura actual
(`componente → store Pinia → servicio → invoke() → comando Tauri → driver Mongo`)
y los riesgos propios.

### Épica 1 — Importar / Exportar
Activar `mongoimport`/`mongoexport` con una pantalla nueva, siguiendo
exactamente el patrón ya probado de respaldo/restauración: comando Tauri que
arma argumentos y llama a `ejecutar_sidecar`, canal de progreso por ejecución,
consola en vivo reutilizando `ConsolaProgreso.vue`.
- **Backend**: `commands/importacion.rs` (o extender `respaldo.rs`/`restauracion.rs`
  si se agrupan), siguiendo el mismo `ParametrosX` + `#[serde(rename_all = "camelCase")]`.
- **Frontend**: nuevo feature `components/importacion/` con su `Index.vue`,
  store `stores/importacion/` (mismo split `state.js` + `actions/*.js` si crece).
- **Riesgo**: bajo. Es la misma arquitectura ya validada, solo con otro binario.
- **Por qué primero**: entrega valor rápido, sin tocar el driver de Mongo
  directamente, y sirve de calentamiento antes de las épicas que sí necesitan
  acceso de lectura/escritura al driver.

### Épica 2 — Explorador de datos (document browser)
El núcleo diferencial de un IDE de Mongo: navegar bases → colecciones →
documentos, y poder ver/crear/editar/eliminar documentos individuales.
- **Backend**: nuevos comandos sobre `mongodb::Client` (no sidecar, driver
  directo, como `list_databases`/`list_collections`): `find_documents`
  (con paginación — `skip`/`limit`, nunca traer la colección completa a
  memoria), `insert_document`, `update_document`, `delete_document`.
  Todos reciben y devuelven JSON (vía `mongodb::bson::Document` +
  conversión a/desde `serde_json::Value` con `bson::to_bson`/`from_bson`, o
  el helper `bson::Document::try_from` según el caso) para que el frontend
  trabaje con JSON plano.
- **Frontend**: nueva ruta `/explorador` con su propio store, editor de
  documento (JSON, reutilizando el patrón de validación que ya existe en
  `utils/validadorJson.js` para el filtro de respaldos parciales).
- **Riesgo**: medio-alto. Mutar datos de producción desde la UI exige
  confirmaciones explícitas antes de `update`/`delete` (a diferencia de
  backup/restore, que son no destructivos para el origen o ya piden `--drop`
  de forma explícita). Cuidado con la conversión BSON↔JSON para tipos sin
  representación directa en JSON (`ObjectId`, `Date`, `Decimal128`, binarios).
- **Depende de**: nada técnicamente, pero conviene hacerla después de la
  Épica 1 para no mezclar "primer comando que toca el driver para escribir
  datos" con la curva de aprendizaje de un sidecar nuevo.

### Épica 3 — Editor de queries (`find`)
Barra de filtro (JSON, estilo `{ campo: valor }`), proyección y orden, con
resultados en tabla paginada. Reutiliza el backend de la Épica 2
(`find_documents` ya acepta filtro) — principalmente trabajo de frontend:
editor de texto/JSON para el filtro, tabla de resultados con `VDataTable`.
- **Riesgo**: bajo una vez resuelta la Épica 2 (es la misma función de
  backend con una UI más rica encima).

### Épica 4 — Gestión de índices
Listar índices de una colección (`list_indexes`), crear (`create_index`) y
eliminar (`drop_index`). Natural una vez que existe la navegación por
colección de la Épica 2.
- **Riesgo**: bajo-medio. Crear un índice en una colección grande puede
  bloquear/tardar — mostrar progreso, no una llamada bloqueante silenciosa.

### Épica 5 — Explorador de esquema
Inferir el "esquema" de una colección muestreando documentos (tipos por
campo, frecuencia, valores nulos) — típicamente la feature que más ayuda a
entender datos no modelados de antemano, como ya es el caso de Mongo.
- **Riesgo**: bajo. Es solo lectura y agregación sobre lo que ya trae la
  Épica 2/3.

### Épica 6 — Aggregation pipeline builder
Ejecutar pipelines de `aggregate()` arbitrarios. Puede empezar como un editor
de JSON crudo (array de stages) antes de invertir en un builder visual por
stage.
- **Backend**: comando `run_aggregation(uri, base_datos, coleccion, pipeline: Vec<Document>)`.
- **Riesgo**: medio. Un pipeline puede ser arbitrariamente pesado (`$lookup`,
  `$group` sin índices) — conviene un timeout/límite de resultados desde el
  principio, no como mejora posterior.

### Épica 7 (más adelante) — Comparación/sincronización de datos
Diff de documentos entre dos conexiones/colecciones y sincronización
selectiva. Es la feature "signature" de este tipo de herramientas, pero
también la de mayor complejidad y mayor riesgo (escrituras masivas basadas
en un diff calculado). Dejarla para cuando el explorador de datos y el query
builder ya estén maduros y haya aprendizaje acumulado sobre UX de
confirmación de escrituras.

### Épica 8 (evaluar si entra en el alcance) — Shell / ejecución de JS arbitrario
Un `mongosh` embebido permite correr cualquier código JS contra la conexión
— máxima flexibilidad, pero también la mayor superficie de riesgo (ejecución
de código arbitrario contra una base de datos real, posible uso de
`$where`/`eval`). Si se decide construir, debe ir con confirmaciones fuertes
y, probablemente, deshabilitado por defecto sobre conexiones marcadas como
"producción". Evaluar si realmente hace falta frente a tener ya Épicas 2-4
cubriendo los casos de uso más comunes.

## Orden recomendado

```
1. Importar/Exportar          (quick win, arquitectura ya probada)
2. Explorador de datos        (núcleo — CRUD real sobre el driver)
3. Editor de queries (find)   (reutiliza el backend de la Épica 2)
4. Gestión de índices         (reutiliza la navegación de la Épica 2)
5. Explorador de esquema      (solo lectura, bajo riesgo)
6. Aggregation pipeline       (mayor esfuerzo de UI, cuidar límites)
7. Comparación/sync de datos  (la más compleja — al final)
8. Shell JS arbitrario        (opcional — decidir si entra al alcance)
```

## Riesgos transversales a vigilar en todas las épicas nuevas

- **Mutaciones destructivas**: a diferencia de backup/restore (que ya tienen
  confirmaciones y son recuperables vía el propio respaldo), crear/editar/
  borrar documentos, índices o hacer sync es irreversible sin un respaldo
  previo — la UI debe confirmar explícitamente antes de cualquier escritura.
- **Paginación/streaming**: ninguna colección debe cargarse completa a
  memoria ni en Rust ni en el frontend; todo listado nuevo necesita
  `skip`/`limit` o un cursor desde el día uno.
- **BSON↔JSON**: tipos como `ObjectId`, `Date`, `Decimal128` y binarios no
  tienen representación nativa en JSON — definir temprano una convención
  única de serialización (ideal: un helper compartido en `mongo/`, no
  resuelto ad hoc en cada comando) para no repetir bugs de conversión en
  cada épica.
- **Inyección vía filtros JSON→BSON**: cualquier filtro que llegue del
  frontend como JSON libre debe tratarse como dato, no como código — evitar
  rutas que permitan operadores peligrosos (`$where`) salvo que se decida
  soportarlos explícitamente con las advertencias de la Épica 8.
- **Test coverage**: mantener el patrón ya usado (mock de servicios con
  `vi.mock` en el store, módulos `#[cfg(test)]` en Rust) desde el primer
  commit de cada épica, no como deuda a pagar después — ya hay precedente
  de que features sin tests (la de renombrado en restauración) acumulan
  bugs de validación sin detectar.

## Próximos pasos concretos

1. Validar este orden contigo antes de abrir issues.
2. Seguir la convención ya usada en el repo: una issue de GitHub por fase
   (`Fase N: ...`) en el tablero "GDinamy - Backups MongoDB", rama
   `feature/*` desde `develop` por épica (o por sub-tarea si una épica es
   grande), commits Conventional Commits sin scope.
3. Para la ejecución, el equipo de subagentes (`.claude/agents/`) ya está
   pensado para este flujo: `gdinamy-lider` reparte cada épica entre
   `gdinamy-frontend`/`gdinamy-backend`, y `gdinamy-revisor` revisa antes de
   abrir el PR.
