# Historial de cambios

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y [versionado semántico](https://semver.org/lang/es/).

## [Sin publicar]

## [0.4.0] - 2026-12-29

### Cambiado

- Interfaz rediseñada con paneles de vidrio translúcido sobre un fondo de color, menú flotante agrupado por tareas y pantallas adaptadas a ventanas pequeñas (#14).
- Respaldos, restauración, importación y exportación muestran el recorrido de los datos con una animación que refleja el estado de la operación (#14).
- El explorador agrupa los campos de búsqueda en menos espacio y el historial reúne la operación y su tipo en una columna (#14).

### Seguridad

- La contraseña de la URI aparece oculta en la lista de conexiones y al editarlas, con un botón para mostrarla (#16).

## [0.3.2] - 2026-12-29

### Seguridad

- Dependencias actualizadas para corregir vulnerabilidades conocidas, entre ellas las de TLS y DNS que se usan al conectar con MongoDB (#10).

## [0.3.1] - 2026-12-24

### Agregado

- Licencias de MongoDB Database Tools y del resto de software de terceros, también dentro de los instaladores (#41).

## [0.3.0] - 2026-12-24

### Agregado

- Importación y exportación de datos con `mongoimport` y `mongoexport`.
- Explorador de datos: buscar documentos con filtro, proyección, orden y paginación, y crearlos, editarlos y eliminarlos.
- Gestión de índices: listar, crear y eliminar.
- Explorador de esquema de una colección a partir de una muestra.
- Editor de pipelines de agregación, de solo lectura.
- Comparación de dos colecciones y sincronización selectiva, documento por documento.
- Selección de conexión, base de datos y colección compartida entre pantallas; se recuerda al volver a abrir la app.
- Visor JSON expandible en las celdas de las tablas y ayuda de operadores para escribir filtros.
- Pantalla «Acerca de».
- Licencia de uso personal.

### Cambiado

- Los asistentes de respaldo y restauración avanzan por pasos.
- Los errores frecuentes de MongoDB se muestran en español.
- Se pide confirmación antes de eliminar una conexión o una entrada del historial.
- La ventana se abre maximizada.

### Corregido

- Los diálogos ya no se ven con el fondo transparente.

## [0.2.0] - 2026-10-28

### Agregado

- Restaurar un respaldo con otro nombre de base de datos.
- Íconos e identidad visual propios.

### Cambiado

- Interfaz rediseñada: tema, tipografía y barra lateral.
- Textos de los componentes en español.

## [0.1.0] - 2026-08-10

### Agregado

- Perfiles de conexión a MongoDB: guardar, editar, eliminar y probar.
- Respaldos completos y parciales con `mongodump`, con filtro por colección y progreso en vivo.
- Restauración con `mongorestore`, completa o por colecciones.
- Historial de operaciones, con borrado individual o completo.

[Sin publicar]: https://github.com/joseramos9619/GDinamy/compare/v0.4.0...develop
[0.4.0]: https://github.com/joseramos9619/GDinamy/releases/tag/v0.4.0
[0.3.2]: https://github.com/joseramos9619/GDinamy/releases/tag/v0.3.2
[0.3.1]: https://github.com/joseramos9619/GDinamy/releases/tag/v0.3.1
[0.3.0]: https://github.com/joseramos9619/GDinamy/releases/tag/v0.3.0
[0.2.0]: https://github.com/joseramos9619/GDinamy/releases/tag/v0.2.0
[0.1.0]: https://github.com/joseramos9619/GDinamy/releases/tag/v0.1.0
