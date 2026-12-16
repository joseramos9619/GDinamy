# Roadmap: GDinamy como IDE de MongoDB

> Nota: este archivo es una **reconstrucción** de un `ROADMAP.md` que se perdió del disco el 14/12/2026 (ver memoria `git-flow-conventional-commits` y el historial de la conversación). El contenido es fiel en estructura y decisiones, pero no es necesariamente palabra por palabra idéntico al original. Archivo del usuario, intencionalmente fuera de git (no se versiona).

## Estado actual (al reconstruir este documento)

GDinamy nació como una app de respaldo/restauración completa y parcial de MongoDB (sidecars `mongodump`/`mongorestore`). A partir de la v0.2.x, el usuario pidió evolucionarla hacia algo más parecido a un IDE de MongoDB (tipo Studio 3T/Compass), bajo su propia identidad — sin clonar nombre, marca ni UI de ninguna herramienta existente, solo construyendo capacidades equivalentes.

Antes de empezar este roadmap:
- `mongoimport`/`mongoexport` ya estaban embebidos como sidecars (mismo patrón que `mongodump`/`mongorestore`) pero sin ningún comando ni pantalla que los usara.
- El único acceso al driver de MongoDB (`mongodb` crate) era de solo lectura y a nivel de metadatos (listar bases de datos y colecciones para los wizards de respaldo/restauración) — no existía ningún comando que leyera o escribiera documentos individuales.

## Épicas candidatas

### Épica 1: Importar/Exportar
- **Backend**: comandos que ejecuten `mongoimport`/`mongoexport` como sidecar, reutilizando el patrón ya probado de `respaldo.rs`/`restauracion.rs` (archivo de config temporal para la URI, `--queryFile` para filtros).
- **Frontend**: dos pantallas (Importación/Exportación), formularios planos sin wizard.
- **Riesgo**: bajo — reutiliza un patrón ya maduro en el código, "quick win".

### Épica 2: Explorador de datos
- **Backend**: primer acceso de escritura real al driver de Mongo — comandos para buscar, insertar, actualizar y eliminar documentos. Requiere definir una convención BSON↔JSON compartida.
- **Frontend**: pantalla de navegación de bases/colecciones con listado de documentos, diálogo de edición, confirmación antes de eliminar.
- **Riesgo**: medio-alto — es la primera vez que la app ejecuta mutaciones directas sobre datos reales del usuario, sin pasar por un sidecar con su propio registro de salida.

### Épica 3: Editor de queries (`find`)
- **Backend/Frontend**: capa sobre el Explorador de datos — proyección de campos y orden de resultados en la búsqueda `find`.
- **Riesgo**: bajo — evoluciona una pantalla ya existente, sin mutaciones nuevas.

### Épica 4: Gestión de índices
- **Backend**: listar, crear y eliminar índices de una colección.
- **Frontend**: pantalla con claves de índice ingresadas como JSON crudo.
- **Riesgo**: medio — crear un índice mal formado puede degradar el rendimiento de una colección en producción; eliminar el índice `_id_` debe estar bloqueado explícitamente.

### Épica 5: Explorador de esquema
- **Backend**: inferencia de esquema por muestreo (`$sample` + análisis de tipos por campo), solo lectura.
- **Frontend**: tabla de campos con tipo/presencia/nulos.
- **Riesgo**: bajo — solo lectura, no hay mutaciones.

### Épica 6: Aggregation pipeline builder
- **Backend/Frontend**: armar y ejecutar un pipeline de agregación sobre una colección, viendo resultados en tabla.
- **Riesgo**: medio — hay que bloquear explícitamente stages de escritura (`$out`/`$merge`) y limitar cuántos documentos de resultado se cargan en memoria, ya que un pipeline arbitrario no tiene paginación natural.

### Épica 7: Comparación/sincronización de datos
- **Backend/Frontend**: comparar dos colecciones (misma conexión u otra distinta) y mostrar diferencias documento a documento; opcionalmente aplicar esas diferencias de un lado al otro (sincronizar).
- **Riesgo**: **alto** — es la feature más "signature" de este tipo de herramientas, pero también la más peligrosa: escribe en una colección potencialmente de producción a partir de un diff calculado contra otra. Requiere, como mínimo: una vista previa (dry-run) antes de cualquier escritura, confirmación explícita por parte del usuario, y un límite claro de alcance (por colección, no por base de datos completa) para la primera versión.

### ~~Épica 8: Shell / ejecución de JS arbitrario~~ — descartada
- Un shell estilo `mongosh` embebido en la app, para ejecutar código arbitrario contra una conexión.
- **Riesgo**: alto, superficie de ataque y de error humano muy amplia (ejecuta lo que sea que el usuario escriba contra una base real). Estaba marcada como opcional, a evaluar si entraba en el alcance — el usuario decidió explícitamente no construirla (14/12/2026) y dejar el roadmap cerrado en 7 épicas.

## Orden recomendado

```
1. Importar/Exportar
2. Explorador de datos
3. Editor de queries
4. Gestión de índices
5. Explorador de esquema
6. Aggregation pipeline builder
7. Comparación/sincronización de datos
```

Razonamiento: las primeras épicas reutilizan patrones ya maduros del código (sidecars, lectura de metadatos) y van de menor a mayor riesgo de mutación; la comparación/sincronización queda al final por ser la de mayor superficie de riesgo y porque depende de que el Explorador de datos (Épica 2) y el Aggregation builder (Épica 6) ya existan como base.

**Las 7 épicas quedaron completas** (PRs #23-#30, todas mergeadas o con PR abierto a `develop`). El roadmap, tal como está planteado, no tiene más épicas pendientes.

## Riesgos transversales

Para tener en cuenta en **todas** las épicas, no solo en la que esté en curso:

- **Mutaciones destructivas**: toda operación que borre o sobreescriba datos reales (documentos, índices, colecciones) necesita confirmación explícita del usuario antes de ejecutarse — nunca un solo click.
- **Paginación/límites obligatorios desde el día uno**: ningún comando nuevo debe cargar una colección completa en memoria sin un límite server-side (clamp), independientemente de lo que pida el frontend.
- **Convención BSON↔JSON única**: todo comando que lea o escriba documentos debe reusar la conversión ya establecida en `mongo/json.rs` (`documento_a_json`/`json_a_documento`), no reinventarla — cubre casos como `ObjectId`, `Date`, `Decimal128`.
- **Inyección vía filtros JSON libres**: cualquier campo de texto que el usuario use para escribir un filtro/pipeline/documento debe pasar por la conversión JSON→BSON tipada, nunca interpolarse como string crudo hacia el driver o hacia un sidecar.
- **Tests desde el primer commit**: cada épica debe incluir su propia cobertura de tests (frontend y backend) desde el commit inicial, no como una tarea separada después. (La feature de "restaurar con otro nombre" en Restauración se saltó esto en su momento y quedó con bugs de validación sin detectar — ver memoria de restauración.)

## Próximos pasos concretos

- Documentar cada épica como GitHub Issue bajo el mismo proyecto/tablero que ya usa el repo, para llevar seguimiento fuera de este archivo.
- Delegar cada épica completa a `gdinamy-lider`, que reparte el trabajo entre `gdinamy-frontend`/`gdinamy-backend` y cierra con `gdinamy-revisor`.
- Antes de diseñar cualquier comando nuevo que use el driver `mongodb` o el crate `bson`, verificar la API real contra el código fuente ya resuelto en `Cargo.lock` (en el caché local de cargo), no contra documentación genérica ni memoria — este paso ya evitó varios bugs concretos a lo largo de las épicas 2-6.
