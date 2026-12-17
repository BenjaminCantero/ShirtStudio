import { defineConfig } from "prisma/config";

// DATABASE_URL se lee del entorno (cargado con --env-file en los scripts).
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  datasource: { url: process.env.DATABASE_URL ?? "" },
});
