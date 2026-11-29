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
