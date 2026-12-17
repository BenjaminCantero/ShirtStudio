# ShirtStudio

## Desarrollo en el host

```bash
pnpm install
cp .env.example .env     # OBLIGATORIO antes de pnpm dev (sin él la api falla: "Faltan variables de entorno")
pnpm stack:infra         # Postgres + RustFS
pnpm --filter @shirtstudio/api db:migrate   # aplica migraciones (crea las tablas)
pnpm --filter @shirtstudio/api db:seed      # crea el usuario de prueba
pnpm dev
```

Web en `http://localhost:3000`, API en `http://localhost:3001`. Los scripts `db:*` leen `DATABASE_URL` de `.env`.

## Persistencia de diseños (Prisma + PostgreSQL)

La API (`apps/api`) guarda los diseños en PostgreSQL con Prisma 7 (`prisma/schema.prisma`: `User` y `Design`). El cliente se genera en `apps/api/src/generated/prisma` (no se versiona); `dev`, `build`, `test` y `typecheck` lo regeneran solos, o a mano con `pnpm --filter @shirtstudio/api db:generate`.

| Paso                          | Comando                                                               |
| ----------------------------- | --------------------------------------------------------------------- |
| Levantar Postgres local       | `cp .env.example .env && pnpm stack:infra` (solo desarrollo)          |
| Crear/aplicar migraciones     | `pnpm --filter @shirtstudio/api db:migrate` (desarrollo, interactivo) |
| Aplicar migraciones sin crear | `pnpm --filter @shirtstudio/api db:deploy` (CI/despliegues)           |
| Sembrar el usuario de prueba  | `pnpm --filter @shirtstudio/api db:seed` (idempotente)                |
| Correr API y web              | `pnpm dev` (o `pnpm stack:up` para todo en Docker)                    |

Las credenciales del `.env.example` son **solo de desarrollo local**, nunca reales. Si el puerto 5432 está ocupado, cambia `POSTGRES_HOST_PORT` y el puerto de `DATABASE_URL` a la vez.

**Usuario de prueba.** Aún no hay autenticación. El usuario fijo es **opt-in**: sin `DEV_FIXED_USER=1` cada endpoint de diseños responde **401**, y con `NODE_ENV=production` la API **se niega a arrancar** si `DEV_FIXED_USER=1`. Activado, la API trata todas las peticiones como del usuario `DEV_USER_ID` / `DEV_USER_EMAIL` / `DEV_USER_NAME` (variables de `.env`, con valores por defecto). Toda la identidad pasa por `apps/api/src/auth/current-user.ts` (`DevUserGuard` + `@CurrentUser()`): para auth real se sustituye ese guard y nada más. El servicio ya filtra por dueño en cada consulta (un diseño ajeno responde 404).

**Endurecimiento de la API.** `helmet` en todas las respuestas; rate limiting por IP con `@nestjs/throttler` (`RATE_LIMIT_MAX` peticiones cada `RATE_LIMIT_TTL_MS` ms, por defecto 120/60 s; `/health` exento, 429 al superarlo); CORS restringido a `CORS_ORIGIN` (origen exacto; `*` se rechaza y, vacío, no se emiten cabeceras CORS); los errores inesperados devuelven un 500 genérico y los del parser (413, JSON roto) un JSON sin stack trace ni detalles de Prisma. `POST` acepta un `id` (UUID) opcional generado por el cliente: un reintento o doble envío da 409 en vez de duplicar.

**API REST `/api/v1/designs`** (JSON, cuerpo máx. `API_BODY_LIMIT`, 1 MB por defecto):

| Método y ruta                | Descripción                                                         | Errores                             |
| ---------------------------- | ------------------------------------------------------------------- | ----------------------------------- |
| `GET /api/v1/designs`        | Lista paginada (`?page=1&limit=20`, máx. 50), más recientes primero | 400 parámetros inválidos            |
| `GET /api/v1/designs/:id`    | Un diseño; migra `datos` a la versión actual al leer                | 400 id mal formado, 404             |
| `POST /api/v1/designs`       | Crea. Cuerpo `{ nombre, datos, miniatura? }`                        | 400 forma, 413 tamaño, 422 contrato |
| `PATCH /api/v1/designs/:id`  | Actualiza `nombre`, `datos` y/o `miniatura`                         | 400, 404, 413, 422                  |
| `DELETE /api/v1/designs/:id` | Borra (204)                                                         | 400, 404                            |

`datos` es un `KitDesign` de `@shirtstudio/shared` (v1 o v2). La API lo valida con `createKitDesignSchema` contra los metadatos de la plantilla que declara (`SEED_TEMPLATES` en shared), lo migra a v2 y guarda siempre v2 normalizado. 422 = el diseño incumple el contrato; 400 = la petición está mal formada.

**Web.** "Guardar en Mis diseños" (editor) crea el diseño la primera vez y lo actualiza después (la URL pasa a `/editor?model=…&id=…`); el indicador de la barra muestra "Sin guardar" / "Cambios sin guardar" / "Guardado" y avisa al cerrar con cambios pendientes. "Mis diseños" lista desde la API (paginado, 12 por página), y "Abrir en el editor" carga el diseño con `/editor?id=…`. La URL de la API se configura con `NEXT_PUBLIC_API_URL`. No existía guardado local previo (no había `localStorage`), así que no hay respaldo sin conexión: sin red se muestra el error con "Reintentar".

**Pruebas e2e de la API** (Postgres real; usan su propio usuario, no tocan los diseños de desarrollo, pero **usa una base de pruebas distinta** si no quieres mezclar tablas):

```bash
pnpm stack:infra
pnpm --filter @shirtstudio/api db:deploy
set -a; . ./.env; set +a
pnpm --filter @shirtstudio/api test:e2e
```

La api se reinicia al cambiar `apps/api/src` (nest) y al reconstruirse `packages/shared/dist` (`node --watch-path`, un solo watcher por causa).

## Stack local (Docker)

Requiere Docker con Compose v2.

```bash
cp .env.example .env     # ajusta puertos si chocan (POSTGRES_HOST_PORT, ...)
pnpm stack:up            # = docker compose up -d --build
curl localhost:3001/health   # {"status":"ok",...,"db":"ok","s3":"ok"}
```

- `pnpm stack:up` ejecuta antes `pnpm stack:prep` (mkdir de `node_modules`/`.next`): sin ello Docker crea esos puntos de montaje como root en el host y rompe `pnpm install`. Si usas `docker compose up` directo, corre `pnpm stack:prep` antes. Si ya existen como root: `sudo chown -R $USER: node_modules apps/*/node_modules apps/web/.next packages/shared/node_modules`.
- Puertos: `POSTGRES_HOST_PORT` y el puerto de `DATABASE_URL` (y `RUSTFS_API_PORT` con `S3_ENDPOINT`/`S3_PUBLIC_ENDPOINT`) se cambian siempre juntos en `.env`; Docker usa los puertos internos, el host (`pnpm dev`) usa las URLs del `.env`.
- Web `:3000`, API `:3001`, Postgres `:5432`, RustFS API `:9000`, consola RustFS `:9001`.
- `pnpm stack:infra`: solo Postgres + RustFS + bucket (CORS incluido); luego `pnpm dev` en el host (usa `localhost` del `.env`).
- `pnpm stack:down`: para y conserva datos. `pnpm stack:reset`: borra volúmenes (`down -v`).
- Hot reload: bind mount del repo; `node_modules` y `.next` viven en volúmenes con nombre. Si no recarga (WSL/Docker Desktop), pon `WATCHPACK_POLLING=true` y `CHOKIDAR_USEPOLLING=true`.
- Ficheros del repo: los contenedores corren con `HOST_UID`/`HOST_GID` (1000 por defecto); ajusta si tu uid difiere (`id -u`).
- RustFS: imagen fijada en `RUSTFS_IMAGE` (`rustfs/rustfs:1.0.7`); credenciales `RUSTFS_ACCESS_KEY`/`RUSTFS_SECRET_KEY` (la api usa `S3_*`, genéricas). Consola en `:9001` con esas credenciales.

## CI (GitHub Actions)

`.github/workflows/ci.yml` corre en cada `pull_request` y en push a `main`, con `permissions: contents: read` y sin secretos. Node sale de `.nvmrc`, pnpm de `packageManager`. Jobs independientes (cada uno falla si falla su paso):

| Job (nombre del check)            | Qué ejecuta                                                                                                                    |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `lint / typecheck / test / build` | `pnpm format:check`, `lint`, `typecheck`, `test`, `build`                                                                      |
| `api e2e (postgres)`              | Service `postgres:16` (credenciales efímeras solo de CI): `db:deploy`, `db:seed`, `test:e2e` de la API                         |
| `gitleaks`                        | gitleaks 8.30.1 (binario fijado por versión y sha256) sobre todo el historial                                                  |
| `pnpm audit (high)`               | `pnpm audit --audit-level=high` (falla con high/critical; las moderate de dev-tools transitivos no bloquean, revísalas a mano) |
| `glb budget`                      | `check:glb` sobre `apps/web/public/models/tshirt.glb` **solo si el fichero existe**                                            |

Tests: `shared` y `web` usan Vitest; `api` usa Jest (`pnpm test` corre los unitarios; `test:e2e` necesita Postgres y corre en el job `api e2e (postgres)`). El job principal genera el cliente Prisma (`db:generate`) antes de lint/typecheck.

### Bloquear el merge (paso manual en GitHub)

El workflow por sí solo no bloquea nada: hay que marcar los checks como obligatorios.

1. Ejecuta el workflow al menos una vez (abre un PR) para que GitHub conozca los nombres de los checks.
2. Settings > Branches > Add branch protection rule (o Rulesets) para `main`.
3. Activa **Require a pull request before merging** y **Require status checks to pass before merging** (+ "Require branches to be up to date").
4. Añade los checks: `lint / typecheck / test / build`, `api e2e (postgres)`, `gitleaks`, `pnpm audit (high)`, `glb budget`.
5. Recomendado: **Do not allow bypassing the above settings**.

## Modelo GLB (RNF-REN-01, R-01)

Paquete `packages/assets` (`@shirtstudio/assets`). Presupuesto: **<= 30 000 triángulos** y **<= 2 MiB (2 097 152 B)**, con compresión meshopt y UV de frente y espalda separadas.

```bash
pnpm check:glb [ruta.glb]                        # por defecto apps/web/public/models/tshirt.glb (o GLB_PATH)
pnpm --filter @shirtstudio/assets optimize:glb in.glb [out.glb]   # meshopt (sobrescribe si no hay out)
```

Salida: `0` OK, `1` presupuesto/UV incumplido, `2` fichero ilegible o inexistente. Flags: `--max-triangles`, `--max-bytes`, `--skip-if-missing` (env `GLB_MAX_TRIANGLES`, `GLB_MAX_BYTES`).

- **Heurística frente/espalda**: debe haber una primitiva de triángulos con `TEXCOORD_0` cuyo nombre (nodo, malla, primitiva o material) case `front|frente|delant` y otra que case `back|espalda|trasera|rear`; si no hay nombres vale cualquier par con `TEXCOORD_0`. Las cajas UV de la pareja no deben solaparse. **Al exportar el modelo real, nombra así frente y espalda** (o ajusta la heurística en `src/glb-check.ts`).
- **Meshopt y no Draco**: `GLTFLoader.setMeshoptDecoder(MeshoptDecoder)` (decoder WASM embebido en un único `.js` de three, sin servir ficheros extra; drei `useGLTF` lo activa por defecto), decodificación más rápida. Draco exige alojar `draco_decoder.*`.
- **Fixtures** (`packages/assets/fixtures/`): `synthetic-valid.glb` es **sintético (dos planos), NO es la camiseta real**; regenerable con `pnpm --filter @shirtstudio/assets fixtures`. Los inválidos (>30k triángulos, >2 MB) se generan al vuelo en los tests para no versionar binarios de 2 MB.
- **Activación en CI**: el job `glb budget` se salta mientras no exista `apps/web/public/models/tshirt.glb`. Al añadir el modelo real (optimizado con `optimize:glb`) el check empieza a bloquear solo.
- El modelo real (compra/encargo de la camiseta de cuello redondo y export a GLB) es una tarea manual, no incluida.
