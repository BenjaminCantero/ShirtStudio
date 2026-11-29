# ShirtStudio

## Desarrollo en el host

```bash
pnpm install
cp .env.example .env     # OBLIGATORIO antes de pnpm dev (sin él la api falla: "Faltan variables de entorno")
pnpm stack:infra         # Postgres + RustFS
pnpm dev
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
| `gitleaks`                        | gitleaks 8.30.1 (binario fijado por versión y sha256) sobre todo el historial                                                  |
| `pnpm audit (high)`               | `pnpm audit --audit-level=high` (falla con high/critical; las moderate de dev-tools transitivos no bloquean, revísalas a mano) |
| `glb budget`                      | `check:glb` sobre `apps/web/public/models/tshirt.glb` **solo si el fichero existe**                                            |

Tests: `shared` y `web` usan Vitest; `api` usa Jest (`pnpm test` corre ambos).

### Bloquear el merge (paso manual en GitHub)

El workflow por sí solo no bloquea nada: hay que marcar los checks como obligatorios.

1. Ejecuta el workflow al menos una vez (abre un PR) para que GitHub conozca los nombres de los checks.
2. Settings > Branches > Add branch protection rule (o Rulesets) para `main`.
3. Activa **Require a pull request before merging** y **Require status checks to pass before merging** (+ "Require branches to be up to date").
4. Añade los checks: `lint / typecheck / test / build`, `gitleaks`, `pnpm audit (high)`, `glb budget`.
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
