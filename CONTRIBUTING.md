# Flujo de trabajo

Guía de cómo trabajamos en este repositorio: ramas, commits, issues, pull requests y documentación.

Para preparar tu equipo y levantar la app, ver [Prerrequisitos](README.md#prerrequisitos) y [Desarrollo](README.md#desarrollo) en el README.

## Resumen del ciclo

```
Issue → git flow feature start → commits pequeños → Pull Request a develop → merge → issue cerrado
Milestone terminado → git flow release → main + tag de versión
```

1. **Todo trabajo empieza con un issue.** Si no existe, se crea antes de programar.
2. Se mueve el issue a **En progreso** en el tablero.
3. Se crea la rama con git flow desde `develop`, con el número del issue.
4. Se hacen commits pequeños, uno por cambio lógico, con el formato de abajo.
5. Se abre un Pull Request hacia `develop` que cierra el issue (`Closes #N`).
6. Al hacer merge, el issue se cierra solo y pasa a **Hecho**. Se borra la rama, también la local (ver [Pull Requests](#pull-requests)).
7. Los cambios visibles para el usuario se anotan en [CHANGELOG.md](CHANGELOG.md), dentro del mismo PR.

## Ramas (git flow)

Usamos [git flow](https://nvie.com/posts/a-successful-git-branching-model/) con la herramienta [git-flow-next](https://github.com/gittower/git-flow-next). La configuración está en [.gitflow](.gitflow). Una vez por clon:

```bash
git flow config sync                    # copia .gitflow a la configuración local de git
git branch --track main origin/main     # solo si no existe; sin ella falla `git flow release finish`
```

| Rama                    | Sale de   | Se une a           | Uso                                                                                |
| ----------------------- | --------- | ------------------ | ---------------------------------------------------------------------------------- |
| `main`                  | —         | —                  | Solo versiones publicadas, cada una con su tag. **Nunca se trabaja directo aquí.** |
| `develop`               | `main`    | —                  | Integración: aquí se junta todo lo terminado. Siempre debe compilar.               |
| `feature/N-descripcion` | `develop` | `develop`          | Un issue de funcionalidad, tarea o documentación                                   |
| `bugfix/N-descripcion`  | `develop` | `develop`          | Error encontrado en `develop` (todavía no publicado)                               |
| `release/x.y.z`         | `develop` | `main` y `develop` | Preparar una versión al cerrar un milestone                                        |
| `hotfix/x.y.z`          | `main`    | `main` y `develop` | Error urgente en la versión publicada                                              |

`N` es el número del issue. Nunca se hacen commits directamente en `main` ni en `develop`.

### Trabajar un issue

```bash
git switch develop
git pull --ff-only
git flow feature start 14-filtrar-historial     # crea feature/14-filtrar-historial
# ... commits ...
git push -u origin feature/14-filtrar-historial
```

Luego se abre el Pull Request hacia `develop`. Si `develop` avanzó mientras tanto: `git flow feature update`.

### Publicar una versión (al cerrar un milestone)

La versión está en tres archivos que deben coincidir, además de los lockfiles: `package.json`, `src-tauri/tauri.conf.json` y `src-tauri/Cargo.toml`.

```bash
git flow release start 0.3.0
# actualizar CHANGELOG.md: [Sin publicar] → [0.3.0] - fecha
npm version 0.3.0 --no-git-tag-version              # package.json y package-lock.json
# subir a mano "version" en src-tauri/tauri.conf.json y src-tauri/Cargo.toml, y después:
(cd src-tauri && cargo update --workspace)          # Cargo.lock
# commit: chore(release): 🔧 preparar versión 0.3.0
git flow release finish 0.3.0                       # une a main y develop y crea el tag v0.3.0
git push origin main develop --tags
```

### Corregir algo urgente en producción

```bash
git flow hotfix start 0.3.1
# ... commits ...
git flow hotfix finish 0.3.1
git push origin main develop --tags
```

## Commits

Usamos [Conventional Commits](https://www.conventionalcommits.org/es/v1.0.0/) con un icono ([gitmoji](https://gitmoji.dev/)) después del tipo: el tipo en inglés y la descripción en español: en minúscula, en infinitivo, corta y sin punto final.

```
tipo(modulo): icono descripción corta

Detalle opcional: qué cambia y por qué.

Refs #14
```

| Icono | Tipo       | Uso                                           |
| ----- | ---------- | --------------------------------------------- |
| ✨    | `feat`     | Funcionalidad nueva                           |
| 🐛    | `fix`      | Corrección de un error                        |
| 📝    | `docs`     | Documentación                                 |
| 💄    | `style`    | Estilos o interfaz, sin cambiar lógica        |
| ♻️    | `refactor` | Reorganizar código sin cambiar comportamiento |
| ✅    | `test`     | Pruebas                                       |
| 🔧    | `chore`    | Configuración, dependencias, herramientas     |

Ejemplos:

```
feat(historial): ✨ filtrar las entradas por conexión
fix(agregacion): 🐛 corregir el ref de las etapas del pipeline
docs: 📝 documentar los comandos de desarrollo
chore: 🔧 agregar configuración de git-flow-next
```

El commit referencia el issue con `Refs #N`; el `Closes #N` va en el Pull Request. Ni los commits ni los PR llevan trailers `Co-Authored-By` de asistentes de IA ni textos del tipo «Generated with…».

## Issues

Se crean desde las plantillas de GitHub (**Funcionalidad**, **Error** o **Tarea**). Cada issue lleva:

- **Etiqueta de tipo:** `tipo:funcionalidad`, `tipo:error`, `tipo:tarea`, `tipo:docs`
- **Etiqueta de módulo:** `modulo:respaldos`, `modulo:explorador`, etc., según la pantalla afectada; `modulo:general` para el resto
- **Prioridad:** `prioridad:alta`, `prioridad:media`, `prioridad:baja`
- **Milestone:** la versión en la que se va a publicar (`v0.3.0`…)
- **Criterios de aceptación:** una lista de casillas que dice cuándo está terminado

## Tablero (GitHub Projects)

| Columna                       | Significa                                         |
| ----------------------------- | ------------------------------------------------- |
| **Todo** (Pendiente)          | Issues definidos, listos para tomar               |
| **In Progress** (En progreso) | Alguien está trabajando en él; tiene rama abierta |
| **Bloqueado**                 | No puede avanzar; el motivo se anota en el issue  |
| **Done** (Hecho)              | Mergeado a `develop`                              |

Regla: no tener más de 2 issues en **En progreso** al mismo tiempo.

## Pull Requests

- Los PR de `feature/*` y `bugfix/*` van hacia **`develop`**, nunca hacia `main`.
- Título con el mismo formato que un commit: `feat(historial): ✨ filtrar las entradas por conexión`.
- La descripción usa la plantilla y debe incluir `Closes #N`.
- Antes de pedir el merge, todo esto debe pasar, y hay que probar a mano lo que cambió:

  ```bash
  npm test
  npx eslint .
  npm run build
  (cd src-tauri && cargo test)
  ```

- Dependabot agrupa las actualizaciones de seguridad en un PR para npm y otro para Rust. Antes de mergearlos hay que pasar las mismas comprobaciones y regenerar las licencias con `node scripts/generar-licencias.js`.
- Se usa **Create a merge commit** (no squash), para conservar los commits pequeños de cada paso.
- Después del merge se borra la rama, en GitHub y en la copia local. El merge se hace en GitHub, no con `git flow feature finish`, así que la rama local queda; para borrarla:

  ```bash
  git switch develop
  git pull --ff-only
  git branch -d feature/N-descripcion        # -d solo borra si ya está mergeada
  git push origin --delete feature/N-descripcion  # si GitHub no la borró
  git fetch --prune                          # quita las referencias a ramas remotas borradas
  ```

## Versiones

Usamos [versionado semántico](https://semver.org/lang/es/): `0.x.y` hasta la primera versión estable, que será `1.0.0`. Cada milestone terminado se publica con `git flow release`, que crea el tag (`v0.3.0`).
